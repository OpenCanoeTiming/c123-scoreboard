import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadFixture, startHarness } from '@/fixture/harness'
import type { Observed } from '@opencanoetiming/c123-contract'
import { displayPolicy } from './displayPolicy'
import { selectBoardView } from './selectBoardView'

// The Q mark in the view-model: `qualified` of the row's Attempt in the shown Phase, known and true only
// (CONTRACTS 2.6). False, not-yet and unavailable show nothing; nothing is derived from the rank.

const file = readFileSync(resolve(process.cwd(), 'tests/fixtures/synthetic/slalom-k1m-result-rows.json'), 'utf8')
const known = (value: boolean): Observed<boolean> => ({ state: 'known', value, observedAt: '2026-09-15T10:00:00.000Z', source: 'xml', confidence: 'authoritative', provisional: false })

function rowsWith(qualified: Observed<boolean> | null) {
  const h = startHarness(loadFixture(JSON.parse(file)), { offsetMs: 41_000 })
  const before = selectBoardView(h.state, displayPolicy, h.clock, {})
  const attempts = { ...h.state.attempts }
  if (qualified) for (const [id, a] of Object.entries(attempts)) if (a.bib === before.rows[0]!.bib) attempts[id] = { ...a, qualified }
  return selectBoardView({ ...h.state, attempts }, displayPolicy, h.clock, {}).rows
}

describe('the qualified flag of a results row', () => {
  it('known and true marks the row, and only that row', () => {
    const rows = rowsWith(known(true))
    expect(rows.map((r) => r.qualified)).toEqual(rows.map((_, i) => i === 0))
  })

  it('known false marks nothing', () => {
    expect(rowsWith(known(false)).some((r) => r.qualified)).toBe(false)
  })

  it('not-yet marks nothing', () => {
    expect(rowsWith({ state: 'not-yet' } as Observed<boolean>).some((r) => r.qualified)).toBe(false)
  })

  it('without any mark in the data no row is marked', () => {
    expect(rowsWith(null).some((r) => r.qualified)).toBe(false)
  })
})
