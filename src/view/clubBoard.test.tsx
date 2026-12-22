import { afterEach, describe, expect, it } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadFixture, startHarness, type Harness } from '@/fixture/harness'
import { ScoreboardContent } from '@/App'
import { BoardProvider } from './BoardProvider'
import { displayPolicy } from './displayPolicy'
import { selectBoardView } from './selectBoardView'

// Club and nation on the board, from the two switches (`showClub`, `showNation`; both off by default) through the
// view-model to the DOM. The populated-board fixture has an athlete on course (bib 25, Club A, CZE) and 25 rows,
// each with a club and a nation.

const DIR = resolve(process.cwd(), 'tests/fixtures/synthetic')

function start(): Harness {
  const file = readFileSync(resolve(DIR, 'slalom-populated-board.json'), 'utf8')
  return startHarness(loadFixture(JSON.parse(file)), { offsetMs: 41_000 })
}

const rowsOf = (h: Harness, options: { showClub?: boolean; showNation?: boolean }) =>
  selectBoardView(h.state, displayPolicy, h.clock, options).rows

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})

describe('the club cell in the view-model', () => {
  it('off and off is today\'s board: no row carries a club cell', () => {
    expect(new Set(rowsOf(start(), {}).map((r) => r.club))).toEqual(new Set(['']))
  })

  it('club only, nation only, both', () => {
    const h = start()
    expect(rowsOf(h, { showClub: true })[0]!.club).toBe('Club A')
    expect(rowsOf(h, { showNation: true })[0]!.club).toBe('CZE')
    expect(rowsOf(h, { showClub: true, showNation: true })[0]!.club).toBe('Club A · CZE')
  })

  it('the on-course row has no club or nation, whatever the switches say', () => {
    const h = start()
    const featured = selectBoardView(h.state, displayPolicy, h.clock, { showClub: true, showNation: true }).featured
    expect(featured).not.toBeNull()
    expect(featured).not.toHaveProperty('club')
    expect(featured).not.toHaveProperty('nation')
  })
})

describe.each(['vertical', 'ledwall'] as const)('%s board on the DOM', (layout) => {
  function renderBoard(showClub: boolean, showNation: boolean) {
    const h = start()
    window.history.replaceState(null, '', `/?type=${layout}&disableScroll=true`)
    return render(
      <BoardProvider store={h.state} clock={h.clock} connection="live" showClub={showClub} showNation={showNation}>
        <ScoreboardContent />
      </BoardProvider>
    )
  }

  it('both on: every results row shows club and nation in its name cell; the on-course row shows neither', () => {
    renderBoard(true, true)
    const list = screen.getByTestId('results-list')
    const first = list.querySelector('[data-bib="1"]')!
    expect(first.textContent).toContain('Club A · CZE')
    const onCourse = screen.getByTestId('oncourse')
    expect(onCourse.textContent).toContain('BLAHA Lukas')
    expect(onCourse.textContent).not.toContain('Club')
    expect(onCourse.textContent).not.toContain('CZE')
  })

  it('off and off: the board shows no club text anywhere', () => {
    renderBoard(false, false)
    expect(document.body.textContent).not.toContain('Club A')
    expect(document.body.textContent).not.toContain('CZE')
  })
})
