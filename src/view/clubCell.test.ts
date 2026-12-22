import { afterEach, describe, expect, it, vi } from 'vitest'
import { clubCell } from './clubCell'

// The club cell of a results row (c123-scoreboard club and nation): what the two switches put in the one cell,
// and the width rule: sized for 10 characters, a longer club cut to 9 characters and an ellipsis.

const on = { showClub: true, showNation: true }
const off = { showClub: false, showNation: false }

describe('club cell text', () => {
  it('both switches off: nothing', () => {
    expect(clubCell('Dukla Praha', 'CZE', off)).toBe('')
  })

  it('club only: the club, never the nation', () => {
    expect(clubCell('Dukla', 'CZE', { showClub: true, showNation: false })).toBe('Dukla')
  })

  it('nation only: the nation, never the club', () => {
    expect(clubCell('Dukla', 'CZE', { showClub: false, showNation: true })).toBe('CZE')
  })

  it('both: club and nation in the one cell, separated by a middle dot', () => {
    expect(clubCell('Dukla', 'CZE', on)).toBe('Dukla · CZE')
  })

  it('without a nation in the data the cell shows the club alone, with either nation switch', () => {
    expect(clubCell('Dukla', '', on)).toBe('Dukla')
  })

  it('without a club in the data the cell shows the nation alone', () => {
    expect(clubCell('', 'CZE', on)).toBe('CZE')
  })

  it('nothing in the data: an empty cell, no separator', () => {
    expect(clubCell('', '', on)).toBe('')
    expect(clubCell('', '', { showClub: true, showNation: false })).toBe('')
    expect(clubCell('', '', { showClub: false, showNation: true })).toBe('')
  })
})

describe('club width rule', () => {
  it('a club of 10 characters is shown whole', () => {
    expect(clubCell('Kanoe Pard', '', on)).toBe('Kanoe Pard')
  })

  it('a longer club is cut to 9 characters and an ellipsis', () => {
    expect(clubCell('Kanoe Pardubice z.s.', '', { showClub: true, showNation: false })).toBe('Kanoe Par…')
  })

  it('the cut applies to the club only, the nation after it stays whole', () => {
    expect(clubCell('Kanoe Pardubice z.s.', 'CZE', on)).toBe('Kanoe Par… · CZE')
  })

  it('counts what a reader sees as a character: a club written with combining marks is not cut early', () => {
    // "Česky Klub" with the caron as a combining mark is 10 characters seen, 11 UTF-16 units
    const club = 'C\u030Cesky Klub'
    expect(club.length).toBe(11)
    expect(clubCell(club, '', { showClub: true, showNation: false })).toBe(club)
  })

  it('a longer club with combining marks is cut after 9 characters seen, never inside one', () => {
    expect(clubCell('C\u030Cesky Kluby', '', { showClub: true, showNation: false })).toBe('C\u030Cesky Klu\u2026')
  })
})

describe('a browser without Intl.Segmenter', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('the module still loads and the club is cut by code points', async () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })
    vi.resetModules()
    const { clubCell: fallback } = await import('./clubCell')
    expect(fallback('Kanoe Pardubice z.s.', '', { showClub: true, showNation: false })).toBe('Kanoe Par\u2026')
  })
})
