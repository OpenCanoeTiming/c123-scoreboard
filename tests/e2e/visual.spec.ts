import { test, expect } from '@playwright/test'
import { openFixture } from './helpers/fixture'

/**
 * Visual regression tests for scoreboard layouts.
 *
 * Uses the populated-board fixture. openFixture() drives the page clock through
 * the fixture's steps and past the transient UI states (highlight, departing),
 * so they have expired before the screenshot.
 *
 * Compares screenshots against baseline images.
 */

test.describe('Vertical Layout', () => {
  test.beforeEach(async ({ page }) => {
    // type=vertical forces vertical layout; all fixture steps are played (athlete finished)
    // disableScroll=true prevents auto-scroll for stable screenshots
    await openFixture(page, 'type=vertical&disableScroll=true', { steps: 'end', settle: true })
  })

  test('full page screenshot matches reference', async ({ page }) => {
    await expect(page).toHaveScreenshot('vertical-full-page.png', {
      fullPage: true,
    })
  })

  test('topbar renders correctly', async ({ page }) => {
    const topbar = page.getByTestId('topbar')
    await expect(topbar).toBeVisible()
    await expect(topbar).toHaveScreenshot('vertical-topbar.png')
  })

  test('title renders correctly', async ({ page }) => {
    const title = page.getByTestId('title')
    await expect(title).toBeVisible()
    await expect(title).toHaveScreenshot('vertical-title.png')
  })

  test('oncourse renders correctly', async ({ page }) => {
    // Reload at the hydration step: the athlete is on course
    await openFixture(page, 'type=vertical&disableScroll=true')

    const oncourse = page.getByTestId('oncourse')
    await expect(oncourse).toBeVisible()
    await expect(oncourse).toHaveScreenshot('vertical-oncourse.png')
  })

  test('results list renders correctly', async ({ page }) => {
    const results = page.getByTestId('results-list')
    await expect(results).toBeVisible()
    await expect(results).toHaveScreenshot('vertical-results.png')
  })

  test('footer renders correctly', async ({ page }) => {
    const footer = page.getByTestId('footer')
    await expect(footer).toBeVisible()
    await expect(footer).toHaveScreenshot('vertical-footer.png')
  })
})

test.describe('Ledwall Layout', () => {
  test.beforeEach(async ({ page }) => {
    // type=ledwall forces ledwall layout; all fixture steps are played (athlete finished)
    // disableScroll=true prevents auto-scroll for stable screenshots
    await openFixture(page, 'type=ledwall&disableScroll=true', { steps: 'end', settle: true })
  })

  test('full page screenshot matches reference', async ({ page }) => {
    await expect(page).toHaveScreenshot('ledwall-full-page.png', {
      fullPage: true,
    })
  })

  test('topbar renders correctly', async ({ page }) => {
    const topbar = page.getByTestId('topbar')
    await expect(topbar).toBeVisible()
    await expect(topbar).toHaveScreenshot('ledwall-topbar.png')
  })

  test('title renders correctly', async ({ page }) => {
    const title = page.getByTestId('title')
    await expect(title).toBeVisible()
    await expect(title).toHaveScreenshot('ledwall-title.png')
  })

  test('oncourse renders correctly', async ({ page }) => {
    // Reload at the hydration step: the athlete is on course
    await openFixture(page, 'type=ledwall&disableScroll=true')

    const oncourse = page.getByTestId('oncourse')
    await expect(oncourse).toBeVisible()
    await expect(oncourse).toHaveScreenshot('ledwall-oncourse.png')
  })

  test('results list renders correctly', async ({ page }) => {
    const results = page.getByTestId('results-list')
    await expect(results).toBeVisible()
    await expect(results).toHaveScreenshot('ledwall-results.png')
  })

  // Footer is hidden in ledwall layout - verify it's not visible
  test('footer is hidden', async ({ page }) => {
    const footer = page.getByTestId('footer')
    await expect(footer).not.toBeVisible()
  })
})
