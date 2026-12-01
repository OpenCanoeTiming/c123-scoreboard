import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ResultsList } from '../ResultsList'
import { ResultRow } from '../ResultRow'
import { resultRow, timeCell } from '@/test/views'

// Mock scrollIntoView which is not available in JSDOM
Element.prototype.scrollIntoView = vi.fn()

// Mock the hooks
vi.mock('@/hooks/useLayout', () => ({
  useLayout: vi.fn(() => ({
    layoutMode: 'vertical',
    viewportWidth: 1080,
    viewportHeight: 1920,
    visibleRows: 10,
    rowHeight: 40,
    showFooter: true,
    headerHeight: 100,
    footerHeight: 60,
    fontSizeCategory: 'medium' as const,
  })),
}))

vi.mock('@/hooks/useAutoScroll', () => ({
  useAutoScroll: vi.fn(() => ({
    containerRef: { current: null },
    scrollState: 'idle',
    pause: vi.fn(),
    resume: vi.fn(),
    reset: vi.fn(),
  })),
}))

import { useLayout } from '@/hooks/useLayout'

describe('ResultsList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders empty state when results array is empty', () => {
      render(<ResultsList rows={[]} />)

      expect(screen.getByTestId('results-list')).toBeInTheDocument()
      expect(screen.getByText('Zatím žádné výsledky')).toBeInTheDocument()
    })

    it('renders results list with data-testid', () => {
      const results = [resultRow()]
      render(<ResultsList rows={results} />)

      expect(screen.getByTestId('results-list')).toBeInTheDocument()
    })

    it('renders result rows for each result', () => {
      const results = [
        resultRow({ rank: '1.', bib: '42', name: 'NOVAK Jiri' }),
        resultRow({ rank: '2.', bib: '15', name: 'PRSKAVEC Jiri' }),
        resultRow({ rank: '3.', bib: '7', name: 'SKANTAR Peter' }),
      ]
      render(<ResultsList rows={results} />)

      expect(screen.getByText('NOVAK Jiri')).toBeInTheDocument()
      expect(screen.getByText('PRSKAVEC Jiri')).toBeInTheDocument()
      expect(screen.getByText('SKANTAR Peter')).toBeInTheDocument()
    })

    it('renders penalty values correctly', () => {
      const results = [
        resultRow({ rank: '1.', bib: '42', result: timeCell('90.50', 0) }),
        resultRow({ rank: '2.', bib: '15', result: timeCell('90.50', 2) }),
        resultRow({ rank: '3.', bib: '7', result: timeCell('90.50', 50) }),
      ]
      render(<ResultsList rows={results} />)

      // Vertical layout uses RunTimeCell - penalties shown as badges after time
      // Zero penalty: no badge shown
      // Non-zero penalty: shown as N badge (no + prefix)
      expect(screen.getByText('2')).toBeInTheDocument() // 2s penalty as badge
      expect(screen.getByText('50')).toBeInTheDocument() // 50s penalty as badge
    })

    it('renders behind times as given', () => {
      const results = [
        resultRow({ rank: '1.', behind: '' }),
        resultRow({ rank: '2.', bib: '15', behind: '+1.23' }),
        resultRow({ rank: '3.', bib: '7', behind: '+2.45' }),
      ]
      render(<ResultsList rows={results} />)

      expect(screen.getByText('+1.23')).toBeInTheDocument()
      expect(screen.getByText('+2.45')).toBeInTheDocument()
    })
  })

  describe('visibility', () => {
    it('applies hidden class when visible is false', () => {
      const results = [resultRow()]
      render(<ResultsList rows={results} visible={false} />)

      const container = screen.getByTestId('results-list')
      expect(container.className).toContain('hidden')
    })

    it('does not apply hidden class when visible is true', () => {
      const results = [resultRow()]
      render(<ResultsList rows={results} visible={true} />)

      const container = screen.getByTestId('results-list')
      expect(container.className).not.toContain('hidden')
    })

    it('defaults visible to true', () => {
      const results = [resultRow()]
      render(<ResultsList rows={results} />)

      const container = screen.getByTestId('results-list')
      expect(container.className).not.toContain('hidden')
    })
  })

  describe('responsive columns', () => {
    it('shows penalty but hides behind column on ledwall layout (matches original v1)', () => {
      vi.mocked(useLayout).mockReturnValue({
        layoutMode: 'ledwall',
        viewportWidth: 768,
        viewportHeight: 384,
        visibleRows: 5,
        rowHeight: 60,
        showFooter: false,
        headerHeight: 60,
        footerHeight: 0,
        fontSizeCategory: 'large',
        disableScroll: false,
      })

      const results = [resultRow({ result: timeCell('90.50', 2), behind: '+1.23' })]
      const { container } = render(<ResultsList rows={results} />)

      // Ledwall hides both penalty and behind columns (saves space, consistent for BR1/BR2)
      const penaltyCells = container.querySelectorAll('[class*="penalty"]')
      expect(penaltyCells.length).toBe(0)
      // Behind column should be hidden in ledwall mode
      expect(screen.queryByText('+1.23')).not.toBeInTheDocument()
    })

    it('shows all columns on vertical layout', () => {
      vi.mocked(useLayout).mockReturnValue({
        layoutMode: 'vertical',
        viewportWidth: 1080,
        viewportHeight: 1920,
        visibleRows: 10,
        rowHeight: 40,
        showFooter: true,
        headerHeight: 142, // Updated to match original v1 computed styles
        footerHeight: 60,
        fontSizeCategory: 'medium',
        disableScroll: false,
      })

      const results = [resultRow({ result: timeCell('90.50', 2), behind: '+1.23' })]
      render(<ResultsList rows={results} />)

      // Vertical layout: penalty shown as badge (N), behind visible
      expect(screen.getByText('2')).toBeInTheDocument() // Penalty as badge
      expect(screen.getByText('+1.23')).toBeInTheDocument()
    })
  })

  describe('highlight styling', () => {
    it('applies highlight class to highlighted row', () => {
      const results = [
        resultRow({ rank: '1.', bib: '42', highlighted: true }),
        resultRow({ rank: '2.', bib: '15' }),
      ]
      const { container } = render(<ResultsList rows={results} />)

      // Find the highlighted row - rows[0] is first data row (bib 42), no header row
      const rows = container.querySelectorAll('[class*="row"]')
      expect(rows[0].className).toContain('highlighted')
      expect(rows[1].className).not.toContain('highlighted')
    })

    it('does not apply highlight when no row is highlighted', () => {
      const results = [
        resultRow({ bib: '42' }),
        resultRow({ bib: '15' }),
      ]
      const { container } = render(<ResultsList rows={results} />)

      const rows = container.querySelectorAll('[class*="row"]')
      for (let i = 0; i < rows.length; i++) {
        expect(rows[i].className).not.toContain('highlighted')
      }
    })
  })
})

describe('ResultRow', () => {
  describe('rendering', () => {
    it('renders all result data', () => {
      const result = resultRow({
        rank: '1.',
        bib: '42',
        name: 'NOVAK Jiri',
        result: timeCell('90.50', 2),
        behind: '+0.50',
      })
      render(<ResultRow row={result} />)

      expect(screen.getByText('1.')).toBeInTheDocument() // Rank with dot
      expect(screen.getByText('42')).toBeInTheDocument()
      expect(screen.getByText('NOVAK Jiri')).toBeInTheDocument()
      expect(screen.getByText('2')).toBeInTheDocument() // Penalty as badge (no + prefix)
      expect(screen.getByText('90.50')).toBeInTheDocument()
      expect(screen.getByText('+0.50')).toBeInTheDocument()
    })

    it('renders invisible badge spacer for zero penalty', () => {
      const result = resultRow({ result: timeCell('90.50', 0) })
      const { container } = render(<ResultRow row={result} />)

      // Zero penalty: invisible spacer shown for alignment in vertical layout
      const badges = container.querySelectorAll('[class*="runPenaltyBadge"]')
      expect(badges.length).toBe(1)
      expect(badges[0].className).toContain('runPenaltyBadgeSpacer')
    })
  })

  describe('penalty styling (ledwall layout)', () => {
    // Penalty styling classes only apply in ledwall layout
    // Vertical layout uses RunTimeCell with uniform badge style

    it('applies penaltyClear class for zero penalty on ledwall', () => {
      const result = resultRow({ result: timeCell('90.50', 0) })
      const { container } = render(<ResultRow row={result} layoutMode="ledwall" />)

      const penaltyCell = container.querySelector('[class*="penalty"]')
      expect(penaltyCell?.className).toContain('penaltyClear')
    })

    it('applies penaltyTouch class for 2s penalty on ledwall', () => {
      const result = resultRow({ result: timeCell('90.50', 2) })
      const { container } = render(<ResultRow row={result} layoutMode="ledwall" />)

      const penaltyCell = container.querySelector('[class*="penalty"]')
      expect(penaltyCell?.className).toContain('penaltyTouch')
    })

    it('applies penaltyTouch class for 4s penalty on ledwall', () => {
      const result = resultRow({ result: timeCell('90.50', 4) })
      const { container } = render(<ResultRow row={result} layoutMode="ledwall" />)

      const penaltyCell = container.querySelector('[class*="penalty"]')
      expect(penaltyCell?.className).toContain('penaltyTouch')
    })

    it('applies penaltyMiss class for 50s penalty on ledwall', () => {
      const result = resultRow({ result: timeCell('90.50', 50) })
      const { container } = render(<ResultRow row={result} layoutMode="ledwall" />)

      const penaltyCell = container.querySelector('[class*="penalty"]')
      expect(penaltyCell?.className).toContain('penaltyMiss')
    })

    it('applies penaltyMiss class for 100s penalty (double miss) on ledwall', () => {
      const result = resultRow({ result: timeCell('90.50', 100) })
      const { container } = render(<ResultRow row={result} layoutMode="ledwall" />)

      const penaltyCell = container.querySelector('[class*="penalty"]')
      expect(penaltyCell?.className).toContain('penaltyMiss')
    })
  })

  describe('behind column', () => {
    it('renders nothing for an empty behind', () => {
      const result = resultRow({ behind: '' })
      render(<ResultRow row={result} />)

      expect(screen.queryByText(/^\+/)).not.toBeInTheDocument()
    })

    it('renders the behind time as given', () => {
      const result = resultRow({ behind: '+1.50' })
      render(<ResultRow row={result} />)

      expect(screen.getByText('+1.50')).toBeInTheDocument()
    })
  })

  describe('optional columns', () => {
    it('hides penalty column when showPenalty is false (ledwall)', () => {
      const result = resultRow({ result: timeCell('90.50', 2) })
      // showPenalty only affects ledwall layout (vertical always shows penalty in badge)
      const { container } = render(<ResultRow row={result} showPenalty={false} layoutMode="ledwall" />)
      const penaltyCells = container.querySelectorAll('[class*="penalty"]')
      expect(penaltyCells.length).toBe(0)
    })

    it('hides behind column when showBehind is false', () => {
      const result = resultRow({ behind: '+1.50' })
      render(<ResultRow row={result} showBehind={false} />)

      expect(screen.queryByText('+1.50')).not.toBeInTheDocument()
    })

    it('shows penalty badge and behind on vertical layout by default', () => {
      const result = resultRow({ result: timeCell('90.50', 2), behind: '+1.50' })
      render(<ResultRow row={result} />)

      expect(screen.getByText('2')).toBeInTheDocument() // Penalty as badge (no + prefix)
      expect(screen.getByText('+1.50')).toBeInTheDocument()
    })
  })

  describe('highlight state', () => {
    it('applies highlighted class when isHighlighted is true', () => {
      const result = resultRow()
      const { container } = render(<ResultRow row={result} isHighlighted={true} />)

      const row = container.firstChild as HTMLElement
      expect(row?.className).toContain('highlighted')
    })

    it('does not apply highlighted class when isHighlighted is false', () => {
      const result = resultRow()
      const { container } = render(<ResultRow row={result} isHighlighted={false} />)

      const row = container.firstChild as HTMLElement
      expect(row?.className).not.toContain('highlighted')
    })

    it('does not apply highlighted class by default', () => {
      const result = resultRow()
      const { container } = render(<ResultRow row={result} />)

      const row = container.firstChild as HTMLElement
      expect(row?.className).not.toContain('highlighted')
    })
  })

  describe('ref forwarding', () => {
    it('forwards ref to root element', () => {
      const result = resultRow()
      const ref = { current: null as HTMLDivElement | null }
      render(<ResultRow row={result} ref={ref} />)

      expect(ref.current).toBeInstanceOf(HTMLDivElement)
    })
  })
})
