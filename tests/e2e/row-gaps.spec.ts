import { test, expect, type Page } from '@playwright/test'
import { openFixture } from './helpers/fixture'

/**
 * Measured layout of the on-course row and the results rows, with club shown:
 * a three-digit bib clears the running marker and the name, and the time of a row (up to 353.91 s here, six
 * characters) starts at least 16px right of what precedes it (the Q mark, the club, or the name).
 * The stylesheet cannot be trusted for this: `ch` in a grid track is taken from the row's own font, not from
 * the font the digits are drawn in, so only a layout engine tells.
 */
const FIXTURE = 'slalom-three-digit-bib'

const screens = [
  { name: 'vertical 1080x1920', width: 1080, height: 1920, query: 'showClub=true&disableScroll=true' },
  { name: 'ledwall 768x384', width: 768, height: 384, query: 'type=ledwall&showClub=true&disableScroll=true' },
  { name: 'ledwall 1920x480', width: 1920, height: 480, query: 'type=ledwall&showClub=true&disableScroll=true' },
]

type Box = { left: number; right: number }
const clubs = [true, false]

async function measure(page: Page) {
  return page.evaluate(() => {
    const textBox = (el: Element): { left: number; right: number } => {
      const r = document.createRange()
      r.selectNodeContents(el)
      const b = r.getBoundingClientRect()
      return { left: b.left, right: b.right }
    }
    const box = (el: Element) => {
      const b = el.getBoundingClientRect()
      return { left: b.left, right: b.right }
    }
    const row = document.querySelector('[data-testid="oncourse"] > div')!
    const marker = row.children[0]!
    const onCourse = {
      marker: box(marker),
      bib: textBox(row.children[1]!),
      name: textBox(row.children[2]!),
    }
    const rows = [...document.querySelectorAll('[data-testid="results-list"] [data-bib]')].map((r) => {
      const cells = [...r.children]
      const nameCell = cells[2]!
      const parts = [...nameCell.children]
      const text = nameCell.firstElementChild ? textBox(nameCell.firstElementChild) : textBox(nameCell)
      // what precedes the time: the Q mark, else the club text, else the name text
      const q = parts.find((p) => p.textContent === 'Q')
      const club = parts.slice(1).find((p) => p.textContent !== 'Q') ?? null
      const before = q ? box(q) : club ? textBox(club) : text
      const timeCell = cells.find((c, i) => i >= 3 && /\d/.test(c.textContent ?? '') && !/^\+/.test(c.textContent ?? ''))
      const timeEl = timeCell ? (timeCell.querySelector('span') ?? timeCell) : null
      return {
        bib: r.getAttribute('data-bib'),
        before,
        hasClub: club !== null,
        time: timeEl ? { ...textBox(timeEl), text: timeEl.textContent } : null,
      }
    })
    return { onCourse, rows }
  })
}

for (const screen of screens) for (const club of clubs) {
  test(`${screen.name}${club ? ', club shown' : ', name only'}: a three-digit bib clears the marker and the name; the time is 16px clear of what precedes it`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'vertical', 'sets its own viewport')
    await page.setViewportSize({ width: screen.width, height: screen.height })
    await openFixture(page, club ? screen.query : screen.query.replace('showClub=true&', ''), { fixture: FIXTURE, steps: 0, settle: false })
    await expect(page.getByTestId('oncourse')).toBeVisible()
    const m = await measure(page)
    testInfo.annotations.push({ type: 'measured', description: JSON.stringify(m) })

    const { marker, bib, name } = m.onCourse
    expect.soft(bib.left, 'bib starts at least 4px right of the marker').toBeGreaterThanOrEqual(marker.right + 4)
    expect.soft(bib.right, 'bib ends left of the name').toBeLessThanOrEqual(name.left)

    const timed = m.rows.filter((r) => r.time && /^\d{2,3}\.\d\d$/.test(r.time.text ?? ''))
    expect(timed.length).toBeGreaterThanOrEqual(2)
    expect(timed.some((r) => r.hasClub)).toBe(club)
    for (const r of timed) {
      const gap = r.time!.left - (r.before as Box).right
      expect.soft(gap, `bib ${r.bib} time ${r.time!.text}`).toBeGreaterThanOrEqual(16)
    }
  })
}
