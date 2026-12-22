import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

// The featured pick, the name formatting and the gate parsing run in the view-model, above the two
// area boundaries. An unattended board has nobody to reload it, so a throw there must show the boundary's
// retry and the board must come back by itself.

const view = vi.hoisted(() => ({ failing: false }))
vi.mock('@/view/selectBoardView', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/view/selectBoardView')>()
  return {
    ...actual,
    selectBoardView: ((...args: Parameters<typeof actual.selectBoardView>) => {
      if (view.failing) {
        throw new Error('view-model failed')
      }
      return actual.selectBoardView(...args)
    }) as typeof actual.selectBoardView,
  }
})

import App from '@/App'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) // setImmediate stays real: the fixture loads by dynamic import
  vi.spyOn(console, 'error').mockImplementation(() => {})
  window.history.replaceState(null, '', '/?source=fixture&fixture=slalom-k1m-one-run')
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

/** Lets the fixture load (a dynamic import) and time pass, until `done` holds. */
async function until(done: () => boolean) {
  for (let i = 0; i < 400 && !done(); i++) {
    await act(async () => {
      await new Promise<void>((r) => setImmediate(r))
      await vi.advanceTimersByTimeAsync(50)
    })
  }
}

describe('a throw in the view-model', () => {
  it('shows the boundary and the board comes back without a person', async () => {
    view.failing = true // React renders a failed tree again before it gives up, so one call is not enough
    render(<App />)
    await until(() => screen.queryByTestId('error-boundary') !== null)
    expect(screen.getByTestId('error-boundary')).toHaveTextContent('view-model failed')
    view.failing = false

    await until(() => screen.queryByTestId('results-list') !== null)
    expect(screen.queryByTestId('error-boundary')).toBeNull()
    expect(screen.getByTestId('results-list')).toBeInTheDocument()
  })
})
