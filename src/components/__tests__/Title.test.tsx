import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Title as TitleComponent } from '../EventInfo/Title'

// Renders a title line as the producer fills it
function Title({
  event,
  category = '',
  run = null,
  visible,
}: {
  event: string
  category?: string
  run?: string | null
  visible?: boolean
}) {
  return <TitleComponent title={{ event, category, run }} visible={visible} />
}

// Mock useLayout hook
vi.mock('@/hooks', () => ({
  useLayout: () => ({ layoutMode: 'normal' }),
}))

// =============================================================================
// Title Component Tests (12.4)
// =============================================================================

describe('Title component', () => {
  describe('title and race identification display', () => {
    it('displays "Title CATEGORY/RUN." when all props provided', () => {
      render(<Title event="Jarní slalomy" category="K1M" run="1" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('Jarní slalomy K1M/1.')
    })

    it('displays "Title CATEGORY/2." for a second run', () => {
      render(<Title event="Jarní slalomy" category="K1M" run="2" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('Jarní slalomy K1M/2.')
    })

    it('displays "Title CATEGORY" when there is no run number', () => {
      render(<Title event="World Cup 2025" category="K1M" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('World Cup 2025 K1M')
    })

    it('displays just title when there is no category', () => {
      render(<Title event="World Cup 2025" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('World Cup 2025')
    })

    it('displays just category with run when no title (fallback)', () => {
      render(<Title event="" category="K1M" run="1" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('K1M/1.')
    })

    it('displays just category when no title and no run', () => {
      render(<Title event="" category="K1M" />)

      const titleEl = screen.getByTestId('title')
      expect(titleEl).toHaveTextContent('K1M')
    })

    it('returns null when neither title nor category', () => {
      const { container } = render(<Title event="" />)

      expect(container.firstChild).toBeNull()
    })

    it('returns null when not visible', () => {
      const { container } = render(<Title event="World Cup" category="K1M" visible={false} />)

      expect(container.firstChild).toBeNull()
    })
  })

  describe('title preservation (no uppercase conversion)', () => {
    it('preserves title case as provided', () => {
      render(<Title event="Jarní Slalomy" />)

      expect(screen.getByTestId('title')).toHaveTextContent('Jarní Slalomy')
    })

    it('preserves lowercase title', () => {
      render(<Title event="world cup" />)

      expect(screen.getByTestId('title')).toHaveTextContent('world cup')
    })
  })

  describe('edge cases', () => {
    it('handles special characters in title', () => {
      render(<Title event="Závod 2025 - Praha" />)

      expect(screen.getByTestId('title')).toHaveTextContent('Závod 2025 - Praha')
    })

    it('handles special characters in category', () => {
      render(<Title event="" category="C1Ž-SPEC" />)

      expect(screen.getByTestId('title')).toHaveTextContent('C1Ž-SPEC')
    })

    it('combines title and race identification with space', () => {
      render(<Title event="Event" category="K1M" run="1" />)

      expect(screen.getByTestId('title').textContent).toBe('Event K1M/1.')
    })
  })
})
