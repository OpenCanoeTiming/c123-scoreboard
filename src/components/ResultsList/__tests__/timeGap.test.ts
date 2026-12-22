import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

// The gap before the time of a results row. A jsdom test cannot measure layout, so these hold the rules that
// carry the gap: the time column is sized for the widest time (three digits before the point, the badge, the
// gap) in the font the time is drawn in, and the gap that remains is at least 16px whatever precedes the time.
// What only a still proves: that the club really ends 16px or more before the first digit.

const css = readFileSync('src/components/ResultsList/ResultsList.module.css', 'utf8')
const vars = readFileSync('src/styles/variables.css', 'utf8')

const rule = (selector: string): string => {
  const escaped = selector.replace(/[.>]/g, '\\$&')
  const m = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))
  return m ? m[1]! : ''
}
const decl = (body: string, prop: string): string => {
  const m = body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`))
  return m ? m[1]!.trim() : ''
}
const px = (value: string): number => {
  const v = value.match(/^var\((--[\w-]+)\)$/)
  if (v) return px(decl(vars, v[1]!))
  if (value === '0') return 0
  const m = value.match(/^(\d+(?:\.\d+)?)px$/)
  return m ? Number(m[1]) : NaN
}

describe('single-run vertical row: the time column fits the widest time', () => {
  const row = rule('.row.singleRunVertical')
  const tracks = decl(row, 'grid-template-columns').split(/\s+(?![^(]*\))/)

  it('the time track is sized in ch for six characters (three digits, point, two decimals), not a fixed pixel width', () => {
    const time = tracks[3]!
    expect(time).toMatch(/6ch/)
    expect(time).not.toMatch(/^\d+px$/)
  })

  it('ch is measured in the font the time is drawn in: the row has the time font family and size', () => {
    expect(decl(row, 'font-family')).toBe(decl(rule('.runTime'), 'font-family'))
    expect(decl(row, 'font-size')).toBe('var(--result-time-size)')
    expect(decl(rule('.runTime'), 'font-size')).toBe('var(--result-time-size)')
  })

  it('the column is wider than the time, the badge and the gaps between them', () => {
    const extra = Number(tracks[3]!.match(/\+\s*(\d+)px/)?.[1])
    // 6px between time and badge, 34px badge minimum, the cell's own side paddings
    const cell = rule('.row.singleRunVertical .runCell')
    const paddings = decl(cell, 'padding').split(/\s+/).map(px)
    const needed = 6 + 34 + paddings[1]! + paddings[3]!
    expect(extra).toBeGreaterThanOrEqual(needed)
  })
})

describe('the gap before the time is at least 16px on every row', () => {
  it('vertical: the grid gap plus the left padding of the time cell, which holds when the name has no club', () => {
    const gap = px(decl(rule('.row.singleRunVertical'), 'gap'))
    const padding = decl(rule('.row.singleRunVertical .runCell'), 'padding').split(/\s+/).map(px)
    expect(gap + padding[3]!).toBeGreaterThanOrEqual(16)
  })

  it.each(['.row.ledwall', '.row.ledwallNoPenalty'])('ledwall %s: the grid gap', (selector) => {
    expect(px(decl(rule(selector), 'gap'))).toBeGreaterThanOrEqual(16)
  })

  it('the club and the Q mark keep their own 16px after them', () => {
    expect(px(decl(rule('.club'), 'padding-right'))).toBeGreaterThanOrEqual(16)
    expect(px(decl(rule('.qMark'), 'margin-right'))).toBeGreaterThanOrEqual(16)
  })
})
