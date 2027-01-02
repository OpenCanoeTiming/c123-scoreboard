import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CurrentCompetitor } from '../CurrentCompetitor'
import { featuredRow, miss, penalty, touch } from '@/test/views'

/**
 * Helper to check if element has a class containing substring
 * (CSS modules hash class names, so we check for substrings)
 */
function hasClassContaining(element: Element, substring: string): boolean {
  return element.className.includes(substring)
}

describe('CurrentCompetitor', () => {
  describe('rendering', () => {
    it('renders data-testid "oncourse"', () => {
      const competitor = featuredRow()
      render(<CurrentCompetitor competitor={competitor} />)

      expect(screen.getByTestId('oncourse')).toBeInTheDocument()
    })

    it('renders nothing when competitor is null', () => {
      const { container } = render(<CurrentCompetitor competitor={null} />)

      expect(container.firstChild).toBeNull()
    })

    it('renders bib number prominently', () => {
      const competitor = featuredRow({ bib: '123' })
      render(<CurrentCompetitor competitor={competitor} />)

      expect(screen.getByText('123')).toBeInTheDocument()
    })

    it('renders formatted name', () => {
      const competitor = featuredRow({ name: 'NOVAK Jiri' })
      render(<CurrentCompetitor competitor={competitor} />)

      expect(screen.getByText('NOVAK Jiri')).toBeInTheDocument()
    })

    it('renders time as raw value (not formatted)', () => {
      // Component displays the time as given to match original v1 style
      const competitor = featuredRow({ time: '95.50' })
      render(<CurrentCompetitor competitor={competitor} />)

      // Displayed as-is without MM:SS formatting
      expect(screen.getByText('95.50')).toBeInTheDocument()
    })

    it('renders single row layout matching original v1', () => {
      const competitor = featuredRow()
      const { container } = render(<CurrentCompetitor competitor={competitor} />)

      // Should have row element with layout class
      const row = container.querySelector('[class*="row"]')
      expect(row).toBeInTheDocument()
    })
  })

  describe('visibility', () => {
    it('applies hidden class when visible is false', () => {
      const competitor = featuredRow()
      render(<CurrentCompetitor competitor={competitor} visible={false} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'hidden')).toBe(true)
    })

    it('does not apply hidden class when visible is true', () => {
      const competitor = featuredRow()
      render(<CurrentCompetitor competitor={competitor} visible={true} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'hidden')).toBe(false)
    })

    it('defaults visible to true', () => {
      const competitor = featuredRow()
      render(<CurrentCompetitor competitor={competitor} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'hidden')).toBe(false)
    })
  })

  describe('running indicator', () => {
    it('shows running indicator for competitor on course', () => {
      const competitor = featuredRow({ racing: true })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      // The running indicator is ► (U+25B8)
      const indicator = container.querySelector('[class*="runningIndicator"]')
      expect(indicator).toBeInTheDocument()
      expect(indicator?.textContent).toBe('►')
    })

    it('always shows running indicator (matches original v1)', () => {
      // Original v1 always shows the indicator for CurrentCompetitor
      const competitor = featuredRow({ racing: false })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      // Running indicator is always shown in simplified single-row layout
      const indicator = container.querySelector('[class*="runningIndicator"]')
      expect(indicator).toBeInTheDocument()
    })
  })

  describe('penalty display', () => {
    // Helper to find the total penalty badge (not gate penalties)
    const findPenaltyBadge = (container: HTMLElement) => {
      // The total penalty badge has both 'pen' class and either 'hasPenalty' or 'noPenalty'
      // but NOT 'gatePenalty'
      const penElements = container.querySelectorAll('[class*="pen_"]')
      // Filter to find the one that's NOT a gatePenalty
      for (const el of penElements) {
        if (!el.className.includes('gatePenalty')) {
          return el
        }
      }
      return null
    }

    it('renders total penalty badge', () => {
      const competitor = featuredRow(penalty(4))
      const { container } = render(<CurrentCompetitor competitor={competitor} />)

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(penaltyBadge?.textContent).toBe('4')
    })

    it('applies noPenalty class for zero penalty', () => {
      const competitor = featuredRow(penalty(0))
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(hasClassContaining(penaltyBadge!, 'noPenalty')).toBe(true)
    })

    it('applies hasPenalty class for 2s penalty', () => {
      const competitor = featuredRow(penalty(2))
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(hasClassContaining(penaltyBadge!, 'hasPenalty')).toBe(true)
    })

    it('applies hasPenalty class for 4s penalty (double touch)', () => {
      const competitor = featuredRow(penalty(4))
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(hasClassContaining(penaltyBadge!, 'hasPenalty')).toBe(true)
    })

    it('applies hasPenalty class for 50s penalty', () => {
      const competitor = featuredRow(penalty(50))
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(hasClassContaining(penaltyBadge!, 'hasPenalty')).toBe(true)
    })

    it('applies hasPenalty class for 100s penalty (double miss)', () => {
      const competitor = featuredRow(penalty(100))
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const penaltyBadge = findPenaltyBadge(container)
      expect(penaltyBadge).not.toBeNull()
      expect(hasClassContaining(penaltyBadge!, 'hasPenalty')).toBe(true)
    })
  })

  describe('gate penalties visualization', () => {
    it('renders only gates with penalties (not all gates)', () => {
      // Touch at gate 2, miss at gate 3, the other gates clear
      const competitor = featuredRow({ gatePenalties: [touch(2), miss(3)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      // Should only render 2 badges (gates 2 and 3 with penalties)
      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]') ?? []
      expect(gates.length).toBe(2)
    })

    it('does not render any gates when all gates are clear', () => {
      const competitor = featuredRow({ gatePenalties: [] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]') ?? []
      expect(gates.length).toBe(0)
    })

    it('displays gate NUMBER (not penalty value) with penalty2 class for 2s penalty', () => {
      // Gate 1 has 2s penalty
      const competitor = featuredRow({ gatePenalties: [touch(1)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gate = gatesContainer?.querySelector('[class*="gatePenalty"]')
      expect(gate).not.toBeNull()
      expect(hasClassContaining(gate!, 'penalty2')).toBe(true)
      // Should show gate NUMBER (1), not penalty value (2)
      expect(gate?.textContent).toBe('1')
    })

    it('displays gate NUMBER (not penalty value) with penalty50 class for 50s penalty', () => {
      // Gate 1 has 50s penalty
      const competitor = featuredRow({ gatePenalties: [miss(1)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gate = gatesContainer?.querySelector('[class*="gatePenalty"]')
      expect(gate).not.toBeNull()
      expect(hasClassContaining(gate!, 'penalty50')).toBe(true)
      // Should show gate NUMBER (1), not penalty value (50)
      expect(gate?.textContent).toBe('1')
    })

    it('renders empty gates container when there are no gate penalties', () => {
      const competitor = featuredRow({ gatePenalties: [] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      // No gate penalties: no gate elements inside gatesContainer
      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      expect(gatesContainer).toBeInTheDocument()
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]')
      expect(gates?.length).toBe(0)
    })

    it('renders gate badges with correct gate numbers', () => {
      // Gates 2 and 3 have penalties
      const competitor = featuredRow({ gatePenalties: [touch(2), miss(3)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]')
      expect(gates).not.toBeNull()
      expect(gates?.length).toBe(2)
      // Gate 2 (touch)
      expect(gates?.[0]?.textContent).toBe('2')
      // Gate 3 (miss)
      expect(gates?.[1]?.textContent).toBe('3')
    })

    it('shows multiple penalty gates in correct order', () => {
      // Penalties at gates 2, 4, 7
      const competitor = featuredRow({ gatePenalties: [touch(2), miss(4), touch(7)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]')
      expect(gates?.length).toBe(3)
      expect(gates?.[0]?.textContent).toBe('2') // Gate 2
      expect(gates?.[1]?.textContent).toBe('4') // Gate 4
      expect(gates?.[2]?.textContent).toBe('7') // Gate 7
    })
  })

  describe('departing state', () => {
    it('applies departing class when departing is true', () => {
      const competitor = featuredRow({ departing: true })
      render(<CurrentCompetitor competitor={competitor} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'departing')).toBe(true)
    })

    it('does not apply departing class when departing is false', () => {
      const competitor = featuredRow({ departing: false })
      render(<CurrentCompetitor competitor={competitor} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'departing')).toBe(false)
    })

    it('a default row is not departing', () => {
      const competitor = featuredRow()
      render(<CurrentCompetitor competitor={competitor} />)

      const container = screen.getByTestId('oncourse')
      expect(hasClassContaining(container, 'departing')).toBe(false)
    })
  })

  describe("the finisher's rank", () => {
    it('stands between the name and the gate marks', () => {
      render(<CurrentCompetitor competitor={featuredRow({ name: 'NOVAK Jiri', rank: '3.', gatePenalties: [touch(2)] })} />)

      const name = screen.getByText('NOVAK Jiri')
      const rank = screen.getByText('3.')
      const gates = screen.getByTestId('oncourse').querySelector('[class*="gatesContainer"]')
      expect(name.compareDocumentPosition(rank) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(rank.compareDocumentPosition(gates!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('pulses while the rank is not final, as in the results table', () => {
      render(<CurrentCompetitor competitor={featuredRow({ rank: '3.', rankProvisional: true })} />)

      expect(hasClassContaining(screen.getByText('3.'), 'provisional-pulse')).toBe(true)
    })

    it('does not pulse when final, and is absent without a rank', () => {
      const { rerender } = render(<CurrentCompetitor competitor={featuredRow({ rank: '3.' })} />)
      expect(hasClassContaining(screen.getByText('3.'), 'provisional-pulse')).toBe(false)

      rerender(<CurrentCompetitor competitor={featuredRow({ rank: '' })} />)
      expect(screen.getByTestId('oncourse').querySelector('[class*="rank"]')).toBeNull()
    })
  })

  describe('edge cases', () => {
    it('handles competitor with empty name', () => {
      const competitor = featuredRow({ name: '' })
      render(<CurrentCompetitor competitor={competitor} />)

      // Should not crash, container should render
      expect(screen.getByTestId('oncourse')).toBeInTheDocument()
    })

    it('handles competitor with very long name', () => {
      const competitor = featuredRow({
        name: 'SUPERLONGFAMILYNAME VeryLongGivenNameThatShouldBeTruncated',
      })
      render(<CurrentCompetitor competitor={competitor} />)

      expect(screen.getByTestId('oncourse')).toBeInTheDocument()
    })

    it('handles competitor with zero time', () => {
      const competitor = featuredRow({ time: '0' })
      render(<CurrentCompetitor competitor={competitor} />)

      expect(screen.getByTestId('oncourse')).toBeInTheDocument()
    })

    it('handles competitor without gate penalties', () => {
      const competitor = featuredRow({ gatePenalties: [] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]')
      expect(gates?.length).toBe(0)
    })

    it('handles competitor with many gates with penalties', () => {
      // 25 gates (typical for slalom), penalties at gates 5, 10, 15, 20
      const competitor = featuredRow({ gatePenalties: [touch(5), miss(10), touch(15), touch(20)] })
      const { container } = render(
        <CurrentCompetitor competitor={competitor} />
      )

      const gatesContainer = container.querySelector('[class*="gatesContainer"]')
      const gates = gatesContainer?.querySelectorAll('[class*="gatePenalty"]')
      // Only 4 gates have penalties
      expect(gates?.length).toBe(4)
      expect(gates?.[0]?.textContent).toBe('5')
      expect(gates?.[1]?.textContent).toBe('10')
      expect(gates?.[2]?.textContent).toBe('15')
      expect(gates?.[3]?.textContent).toBe('20')
    })
  })
})
