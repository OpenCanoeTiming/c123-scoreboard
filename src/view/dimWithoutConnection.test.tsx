import { describe, expect, it } from 'vitest'
import { act, render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ScoreboardContent } from '@/App'
import { ClockProvider } from '@/clock/clockContext'
import { createFakeClock } from '@/clock/fakeClock'
import { loadFixture } from '@/fixture/harness'
import type { FetchLike, OpenSocket, SocketHandlers } from '@/transport/transport'
import { LiveBoardProvider } from './BoardProvider'
import { DIM_BRIGHTNESS, DIM_DELAY_MS } from './displayPolicy'

// Tier 3: a board that holds data but has lost its connection drops to a dim level after a delay, keeps every row,
// and returns to full brightness in the same render as the next hydration.

const SERVER = 'http://scoreboard-host:27123'

function mount() {
  const f = loadFixture(
    JSON.parse(readFileSync(resolve(process.cwd(), 'tests/fixtures/synthetic/slalom-k1m-one-run.json'), 'utf8'))
  )
  const responses = f.steps[0].responses
  const sockets: SocketHandlers[] = []
  const fetch: FetchLike = (url) =>
    Promise.resolve({ status: 200, json: () => Promise.resolve(structuredClone(responses[url.slice(SERVER.length)])) })
  const openSocket: OpenSocket = (_url, on) => {
    sockets.push(on)
    return { close() {} }
  }
  const clock = createFakeClock(Date.parse(f.steps[0].observedAt))
  const { container } = render(
    <ClockProvider clock={clock}>
      <LiveBoardProvider serverUrl={SERVER} fetch={fetch} openSocket={openSocket} clock={clock}>
        <ScoreboardContent />
      </LiveBoardProvider>
    </ClockProvider>
  )
  const settle = () =>
    act(async () => {
      for (let i = 0; i < 50; i++) await Promise.resolve()
    })
  return {
    clock,
    sockets,
    settle,
    dot: () => container.firstElementChild as HTMLElement,
    dimmed: () => container.querySelector('[data-board-dimmed]')!.getAttribute('data-board-dimmed'),
    board: () => container.querySelector('[data-board-dimmed]') as HTMLElement,
    rows: () => container.querySelectorAll('[data-bib]').length,
    /** The transport's newest socket opens and hydrates: the board is live. */
    async goLive() {
      act(() => sockets[sockets.length - 1].open())
      await settle()
    },
  }
}

describe('the board without a connection (tier 3)', () => {
  it('dims after the delay on the board clock, keeps its rows and the dot, and returns at once on live', async () => {
    const { clock, sockets, dot, board, rows, goLive } = mount()
    await goLive()
    expect(board().getAttribute('data-board-dimmed')).toBe('false')
    expect(board().style.filter).toBe('')
    const shown = rows()
    expect(shown).toBe(3)

    act(() => sockets[0].close())
    expect(dot().className).toMatch(/reconnecting/)
    act(() => clock.advance(DIM_DELAY_MS - 1))
    expect(board().getAttribute('data-board-dimmed')).toBe('false')

    act(() => clock.advance(1))
    expect(board().getAttribute('data-board-dimmed')).toBe('true')
    expect(board().style.filter).toBe(`brightness(${DIM_BRIGHTNESS})`)
    expect(board().contains(dot())).toBe(false)
    expect(rows()).toBe(shown)

    // The socket reopened by the transport hydrates again: live in the same render, nothing cleared.
    await goLive()
    expect(dot().className).toMatch(/connected/)
    expect(board().getAttribute('data-board-dimmed')).toBe('false')
    expect(board().style.filter).toBe('')
    expect(rows()).toBe(shown)
  })

  it('does not dim when the connection returns before the delay has run out', async () => {
    const { clock, sockets, dimmed, goLive } = mount()
    await goLive()
    act(() => sockets[0].close())
    act(() => clock.advance(DIM_DELAY_MS - 1000))
    await goLive()
    expect(dimmed()).toBe('false')
    act(() => clock.advance(DIM_DELAY_MS * 2))
    expect(dimmed()).toBe('false')
  })

  it('counts a fresh delay from a second stale mark after a return', async () => {
    const { clock, sockets, dimmed, goLive } = mount()
    await goLive()
    act(() => sockets[0].close())
    act(() => clock.advance(DIM_DELAY_MS))
    expect(dimmed()).toBe('true')
    await goLive()
    expect(dimmed()).toBe('false')

    act(() => sockets[sockets.length - 1].close())
    act(() => clock.advance(DIM_DELAY_MS - 1))
    expect(dimmed()).toBe('false')
    act(() => clock.advance(1))
    expect(dimmed()).toBe('true')
  })
})
