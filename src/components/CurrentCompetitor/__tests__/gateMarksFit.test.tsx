import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, act } from '@testing-library/react'
import { CurrentCompetitor } from '../CurrentCompetitor'
import { featuredRow, touch, miss } from '@/test/views'

// jsdom has no layout. The row's width and the width its content needs are stood in for by numbers that behave
// like the grid does: what the row needs is the room of everything but the marks (300) plus a fixed width per
// mark that is shown, and `scrollWidth > clientWidth` is what the real engine reports when the tracks do not
// fit. The decision must be read from the content with the marks shown, never from its own last answer.
const MARK_WIDTH = 50
const REST = 300
let rowWidth = 500

type Observer = { notify: () => void }
const observers: Observer[] = []

class FakeResizeObserver {
  constructor(private callback: () => void) {
    observers.push({ notify: () => this.callback() })
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

const rowOf = (el: HTMLElement) => el.querySelector('[data-testid="oncourse"] > div') as HTMLElement
const marksShown = (row: Element) => [...row.querySelectorAll('span')].filter((s) => s.textContent !== '►').length

function stubLayout() {
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  const isRow = (el: HTMLElement) => el.parentElement?.getAttribute('data-testid') === 'oncourse'
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return isRow(this) ? rowWidth : 0
  })
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
    if (!isRow(this)) return 0
    // marks the board has not hidden take room; a hidden mark takes none
    const takingRoom = this.getAttribute('data-gate-marks') === 'hidden' ? 0 : marksShown(this)
    return REST + MARK_WIDTH * takingRoom
  })
}

const gates = (n: number) => Array.from({ length: n }, (_, i) => (i % 2 ? miss(i + 1) : touch(i + 1)))
const state = (el: HTMLElement) => rowOf(el).getAttribute('data-gate-marks')

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  observers.length = 0
  rowWidth = 500
})

describe('on-course gate marks and the room beside the name, the sum and the time', () => {
  it('keeps the marks when they fit', () => {
    stubLayout()
    const { container } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(3) })} />)
    expect(state(container)).not.toBe('hidden')
  })

  it('keeps the marks when they fill the row exactly', () => {
    stubLayout()
    const { container } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(4) })} />)
    expect(state(container)).not.toBe('hidden')
  })

  it('hides all marks, not some, when one more does not fit', () => {
    stubLayout()
    const { container } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(5) })} />)
    expect(state(container)).toBe('hidden')
  })

  it('shows the marks again for the next finisher who has few', () => {
    stubLayout()
    const { container, rerender } = render(<CurrentCompetitor competitor={featuredRow({ bib: '1', gatePenalties: gates(8) })} />)
    expect(state(container)).toBe('hidden')
    rerender(<CurrentCompetitor competitor={featuredRow({ bib: '2', gatePenalties: gates(1) })} />)
    expect(state(container)).not.toBe('hidden')
  })

  it('decides for a new finisher in the same commit, so no frame is drawn with a broken row', () => {
    stubLayout()
    const { container, rerender } = render(<CurrentCompetitor competitor={featuredRow({ bib: '1', gatePenalties: gates(1) })} />)
    rerender(<CurrentCompetitor competitor={featuredRow({ bib: '2', gatePenalties: gates(8) })} />)
    expect(state(container)).toBe('hidden')
  })

  it('does not flip back and forth when the content sits at the boundary: the same input gives the same answer', () => {
    stubLayout()
    const { container, rerender } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(5) })} />)
    for (let i = 0; i < 4; i++) {
      rerender(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(5), time: `${90 + i}.00` })} />)
      act(() => observers.forEach((o) => o.notify()))
      expect(state(container)).toBe('hidden')
    }
  })

  it('decides again when the row changes its width', () => {
    stubLayout()
    const { container } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(4) })} />)
    expect(state(container)).not.toBe('hidden')
    rowWidth = 450
    act(() => observers.forEach((o) => o.notify()))
    expect(state(container)).toBe('hidden')
    rowWidth = 800
    act(() => observers.forEach((o) => o.notify()))
    expect(state(container)).not.toBe('hidden')
  })

  it('keeps hidden marks in the document, so the next measure can read their width', () => {
    stubLayout()
    const { container } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(8) })} />)
    expect(state(container)).toBe('hidden')
    expect(marksShown(rowOf(container))).toBe(8)
  })

  it('observes the row once while the time ticks, and still decides again on each content change', () => {
    stubLayout()
    const { container, rerender } = render(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(1), time: '10.00' })} />)
    for (let i = 1; i <= 10; i++) {
      rerender(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(1), time: `${10 + i}.00` })} />)
    }
    expect(observers).toHaveLength(1)
    rerender(<CurrentCompetitor competitor={featuredRow({ gatePenalties: gates(8), time: '21.00' })} />)
    expect(state(container)).toBe('hidden')
    expect(observers).toHaveLength(1)
  })
})
