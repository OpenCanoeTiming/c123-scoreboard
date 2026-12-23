import { test, expect } from '@playwright/test'
import { openFixture } from './helpers/fixture'

/**
 * Measured on-course row with a finisher whose gate penalties change from step to step (1, 4 and 8 marks, a
 * two-digit and a three-digit sum, a time of six characters). Whatever the board's size, the row is one line,
 * nothing of it leaves its box, the sum and the time are whole, and the marks are either all shown or all
 * hidden: a half list tells the crowd less than the sum alone. The stylesheet cannot say whether the marks
 * fit beside the name, the sum and the time at the size the board is really drawn in, so only a layout
 * engine tells.
 */
const FIXTURE = 'slalom-oncourse-gate-marks'

// The fixture's steps 3.. each deliver one of these, twenty minutes of fixture time apart so that the real time a
// slow runner takes to load the page never carries the playback into the next one; `marks` is the count of penalised gates
const cases = [
  { step: 3, marks: 1, sum: '2', time: '55.12' },
  { step: 4, marks: 4, sum: '56', time: '145.06' },
  { step: 5, marks: 8, sum: '16', time: '145.06' },
  { step: 6, marks: 4, sum: '104', time: '145.06' },
  { step: 7, marks: 8, sum: '112', time: '145.06' },
]

const screens = [
  { name: 'ledwall 768x384', width: 768, height: 384, query: 'type=ledwall' },
  { name: 'ledwall 960x576, 4 rows', width: 960, height: 576, query: 'type=ledwall&displayRows=4', hiddenAtFourMarks: true },
  { name: 'ledwall 960x576, 5 rows', width: 960, height: 576, query: 'type=ledwall&displayRows=5' },
  { name: 'ledwall 1920x480', width: 1920, height: 480, query: 'type=ledwall' },
  { name: 'vertical 1080x1920', width: 1080, height: 1920, query: '' },
]

type Rect = { left: number; right: number; top: number; bottom: number }

for (const screen of screens) {
  test(`${screen.name}: the on-course row stays one line inside its box and shows all gate marks or none`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'vertical', 'sets its own viewport')
    // five page loads on a slow runner
    test.setTimeout(300_000)
    await page.setViewportSize({ width: screen.width, height: screen.height })
    const heights: number[] = []
    const measured: unknown[] = []

    for (const c of cases) {
      await openFixture(page, `${screen.query}&disableScroll=true`, { fixture: FIXTURE, steps: c.step, settle: false })
      await expect(page.getByTestId('oncourse')).toBeVisible()
      const m = await page.evaluate(() => {
        const rect = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })
        const text = (el: Element) => {
          const r = document.createRange()
          r.selectNodeContents(el)
          return rect(r.getBoundingClientRect())
        }
        const shown = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
        const row = document.querySelector('[data-testid="oncourse"] > div')!
        // marker, bib, name, gates container (the marks, then the sum), time
        const [, bib, name, gates, time] = [...row.children]
        const parts = [...gates!.children]
        const pen = parts[parts.length - 1]!
        const marks = parts.slice(0, -1)
        return {
          row: rect(row.getBoundingClientRect()),
          bib: text(bib!),
          name: text(name!),
          pen: rect(pen.getBoundingClientRect()),
          penText: pen.textContent,
          time: text(time!),
          timeText: time!.textContent,
          marks: marks.map((el) => ({ shown: shown(el), ...rect(el.getBoundingClientRect()) })),
        }
      })
      measured.push({ marks: c.marks, ...m, shownMarks: m.marks.filter((k) => k.shown).length })
      const label = `${c.marks} marks, sum ${c.sum}`
      const inside = (r: Rect) => r.left >= m.row.left - 0.5 && r.right <= m.row.right + 0.5 && r.top >= m.row.top - 0.5 && r.bottom <= m.row.bottom + 0.5

      heights.push(m.row.bottom - m.row.top)
      expect.soft(m.penText, label).toBe(c.sum)
      expect.soft(m.timeText, label).toBe(c.time)
      expect.soft(inside(m.pen), `${label}: the sum is inside the row`).toBe(true)
      expect.soft(inside(m.time), `${label}: the time is inside the row`).toBe(true)
      expect.soft(inside(m.name), `${label}: the name is inside the row`).toBe(true)
      expect.soft(m.time.left, `${label}: the time starts right of the sum`).toBeGreaterThanOrEqual(m.pen.right)
      expect.soft(m.name.right, `${label}: the sum starts right of the name`).toBeLessThanOrEqual(m.pen.left + 0.5)

      const shownMarks = m.marks.filter((k) => k.shown)
      expect.soft([0, c.marks], `${label}: the marks are all shown or all hidden`).toContain(shownMarks.length)
      for (const k of shownMarks) {
        expect.soft(inside(k), `${label}: a shown mark is inside the row`).toBe(true)
        expect.soft(k.right, `${label}: a shown mark is left of the sum`).toBeLessThanOrEqual(m.pen.left + 0.5)
      }
      if (c.marks === 1) expect.soft(shownMarks.length, `${label}: one mark always fits`).toBe(1)
      if (screen.hiddenAtFourMarks && c.marks === 4) expect.soft(shownMarks.length, `${label}: hidden on this wall`).toBe(0)
    }

    testInfo.annotations.push({ type: 'measured', description: JSON.stringify(measured) })
    expect(new Set(heights.map((h) => Math.round(h))).size, `the row keeps one height: ${heights.join(', ')}`).toBe(1)
  })
}
