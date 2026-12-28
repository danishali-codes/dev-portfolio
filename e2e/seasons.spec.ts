import { expect, test } from '@playwright/test'
import { boot } from './helpers'

test.describe('seasonal effects', () => {
  for (const season of ['christmas', 'winter', 'new-year', 'ramadan', 'eid-al-fitr', 'eid-al-adha', 'april-fools', 'summer', 'halloween']) {
    test(`${season} loads without errors`, async ({ page }) => {
      const { noErrors } = await boot(page, `/?season=${season}`)
      await page.mouse.move(640, 400)
      await page.waitForTimeout(600)
      noErrors()
    })
  }

  test('snow can be rolled into a snowball and stacked into a snowman', async ({ page }) => {
    const { noErrors } = await boot(page, '/?season=winter')
    const bar = (await page.locator('.taskbar').boundingBox())!
    const win = (await page.locator('.win').first().boundingBox())!
    const roll = async (from: number, to: number, dropY: number, y = bar.y) => {
      await page.mouse.move(from, y - 3)
      await page.mouse.down()
      for (let x = from; x < to; x += 8) await page.mouse.move(x, y + 2)
      await page.mouse.move(1100, dropY, { steps: 10 })
      // Hold still before letting go, or the ball is thrown instead of dropped.
      await page.waitForTimeout(150)
      await page.mouse.up()
      await page.waitForTimeout(700)
    }
    await roll(30, 1200, bar.y - 100)
    // The taskbar is scraped bare now, so the second, smaller ball comes off the window.
    await roll(win.x + 80, win.x + win.width - 20, bar.y - 260, win.y)
    await expect(page.locator('.season-note')).toContainText('snowman', { ignoreCase: true })
    noErrors()
  })

  test('the desktop menu turns effects off and on', async ({ page }) => {
    await boot(page, '/?season=christmas')
    await expect(page.locator('.season-lights')).toBeVisible()
    await page.locator('.workspace').click({ button: 'right', position: { x: 700, y: 700 } })
    await page.getByRole('menuitem', { name: 'Turn seasonal effects off' }).click()
    await expect(page.locator('.season-lights, .season-canvas')).toHaveCount(0)
  })
})
