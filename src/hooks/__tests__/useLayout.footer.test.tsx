import { describe, it, expect, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { ClockProvider } from '@/clock/clockContext'
import { createFakeClock } from '@/clock/fakeClock'
import { saveAssets } from '@/utils/assetStorage'
import { useLayout } from '../useLayout'

// The strip of an empty footer is not drawn, so the automatic number of rows counts its height.
function rowsAt(height: number) {
  Object.defineProperty(window, 'innerWidth', { value: 1080, writable: true, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: height, writable: true, configurable: true })
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(ClockProvider, { clock: createFakeClock(1_700_000_000_000), children })
  return renderHook(() => useLayout(), { wrapper }).result.current
}

afterEach(() => localStorage.clear())

describe('automatic rows without a footer image', () => {
  it('uses the height of the footer strip when the footer image is none', () => {
    const withFooter = rowsAt(1500)
    saveAssets({ footerImageUrl: 'none' })
    const without = rowsAt(1500)
    expect(without.visibleRows).toBeGreaterThan(withFooter.visibleRows)
    expect(without.footerHeight).toBe(0)
    expect(withFooter.footerHeight).toBe(60)
  })
})
