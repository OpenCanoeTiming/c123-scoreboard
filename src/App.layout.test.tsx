import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, configure, render, screen } from '@testing-library/react'
import App from '@/App'

// c123-scoreboard#217: the whole board adds one resize listener, not one per component that reads the layout.
configure({ asyncUtilTimeout: 30_000 })
vi.setConfig({ testTimeout: 40_000 })

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('App layout', () => {
  it('the fixture board adds exactly one resize listener to window', async () => {
    window.history.replaceState(null, '', '/?source=fixture&fixture=slalom-populated-board')
    const add = vi.spyOn(window, 'addEventListener')
    render(<App />)
    await screen.findByTestId('title')
    expect(add.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)
  })
})
