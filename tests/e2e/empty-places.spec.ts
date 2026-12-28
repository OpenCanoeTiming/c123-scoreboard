import { test, expect } from '@playwright/test'
import { openFixture } from './helpers/fixture'

// An organiser with no logo for a place must be able to leave it empty: the board then draws nothing there
// and the title and the rows use the room.
test.describe('places the operator emptied', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'csb-assets',
        JSON.stringify({ logoUrl: 'none', partnerLogoUrl: 'none', footerImageUrl: 'none' })
      )
    })
  })

  test('vertical: no images, the title starts at the left edge, no footer strip', async ({
    page,
  }) => {
    await openFixture(page, 'type=vertical&disableScroll=true', { steps: 'end', settle: true })
    await expect(page.getByTestId('topbar').locator('img')).toHaveCount(0)
    await expect(page.getByTestId('footer')).toHaveCount(0)
    const left = await page.getByTestId('title').evaluate((el) => el.getBoundingClientRect().left)
    expect(left).toBeLessThanOrEqual(10.5)
    // the main area reaches the bottom of the page: the freed footer height went to the rows
    const bottom = await page.locator('main').evaluate((el) => el.getBoundingClientRect().bottom)
    expect(bottom).toBeGreaterThanOrEqual((page.viewportSize()?.height ?? 0) - 0.5)
  })

  test('ledwall: the title spans from edge to edge of the empty top bar', async ({ page }) => {
    await openFixture(page, 'type=ledwall&disableScroll=true', { steps: 'end', settle: true })
    await expect(page.getByTestId('topbar').locator('img')).toHaveCount(0)
    const box = await page.getByTestId('title').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { left: r.left, right: window.innerWidth - r.right }
    })
    expect(box.left).toBeLessThanOrEqual(10.5)
    expect(box.right).toBeLessThanOrEqual(10.5)
  })

  test('not set: the default graphics are drawn', async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('csb-assets'))
    await openFixture(page, 'type=vertical&disableScroll=true', { steps: 'end', settle: true })
    await expect(page.getByTestId('topbar').locator('img')).toHaveCount(2)
    await expect(page.getByTestId('footer').locator('img')).toHaveCount(1)
  })
})

// A wide partner image is cut to the box of its layout, and the box sits at the right edge of the bar: a
// percentage in the width limit once made the box take the width of the uncut image and the logo drifted left.
test.describe('a wide partner logo', () => {
  const wide =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><rect width="240" height="80" fill="#c00"/></svg>'
    )

  for (const [type, size] of [
    ['vertical', { width: 1080, height: 1920 }],
    ['ledwall', { width: 960, height: 576 }],
  ] as const) {
    test(`${type}: the partner logo ends at the right edge`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.addInitScript((src) => {
        localStorage.setItem('csb-assets', JSON.stringify({ partnerLogoUrl: src }))
      }, wide)
      await openFixture(page, `type=${type}&disableScroll=true`, { steps: 'end', settle: true })
      const img = page.getByTestId('topbar').locator('img[class*="partnerLogo"]')
      await expect(img).toHaveCount(1)
      const right = await img.evaluate((el) => window.innerWidth - el.getBoundingClientRect().right)
      expect(right).toBeLessThanOrEqual(16.5)
    })
  }
})
