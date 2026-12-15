import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, configure, render, screen } from '@testing-library/react'
import App from '@/App'
import { createFakeClock } from '@/clock/fakeClock'
import { startClientChannel, type ClientPage } from '@/config/clientChannel'

// c123-scoreboard#200 part 3: `customTitle` replaces the event name in the title, per board, as on the legacy
// board; the category and run label stay. The path under test is ConfigPush on `/ws/client` -> the page URL it
// writes (the page reloads on it) -> the title the reloaded board renders.

// The board appears once its fixture has loaded (a dynamic import, as long as the machine takes). The tests wait
// for the title itself; this limit only bounds a board that never comes, so a slow machine cannot fail a test (#211).
configure({ asyncUtilTimeout: 30_000 })
vi.setConfig({ testTimeout: 40_000 })

const BOARD = '/?source=fixture&fixture=slalom-k1m-one-run'

/** The page the channel drives: navigation lands in the jsdom location, as a reload onto the new URL would. */
const page: ClientPage = {
  href: () => window.location.href,
  navigate: (to) => {
    const url = new URL(to)
    window.history.replaceState(null, '', url.pathname + url.search)
  },
  reload: () => {},
}

/** Pushes each config in turn on one channel; returns the ClientState messages the board sent back. */
function pushConfig(...pushes: unknown[]) {
  let on: { message(data: string): void } | undefined
  const sent: { data: { current: { customTitle?: string } } }[] = []
  const stop = startClientChannel({
    serverUrl: 'http://scoreboard-host:27123',
    openSocket: (_url, handlers) => {
      on = handlers
      return { send: (m) => sent.push(JSON.parse(m)), close() {} }
    },
    clock: createFakeClock(Date.parse('2026-12-02T10:00:00.000Z')),
    page,
    version: '3.0.0',
  })
  for (const data of pushes)
    on!.message(JSON.stringify({ type: 'ConfigPush', timestamp: '2026-12-02T10:00:00.000Z', data }))
  stop()
  return sent
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('customTitle from ConfigPush to the rendered title', () => {
  it('without customTitle the title carries the event name', async () => {
    window.history.replaceState(null, '', BOARD)
    pushConfig({ displayRows: 8 })
    render(<App />)
    const title = await screen.findByTestId('title')
    expect(title.textContent).not.toContain('Finals')
    expect(title.textContent).toMatch(/\S/)
  })

  it('with customTitle the title carries it in place of the event name, category and run stay', async () => {
    window.history.replaceState(null, '', BOARD)
    pushConfig({ customTitle: 'Finals' })
    expect(new URLSearchParams(window.location.search).get('customTitle')).toBe('Finals')
    render(<App />)
    const title = await screen.findByTestId('title')
    expect(title.textContent).toMatch(/^Finals /)
    expect(title.querySelector('sub')).not.toBeNull()
  })

  it('an empty customTitle leaves the event name', async () => {
    window.history.replaceState(null, '', BOARD)
    pushConfig({ customTitle: '' })
    render(<App />)
    const title = await screen.findByTestId('title')
    expect(title.textContent).not.toMatch(/^ /)
    expect(title.textContent).toMatch(/\S/)
  })

  it('a ConfigPush without customTitle after one with it brings the event name back (cleared in the admin UI)', async () => {
    window.history.replaceState(null, '', BOARD)
    const sent = pushConfig({ customTitle: 'Finals', displayRows: 8 }, { displayRows: 8 })
    expect(new URLSearchParams(window.location.search).has('customTitle')).toBe(false)
    expect(sent.at(-1)!.data.current.customTitle).toBeUndefined()
    render(<App />)
    const title = await screen.findByTestId('title')
    expect(title.textContent).toMatch(/^Autumn Slalom /)
  })
})
