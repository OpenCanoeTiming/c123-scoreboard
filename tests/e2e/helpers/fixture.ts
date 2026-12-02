import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, Page } from '@playwright/test'

/**
 * Open the scoreboard on a synthetic fixture and bring it to a deterministic state.
 *
 * The fixture source (`?source=fixture&fixture=<id>`) plays the hydration step at once and each later
 * step after its gap to the previous one, on the page's Clock. A state "at a given moment" is therefore
 * a step count on the fake page clock, never a wall-clock wait:
 *
 * 1. install the page clock just after the hydration step's `observedAt`
 * 2. wait for the hydration rows (`hydrationRows`, default 2; 0 for a hydration with an empty results list)
 * 3. run the clock through the gaps of the first `steps` delta steps
 * 4. with `settle`, run it past every transient state (highlight, departing competitor, finished
 *    grace period, see docs/timing.md)
 *
 * Use for screenshot and layout tests; the clock is the page's own, so tests that only need the hydrated
 * board may pass `steps: 0`.
 */
export const BOARD = 'slalom-populated-board'

const pagesWithClock = new WeakSet<Page>()

type FixtureFile = { steps: { observedAt: string }[] }

function readFixture(id: string): FixtureFile {
  return JSON.parse(readFileSync(fileURLToPath(new URL(`../../fixtures/synthetic/${id}.json`, import.meta.url)), 'utf8')) as FixtureFile
}

/** Milliseconds of fixture time covered by the first `steps` delta steps (all of them for 'end'). */
export function fixtureTimeTo(id: string, steps: number | 'end'): number {
  const at = readFixture(id).steps.map((s) => Date.parse(s.observedAt))
  const last = steps === 'end' ? at.length - 1 : Math.min(steps, at.length - 1)
  return at[last] - at[0]
}

export async function openFixture(
  page: Page,
  query: string,
  options: { fixture?: string; steps?: number | 'end'; settle?: boolean; hydrationRows?: number } = {}
): Promise<void> {
  const { fixture = BOARD, steps = 0, settle = false, hydrationRows = 2 } = options
  const hydratedAt = Date.parse(readFixture(fixture).steps[0].observedAt)

  // A page's clock can be installed only once (tests may reload via this helper)
  if (!pagesWithClock.has(page)) {
    await page.clock.install({ time: new Date(hydratedAt + 1000) })
    pagesWithClock.add(page)
  }
  await page.goto(`/?source=fixture&fixture=${fixture}&${query}`)
  await page.evaluate(() => document.fonts.ready)

  await expect
    .poll(
      () => page.evaluate(() => document.querySelectorAll('[data-testid="results-list"] [data-bib]').length),
      { timeout: 30000 }
    )
    .toBeGreaterThanOrEqual(hydrationRows)

  const to = fixtureTimeTo(fixture, steps)
  if (to > 0) {
    await page.clock.runFor(to)
  }
  if (settle) {
    // Let React commit the final step before expiring transient timers
    await page.waitForTimeout(500)
    await page.clock.runFor(20000)
  }
  await page.waitForTimeout(500)
}
