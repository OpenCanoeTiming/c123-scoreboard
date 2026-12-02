import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadFixture, startHarness, type Harness } from '@/fixture/harness'
import { BoardProvider } from './BoardProvider'
import { DEPARTING_TIMEOUT, displayPolicy, TICK_PERIOD_MS } from './displayPolicy'
import { emptyLifetimes } from './lifetimes'
import { selectBoardView } from './selectBoardView'
import { useBoardView } from './useBoardView'

// Tests for the eight rules the M3 exit review broke in the code without a test failing (c123-scoreboard#201;
// review of c123-scoreboard#152, claim 2). Each one is held by a synthetic fixture in which the rule decides
// something the other rules do not. CLIENT-OBLIGATIONS L41, L62, L73, L86, L121; RULINGS R-28.

const DIR = resolve(process.cwd(), 'tests/fixtures/synthetic')
const OFFSET = 41_000

function start(name: string): Harness {
  return startHarness(loadFixture(JSON.parse(readFileSync(resolve(DIR, `${name}.json`), 'utf8'))), { offsetMs: OFFSET })
}

function Probe() {
  const v = useBoardView()
  return (
    <output data-testid="probe">
      {JSON.stringify({
        category: v.title.category,
        featured: v.featured?.bib ?? null,
        racing: v.featured?.racing ?? null,
        departing: v.featured?.departing ?? null,
      })}
    </output>
  )
}

/** The harness behind a BoardProvider: `steps(n)` plays n fixture steps, each followed by a render. */
function play(name: string) {
  const h = start(name)
  const tree = () => (
    <BoardProvider store={h.state} clock={h.clock} connection="live">
      <Probe />
    </BoardProvider>
  )
  const { rerender } = render(tree())
  return {
    h,
    steps(n: number) {
      for (let i = 0; i < n; i++) {
        act(() => h.next())
        rerender(tree())
      }
    },
    shown: () => JSON.parse(screen.getByTestId('probe').textContent ?? 'null') as Record<string, unknown>,
  }
}

describe('rank as delivered (L41, L86; slalom-rank-delivered)', () => {
  it('shows the rank the Standing delivers, not the position: a tie, a gap, and no rank for a timed row without one', () => {
    const h = start('slalom-rank-delivered')
    const view = selectBoardView(h.state, displayPolicy, h.clock, { category: 'K1M', lifetimes: emptyLifetimes })
    expect(view.rows.map((r) => [r.bib, r.rank])).toEqual([
      ['1', '1.'],
      ['2', '1.'],
      ['3', '3.'],
      ['4', ''],
    ])
  })
})

describe('the Phase of the first Attempt counted on course (L73; slalom-two-phases-counted)', () => {
  it('a finisher of C1W in its grace period and the first starter of K1M on course: the title is K1M', () => {
    const { steps, shown } = play('slalom-two-phases-counted')
    steps(5) // C1W bib 12 starts, finishes and leaves the set; the C1W Standing changes
    expect(shown()).toMatchObject({ category: 'C1W', featured: '12' })
    steps(2) // K1M bib 2 goes on course and is listed: the counted set is [K1M bib 2, the C1W finisher]
    expect(shown()).toMatchObject({ category: 'K1M', featured: '12' })
  })
})

describe('the tie-break of the Standing rule (c123-scoreboard#189; slalom-asof-tie-programme-order)', () => {
  it('on an asOf tie, of two Phases of one day the one with the later programmeOrder, whichever is listed first', () => {
    const h = start('slalom-asof-tie-programme-order')
    const view = selectBoardView(h.state, displayPolicy, h.clock, { category: 'K1M', lifetimes: emptyLifetimes })
    expect(view.rows.map((r) => r.bib)).toEqual(['3'])
  })
})

describe('the board keeps the race while it counts nobody on course (R-28; slalom-starter-at-start-gap)', () => {
  it('with a starter at the start in the server set, the finished race stays; accruing comes from outcome.kind', () => {
    const { steps, shown } = play('slalom-starter-at-start-gap')
    steps(6) // K1M bib 2 starts, finishes, leaves the set; the K1M Standing, then the C1W Standing change
    expect(shown()).toMatchObject({ category: 'K1M' })

    steps(2) // C1W bib 12 at the start, listed: the server's set is not empty, the board counts nobody
    expect(shown()).toMatchObject({ category: 'K1M' })

    steps(1) // status on-course, outcome not running yet: on course, not accruing (L62)
    expect(shown()).toMatchObject({ category: 'C1W', featured: '12', racing: false })

    steps(1) // outcome running
    expect(shown()).toMatchObject({ category: 'C1W', featured: '12', racing: true })
  })
})

describe('a tick for every open lifetime (L121; slalom-mark-on-course)', () => {
  it('the departing row alone ends on a Clock tick, with no new data', () => {
    const { h, steps, shown } = play('slalom-mark-on-course')
    steps(4) // the mark ends the run: no finish stamp, only the departing row is open
    expect(shown()).toMatchObject({ featured: '3', departing: true })
    const marked = h.clock.now()

    act(() => h.clock.advance(marked + DEPARTING_TIMEOUT + TICK_PERIOD_MS - h.clock.now()))
    expect(shown()).toMatchObject({ featured: null })
  })
})
