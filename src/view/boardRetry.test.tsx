import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ScoreboardContent } from '@/App'
import { ClockProvider } from '@/clock/clockContext'
import { createFakeClock } from '@/clock/fakeClock'
import { loadFixture } from '@/fixture/harness'
import type { FetchLike, OpenSocket, SocketHandlers } from '@/transport/transport'
import { LiveBoardProvider } from './BoardProvider'

// A throw in the view-model is the view's fault, not the connection's: the retry after it must keep the
// transport and the store it holds, so the board comes back at once from the data it already has.

const view = vi.hoisted(() => ({ failing: false }))
vi.mock('@/view/selectBoardView', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/view/selectBoardView')>()
  return {
    ...actual,
    selectBoardView: ((...args: Parameters<typeof actual.selectBoardView>) => {
      if (view.failing) throw new Error('view-model failed')
      return actual.selectBoardView(...args)
    }) as typeof actual.selectBoardView,
  }
})

const SERVER = 'http://scoreboard-host:27123'
const f = loadFixture(JSON.parse(readFileSync(resolve(process.cwd(), 'tests/fixtures/synthetic/slalom-k1m-one-run.json'), 'utf8')))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the board boundary on the live path', () => {
  it('keeps the connection and the data through a retry', async () => {
    const sockets: SocketHandlers[] = []
    const reads: string[] = []
    const fetch: FetchLike = (url) => {
      const path = url.slice(SERVER.length)
      reads.push(path)
      return Promise.resolve({ status: 200, json: () => Promise.resolve(structuredClone(f.steps[0].responses[path])) })
    }
    const openSocket: OpenSocket = (_url, on) => {
      sockets.push(on)
      return { close() {} }
    }
    const clock = createFakeClock(Date.parse(f.steps[0].observedAt))

    view.failing = true
    render(
      <ClockProvider clock={clock}>
        <LiveBoardProvider serverUrl={SERVER} fetch={fetch} openSocket={openSocket} clock={clock}>
          <ScoreboardContent />
        </LiveBoardProvider>
      </ClockProvider>
    )
    act(() => sockets[0].open())
    await act(async () => {
      for (let i = 0; i < 50; i++) await Promise.resolve()
    })
    expect(screen.getByTestId('error-boundary')).toBeInTheDocument()
    const handshakes = reads.filter((p) => p === '/api/events/current').length

    view.failing = false
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    expect(screen.getByTestId('results-list')).toBeInTheDocument()
    expect(sockets).toHaveLength(1)
    expect(reads.filter((p) => p === '/api/events/current')).toHaveLength(handshakes)
  })
})
