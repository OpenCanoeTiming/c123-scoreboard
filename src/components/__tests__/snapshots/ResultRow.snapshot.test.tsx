import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { ResultRow } from '../../ResultsList/ResultRow'
import type { ResultRowView } from '@/view/boardView'
import { resultRow, timeCell } from '@/test/views'

const baseResult: ResultRowView = resultRow({
  rank: '1.',
  bib: '42',
  name: 'NOVAK Jan',
  result: timeCell('95.32', 0),
  behind: '',
})

describe('ResultRow snapshots', () => {
  describe('basic states', () => {
    it('should match snapshot - leader (no behind)', () => {
      const { container } = render(<ResultRow row={baseResult} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - with behind time', () => {
      const result: ResultRowView = {
        ...baseResult,
        rank: '2.',
        bib: '15',
        name: 'SVOBODA Petr',
        result: timeCell('97.45', 0),
        behind: '+2.13',
      }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - highlighted', () => {
      const { container } = render(
        <ResultRow row={baseResult} isHighlighted={true} />
      )
      expect(container).toMatchSnapshot()
    })
  })

  describe('penalty states', () => {
    it('should match snapshot - zero penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('95.32', 0) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - 2s touch penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('97.32', 2) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - 4s double touch penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('99.32', 4) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - 50s miss penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('145.32', 50) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - 52s combined penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('147.32', 52) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - 100s multiple miss penalty', () => {
      const result: ResultRowView = { ...baseResult, result: timeCell('195.32', 100) }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })
  })

  describe('column visibility', () => {
    it('should match snapshot - penalty hidden (ledwall mode)', () => {
      const { container } = render(
        <ResultRow row={baseResult} showPenalty={false} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - behind hidden', () => {
      const result: ResultRowView = { ...baseResult, behind: '+2.13' }
      const { container } = render(
        <ResultRow row={result} showBehind={false} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - both columns hidden (compact ledwall)', () => {
      const { container } = render(
        <ResultRow row={baseResult} showPenalty={false} showBehind={false} />
      )
      expect(container).toMatchSnapshot()
    })
  })

  describe('name formatting', () => {
    it('should match snapshot - long name', () => {
      // Name as the producer shortens it
      const result: ResultRowView = {
        ...baseResult,
        name: 'ALEXANDROPOULOS-SMITHSON',
      }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - short name', () => {
      const result: ResultRowView = {
        ...baseResult,
        name: 'LI Wei',
      }
      const { container } = render(<ResultRow row={result} />)
      expect(container).toMatchSnapshot()
    })
  })

  describe('ledwall mode', () => {
    it('should match snapshot - ledwall layout', () => {
      const { container } = render(
        <ResultRow row={baseResult} layoutMode="ledwall" showBehind={false} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - ledwall with long time (>100s)', () => {
      const result: ResultRowView = {
        ...baseResult,
        result: timeCell('353.91', 206),
        behind: '+272.19',
      }
      const { container } = render(
        <ResultRow row={result} layoutMode="ledwall" showBehind={false} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - ledwall highlighted', () => {
      const { container } = render(
        <ResultRow row={baseResult} layoutMode="ledwall" showBehind={false} isHighlighted={true} />
      )
      expect(container).toMatchSnapshot()
    })
  })
})
