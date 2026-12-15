import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

// c123-scoreboard#209: server discovery that fails or hangs is tried again, with a growing pause, until a
// server is found; the board never waits for a person.

const discover = vi.fn<() => Promise<string | null>>()
vi.mock('@/config/discovery-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/discovery-client')>()),
  discoverC123Server: () => discover(),
}))

import App from '@/App'

async function elapse(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  discover.mockReset()
  window.history.replaceState(null, '', '/')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('server discovery in the unattended board', () => {
  it('tries again after discovery rejects', async () => {
    discover.mockRejectedValue(new Error('localStorage blocked'))
    render(<App />)
    await elapse(0)
    expect(discover).toHaveBeenCalledTimes(1)
    await elapse(60_000)
    expect(discover.mock.calls.length).toBeGreaterThan(1)
  })

  it('tries again after discovery finds no server', async () => {
    discover.mockResolvedValue(null)
    render(<App />)
    await elapse(0)
    expect(screen.getByText(/No C123 Server found/)).toBeInTheDocument()
    await elapse(60_000)
    expect(discover.mock.calls.length).toBeGreaterThan(1)
  })

  it('tries again after discovery hangs', async () => {
    discover.mockReturnValue(new Promise(() => {}))
    render(<App />)
    await elapse(0)
    expect(discover).toHaveBeenCalledTimes(1)
    await elapse(10 * 60_000)
    expect(discover.mock.calls.length).toBeGreaterThan(1)
  })

  it('pauses longer after each failure', async () => {
    discover.mockRejectedValue(new Error('down'))
    render(<App />)
    await elapse(0)
    const at: number[] = []
    let seen = discover.mock.calls.length
    for (let s = 1; s <= 300; s++) {
      await elapse(1_000)
      if (discover.mock.calls.length !== seen) {
        at.push(s)
        seen = discover.mock.calls.length
      }
    }
    const gaps = at.slice(1).map((v, i) => v - at[i])
    expect(gaps.length).toBeGreaterThanOrEqual(2)
    expect(gaps[gaps.length - 1]).toBeGreaterThan(gaps[0])
  })
})
