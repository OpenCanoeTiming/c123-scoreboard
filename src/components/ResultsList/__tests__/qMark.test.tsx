import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { ResultRow } from '../ResultRow'
import { resultRow } from '@/test/views'

// The Q mark of a qualified row: a badge at the right end of the name cell, after the club and nation when they
// are shown, directly before the result. Order of a row: rank, bib, name, club, Q, result. It has its own gap to the
// time on every row, and on a marked row the name is what gives up width.

const css = readFileSync('src/components/ResultsList/ResultsList.module.css', 'utf8')
const rule = (selector: string) => {
  const m = css.match(new RegExp(`(?:^|\\n)${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`))
  return m ? m[1]! : ''
}

describe.each(['vertical', 'ledwall'] as const)('%s: the Q mark', (layoutMode) => {
  it('a qualified row shows the Q at the end of the name cell, after the name', () => {
    render(<ResultRow row={resultRow({ name: 'NOVAK Jiri', qualified: true })} layoutMode={layoutMode} />)
    const q = screen.getByText('Q')
    const nameCell = screen.getByText('NOVAK Jiri').parentElement!
    expect(q.parentElement).toBe(nameCell)
    expect(nameCell.lastElementChild).toBe(q)
  })

  it('a row that is not qualified shows no Q and keeps today\'s name cell', () => {
    render(<ResultRow row={resultRow({ name: 'NOVAK Jiri', qualified: false })} layoutMode={layoutMode} />)
    expect(screen.queryByText('Q')).toBeNull()
    expect(screen.getByText('NOVAK Jiri').children.length).toBe(0)
  })

  it('with club and nation the Q comes after them: name, club, Q', () => {
    render(<ResultRow row={resultRow({ name: 'NOVAK Jiri', club: 'Dukla · CZE', qualified: true })} layoutMode={layoutMode} />)
    const nameCell = screen.getByText('NOVAK Jiri').parentElement!
    expect([...nameCell.children].map((c) => c.textContent)).toEqual(['NOVAK Jiri', 'Dukla · CZE', 'Q'])
  })

  it('the row keeps its cells: rank, bib, name, then the result', () => {
    const { container } = render(
      <ResultRow row={resultRow({ rank: '3.', bib: '7', name: 'NOVAK Jiri', qualified: true })} layoutMode={layoutMode} />
    )
    const cells = [...container.firstElementChild!.children].map((c) => c.textContent)
    expect(cells.slice(0, 3)).toEqual(['3.', '7', 'NOVAK JiriQ'])
    expect(cells.slice(3).join(' ')).toContain('90.50')
  })

  it('the provisional pulse stays on rank, penalty and time and does not reach the Q', () => {
    render(<ResultRow row={resultRow({ qualified: true, provisional: true })} layoutMode={layoutMode} />)
    expect(screen.getByText('1.').classList.contains('provisional-pulse')).toBe(true)
    expect(screen.getByText('Q').classList.contains('provisional-pulse')).toBe(false)
  })
})

describe('the badge in the stylesheet', () => {
  it('filled accent with a dark heavy letter', () => {
    expect(rule('.qMark')).toMatch(/background-color:\s*var\(--color-accent\)/)
    expect(rule('.qMark')).toMatch(/font-weight:\s*800/)
    expect(rule('.qMark')).toMatch(/color:\s*#00131c/)
  })

  it('a visible gap on both sides: to the name or club before it and to the time after it', () => {
    expect(rule('.qMark')).toMatch(/margin-left:\s*(?!0\b)[\d.]+px/)
    expect(rule('.qMark')).toMatch(/margin-right:\s*(?!0\b)[\d.]+px/)
  })

  it('the badge keeps its size; the name shrinks', () => {
    expect(rule('.qMark')).toMatch(/flex:\s*none/)
    expect(rule('.nameText')).toMatch(/min-width:\s*0/)
  })
})
