import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadFixture, startHarness } from '@/fixture/harness'
import { displayPolicy } from './displayPolicy'
import { emptyLifetimes } from './lifetimes'
import { selectBoardView } from './selectBoardView'

// A two-person crew is shown by its two surnames in the results rows and in the top row (maintainer's ruling of
// 2027-01-02). The populated board with two of its entries turned into crews: E1 is in the results, E25 is on course.

type Json = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

function view(crews: Record<string, { displayName: string; members: { givenName: string; familyName: string }[] }>) {
  const raw: Json = JSON.parse(readFileSync(resolve(process.cwd(), 'tests/fixtures/synthetic/slalom-populated-board.json'), 'utf8'))
  for (const entry of raw.steps[0].responses['/api/classes/K1M/entries'].entries as Json[]) {
    const crew = crews[entry.entryId]
    if (!crew) continue
    entry.displayName.value = crew.displayName
    entry.members.value = crew.members.map((m) => ({ ...m, externalId: null, birthYear: null }))
  }
  const h = startHarness(loadFixture(raw), { offsetMs: 43_000 })
  return selectBoardView(h.state, displayPolicy, h.clock, { category: null, lifetimes: emptyLifetimes })
}

const crew = (names: [string, string][]) => ({
  displayName: names.map(([f, g]) => `${f} ${g}`).join('/'),
  members: names.map(([familyName, givenName]) => ({ familyName, givenName })),
})

describe('crew names on the board', () => {
  it('shows the two surnames of a crew in the results row and in the top row', () => {
    const v = view({
      E1: crew([['INDRUCHOVÁ', 'Daniela'], ['KUDĚJ', 'Jan']]),
      E25: crew([['PAULŮ', 'Erika'], ['MERENUS', 'Jan']]),
    })
    expect(v.rows.find((r) => r.bib === '1')?.name).toBe('INDRUCHOVÁ/KUDĚJ')
    expect(v.featured?.name).toBe('PAULŮ/MERENUS')
  })

  it('leaves single boats as they are', () => {
    const v = view({})
    expect(v.rows.find((r) => r.bib === '1')?.name).toBe('NOVAK Jan')
  })
})
