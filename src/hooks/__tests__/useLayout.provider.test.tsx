import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act, cleanup } from '@testing-library/react'
import { ClockProvider } from '@/clock/clockContext'
import { createFakeClock, type FakeClock } from '@/clock/fakeClock'
import { useLayout, LayoutProvider, type LayoutConfig } from '../useLayout'

// c123-scoreboard#217: the board computes its layout once; every component reads the same value.

let clock: FakeClock
const seen: LayoutConfig[][] = []

function Probe({ index }: { index: number }) {
  const layout = useLayout()
  ;(seen[index] ??= []).push(layout)
  return null
}

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { value: width, writable: true, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: height, writable: true, configurable: true })
}

function board() {
  return (
    <ClockProvider clock={clock}>
      <LayoutProvider>
        <Probe index={0} />
        <Probe index={1} />
        <Probe index={2} />
      </LayoutProvider>
    </ClockProvider>
  )
}

beforeEach(() => {
  clock = createFakeClock(1_700_000_000_000)
  seen.length = 0
  setViewport(1080, 1920)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  document.documentElement.style.removeProperty('--row-height')
})

describe('one layout computation', () => {
  it('adds one resize listener for any number of readers', () => {
    const add = vi.spyOn(window, 'addEventListener')
    render(board())
    expect(add.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1)
  })

  it('after a resize and the debounce every reader holds the same value and the CSS variables are written once', () => {
    render(board())
    const setProperty = vi.spyOn(document.documentElement.style, 'setProperty')

    setViewport(1920, 480)
    act(() => {
      window.dispatchEvent(new Event('resize'))
      clock.advance(100)
    })

    const last = seen.map((s) => s[s.length - 1])
    expect(last[0].layoutMode).toBe('ledwall')
    expect(last[0].viewportWidth).toBe(1920)
    for (const l of last) {
      expect(l.layoutMode).toBe(last[0].layoutMode)
      expect(l.rowHeight).toBe(last[0].rowHeight)
    }
    expect(setProperty.mock.calls.filter(([name]) => name === '--row-height')).toHaveLength(1)
  })
})
