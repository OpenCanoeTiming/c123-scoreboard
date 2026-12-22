import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

// A three-digit bib in the on-course row: the first column is sized in ch for three digits, in the font the bib
// is drawn in, and the bib starts to the right of the pulsing marker. What only a still proves: that the digits
// and the marker really do not touch on 1080x1920, 768x384 and 1920x480.

const css = readFileSync('src/components/CurrentCompetitor/CurrentCompetitor.module.css', 'utf8')

const rule = (selector: string): string => {
  const escaped = selector.replace(/[.>]/g, '\\$&')
  const m = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`))
  return m ? m[1]! : ''
}
const decl = (body: string, prop: string): string => {
  const m = body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`))
  return m ? m[1]!.trim() : ''
}

describe.each(['vertical', 'ledwall'])('%s on-course row', (layout) => {
  const row = rule(`.row.${layout}`)
  const firstTrack = decl(row, 'grid-template-columns').split(/\s+(?![^(]*\))/)[0]!

  it('the bib column is sized in ch for three digits, never a fixed pixel width', () => {
    expect(firstTrack).toMatch(/3ch/)
    expect(firstTrack).not.toMatch(/^\d+px$/)
  })

  it('ch is measured in the font the bib is drawn in: the row has the bib font family and size', () => {
    expect(decl(row, 'font-family')).toBe(decl(rule('.bib'), 'font-family'))
    expect(decl(row, 'font-size')).toBe(decl(rule(`.row.${layout} > div`), 'font-size'))
  })

  it('the marker keeps the font it has: the row font does not change its glyph', () => {
    expect(decl(rule('.runningIndicator'), 'font-family')).toBe('var(--font-family-primary)')
  })

  it('the bib starts clear of the marker, which ends 19px from the row edge, with 4px to spare', () => {
    const left = Number(decl(rule(`.row.${layout} > .bib`), 'padding').split(/\s+/)[3]?.replace('px', ''))
    expect(left).toBeGreaterThanOrEqual(23)
  })

  it('the column holds the three digits and the clearance', () => {
    const extra = Number(firstTrack.match(/\+\s*(\d+)px/)?.[1])
    const padding = decl(rule(`.row.${layout} > .bib`), 'padding').split(/\s+/).map((v) => Number(v.replace('px', '')))
    expect(extra).toBeGreaterThanOrEqual(padding[1]! + padding[3]!)
  })
})
