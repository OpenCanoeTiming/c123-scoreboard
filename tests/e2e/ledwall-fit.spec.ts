import { test, expect } from '@playwright/test'
import { openFixture } from './helpers/fixture'

/**
 * Scaled ledwall (?type=ledwall&displayRows=N): the whole board must fit the
 * viewport. The last of the N result rows ends inside the viewport and the
 * page does not scroll (issue #131).
 */
const viewports = [
  { name: 'ledwall viewport', width: 768, height: 384 },
  { name: 'LED panel', width: 576, height: 960 },
]

for (const vp of viewports) {
  for (const rows of [3, 5, 8, 12, 20]) {
    test(`displayRows=${rows} fits ${vp.name} ${vp.width}x${vp.height}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await openFixture(page, `type=ledwall&displayRows=${rows}&disableScroll=true`, { steps: 'end', settle: true })

      const m = await page.evaluate((n) => {
        const bibs = document.querySelectorAll('[data-testid="results-list"] [data-bib]')
        const last = bibs[Math.min(n, bibs.length) - 1]
        const r = last.getBoundingClientRect()
        const root = document.documentElement
        return {
          rowCount: bibs.length,
          lastBottom: r.bottom,
          listBottom: document.querySelector('[data-testid="results-list"]')!.getBoundingClientRect().bottom,
          innerHeight: window.innerHeight,
          innerWidth: window.innerWidth,
          lastRight: r.right,
          scrollH: root.scrollHeight,
          clientH: root.clientHeight,
          scrollW: root.scrollWidth,
          clientW: root.clientWidth,
        }
      }, rows)

      expect(m.rowCount).toBeGreaterThanOrEqual(rows)
      expect(m.lastBottom).toBeLessThanOrEqual(m.innerHeight + 0.5)
      expect(m.listBottom).toBeLessThanOrEqual(m.innerHeight + 0.5)
      expect(m.lastRight).toBeLessThanOrEqual(m.innerWidth + 0.5)
      expect(m.scrollH).toBeLessThanOrEqual(m.clientH)
      expect(m.scrollW).toBeLessThanOrEqual(m.clientW)
    })
  }
}

/**
 * The scale does not change between "no result yet" and the first result (issue #197): with
 * displayRows=N the empty results list takes the same N-row height as a filled one.
 */
test('displayRows=4 scale is the same with an empty and with a filled results list', async ({ page }) => {
  await page.setViewportSize({ width: 576, height: 960 })
  const fixture = 'slalom-first-run-no-result'
  const query = 'type=ledwall&displayRows=4&disableScroll=true'
  const measure = async () => {
    await expect(page.getByTestId('results-list')).toBeVisible()
    await expect(page.getByTestId('oncourse')).toBeVisible()
    await page.waitForTimeout(500) // the fit scale is debounced
    return page.evaluate(() => {
      const list = document.querySelector('[data-testid="results-list"]') as HTMLElement
      return {
        rows: list.querySelectorAll('[data-bib]').length,
        onCourse: document.querySelector('[data-testid="oncourse"]') !== null,
        scale: new DOMMatrix(getComputedStyle(document.querySelector('[data-layout-mode]')!).transform).a,
      }
    })
  }

  // The athlete is on course, the Standing has no result row
  await openFixture(page, query, { fixture, steps: 2, settle: false, hydrationRows: 0 })
  const empty = await measure()
  // The athlete has finished: one result row
  await openFixture(page, query, { fixture, steps: 'end', settle: false, hydrationRows: 0 })
  const filled = await measure()

  expect(empty.rows).toBe(0)
  expect(filled.rows).toBe(1)
  expect(empty.onCourse).toBe(true)
  expect(empty.scale).toBeCloseTo(filled.scale, 2)
})
