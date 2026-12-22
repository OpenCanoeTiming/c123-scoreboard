import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { ResultRow } from '../ResultRow'
import { featuredRow, resultRow } from '@/test/views'
import { CurrentCompetitor } from '@/components/CurrentCompetitor/CurrentCompetitor'

// Club and nation in the name cell of a results row: right-aligned inside the cell, next to the result, with a
// visible gap after it; the on-course row never has one. Off (an empty club cell) is today's row.

const css = readFileSync('src/components/ResultsList/ResultsList.module.css', 'utf8')
const rule = (selector: string) => {
  const m = css.match(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`))
  return m ? m[1]! : ''
}

const layouts = ['vertical', 'ledwall'] as const

describe.each(layouts)('%s: the club inside the name cell', (layoutMode) => {
  it('the club is a child of the name cell, after the name', () => {
    render(<ResultRow row={resultRow({ name: 'NOVAK Jiri', club: 'Dukla · CZE' })} layoutMode={layoutMode} />)
    const club = screen.getByText('Dukla · CZE')
    const nameCell = screen.getByText('NOVAK Jiri').parentElement!
    expect(club.parentElement).toBe(nameCell)
    expect(nameCell.lastElementChild).toBe(club)
  })

  it('the row keeps its cells: the club adds none to the row', () => {
    const { container: plain } = render(<ResultRow row={resultRow()} layoutMode={layoutMode} />)
    const { container: withClub } = render(<ResultRow row={resultRow({ club: 'Dukla' })} layoutMode={layoutMode} />)
    expect(withClub.firstElementChild!.children.length).toBe(plain.firstElementChild!.children.length)
  })

  it('an empty club cell is today\'s row: the name cell holds the name alone', () => {
    const { container } = render(<ResultRow row={resultRow({ name: 'NOVAK Jiri', club: '' })} layoutMode={layoutMode} />)
    const nameCell = screen.getByText('NOVAK Jiri')
    expect(nameCell.children.length).toBe(0)
    expect(container.querySelector('[data-club]')).toBeNull()
  })

  it('the order of the cells is rank, bib, name (club inside it), result', () => {
    const { container } = render(
      <ResultRow row={resultRow({ rank: '3.', bib: '7', name: 'NOVAK Jiri', club: 'Dukla' })} layoutMode={layoutMode} />
    )
    const cells = [...container.firstElementChild!.children].map((c) => c.textContent)
    expect(cells.slice(0, 3)).toEqual(['3.', '7', 'NOVAK JiriDukla'])
    expect(cells.slice(3).join(' ')).toContain('90.50')
  })

  it('the provisional pulse stays on rank, penalty and time and does not reach the name cell', () => {
    render(
      <ResultRow row={resultRow({ name: 'NOVAK Jiri', club: 'Dukla', provisional: true })} layoutMode={layoutMode} />
    )
    expect(screen.getByText('1.').classList.contains('provisional-pulse')).toBe(true)
    expect(screen.getByText('Dukla').classList.contains('provisional-pulse')).toBe(false)
    expect(screen.getByText('NOVAK Jiri').classList.contains('provisional-pulse')).toBe(false)
  })
})

describe('the gap after the club cell', () => {
  it('the club cell carries its own gap to what follows, on both layouts', () => {
    expect(rule('.club')).toMatch(/padding-right:\s*(?!0\b)[\d.]+(px|em|rem|ch)/)
  })

  it('the name gives up the width: it shrinks and is cut, the club keeps its size', () => {
    expect(rule('.nameText')).toMatch(/min-width:\s*0/)
    expect(rule('.nameText')).toMatch(/text-overflow:\s*ellipsis/)
    expect(rule('.club')).toMatch(/flex:\s*0 0 auto/)
  })

  it('the club is right-aligned and sized for 10 characters', () => {
    expect(rule('.club')).toMatch(/text-align:\s*right/)
    expect(rule('.club')).toMatch(/min-width:\s*10ch/)
  })
})

describe('the on-course row', () => {
  it('carries no club or nation: the view has no field for them', () => {
    const { container } = render(<CurrentCompetitor competitor={featuredRow()} />)
    expect(container.querySelector('[class*="club"]')).toBeNull()
    expect(Object.keys(featuredRow())).not.toContain('club')
    expect(Object.keys(featuredRow())).not.toContain('nation')
  })
})
