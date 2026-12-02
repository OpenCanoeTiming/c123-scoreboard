import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import App from '@/App'
import { createFakeClock } from '@/clock/fakeClock'
import { startClientChannel, type ClientPage } from '@/config/clientChannel'

// c123-scoreboard#200 part 3: `customTitle` replaces the event name in the title, per board, as on the legacy
// board; the category and run label stay. The path under test is ConfigPush on `/ws/client` -> the page URL it
// writes (the page reloads on it) -> the title the reloaded board renders.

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

function pushConfig(data: unknown) {
  let on: { message(data: string): void } | undefined
  const stop = startClientChannel({
    serverUrl: 'http://scoreboard-host:27123',
    openSocket: (_url, handlers) => {
      on = handlers
      return { send() {}, close() {} }
    },
    clock: createFakeClock(Date.parse('2026-12-02T10:00:00.000Z')),
    page,
    version: '3.0.0',
  })
  on!.message(JSON.stringify({ type: 'ConfigPush', timestamp: '2026-12-02T10:00:00.000Z', data }))
  stop()
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  vi.unstubAllGlobals()
  cleanup()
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
})
