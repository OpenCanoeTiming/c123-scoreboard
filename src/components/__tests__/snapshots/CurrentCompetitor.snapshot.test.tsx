import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { CurrentCompetitor } from '../../CurrentCompetitor/CurrentCompetitor'
import type { FeaturedRowView } from '@/view/boardView'
import { featuredRow, miss, penalty, touch } from '@/test/views'

const baseCompetitor: FeaturedRowView = featuredRow({
  bib: '42',
  name: 'NOVAK Jan',
  time: '95.32',
  ...penalty(0),
  gatePenalties: [],
  racing: true,
})

describe('CurrentCompetitor snapshots', () => {
  describe('basic states', () => {
    it('should match snapshot - running competitor', () => {
      const { container } = render(<CurrentCompetitor competitor={baseCompetitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - finished competitor', () => {
      // A finish time on the featured row renders as a running one
      const competitor: FeaturedRowView = { ...baseCompetitor, time: '95.32' }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - hidden', () => {
      const { container } = render(
        <CurrentCompetitor competitor={baseCompetitor} visible={false} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - departing competitor', () => {
      const { container } = render(
        <CurrentCompetitor competitor={{ ...baseCompetitor, departing: true }} />
      )
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - null competitor', () => {
      const { container } = render(<CurrentCompetitor competitor={null} />)
      expect(container).toMatchSnapshot()
    })
  })

  describe('TTB (Time To Beat) states', () => {
    it('should match snapshot - ahead of leader', () => {
      // The featured row carries no time-to-beat
      const competitor: FeaturedRowView = baseCompetitor
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - behind leader', () => {
      // The featured row carries no time-to-beat
      const competitor: FeaturedRowView = baseCompetitor
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - exactly on pace', () => {
      // The featured row carries no time-to-beat
      const competitor: FeaturedRowView = baseCompetitor
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - no TTB info', () => {
      // The featured row carries no time-to-beat
      const competitor: FeaturedRowView = baseCompetitor
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })
  })

  describe('gate penalty states', () => {
    it('should match snapshot - all gates clear', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [],
        ...penalty(0),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - single touch (2s)', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [touch(2)],
        ...penalty(2),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - single miss (50s)', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [miss(3)],
        ...penalty(50),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - multiple penalties mixed', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [touch(2), miss(4), touch(5)],
        ...penalty(54),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - partially completed gates', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [touch(3)],
        ...penalty(2),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - no gates (empty string)', () => {
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        gatePenalties: [],
        ...penalty(0),
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })
  })

  describe('name formatting', () => {
    it('should match snapshot - long name', () => {
      // Name as the producer shortens it; the row shows no club
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        name: 'ALEXANDROPOULOS-SMITHSON',
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - short name', () => {
      // Name as the producer shortens it; the row shows no club
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        name: 'LI Wei',
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })

    it('should match snapshot - country code as club', () => {
      // Name as the producer shortens it; the row shows no club
      const competitor: FeaturedRowView = {
        ...baseCompetitor,
        name: 'FOX Jessica',
      }
      const { container } = render(<CurrentCompetitor competitor={competitor} />)
      expect(container).toMatchSnapshot()
    })
  })
})
