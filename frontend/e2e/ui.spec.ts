import { createBooking, createResource, createUser, expect, signIn, signOut, test } from './support.ts'

test('lists show loading, empty and error states, and retry', async ({ page }) => {
  await signIn(page, await createUser())
  await page.route('**/api/bookings/my*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await page.goto('/#/bookings')
  await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toBeVisible()
  await expect(page.getByText('Your booking requests will appear here.')).toBeVisible()

  await page.unroute('**/api/bookings/my*')
  await page.route('**/api/bookings/my*', (route) => route.abort())
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Cannot reach the server.')

  await page.unroute('**/api/bookings/my*')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Your booking requests will appear here.')).toBeVisible()

  await page.route('**/api/bookings/my*', (route) => route.fulfill({ status: 500, body: 'stack trace here' }))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('The server had a problem.')
  await expect(page.getByText('stack trace here')).toHaveCount(0)
})

test('the theme follows the system until chosen, then is remembered', async ({ page }) => {
  const html = page.locator('html')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#/login')
  await expect(html).toHaveClass('dark')

  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(html).not.toHaveClass('dark')
  await page.reload()
  await expect(html).not.toHaveClass('dark')
})

for (const role of ['STUDENT', 'ADMIN'] as const) {
  test(`no page overflows sideways for ${role}, in either theme`, async ({ page }) => {
    test.slow()
    const admin = await createUser('ADMIN')
    const resource = await createResource(admin, { name: `Instrument-${'x'.repeat(60)}`, location: 'y'.repeat(80) })
    const user = role === 'ADMIN' ? admin : await createUser()
    const booking = await createBooking(await createUser(), resource.id, 7, 10, 11, 'z'.repeat(200))
    const routes =
      role === 'ADMIN'
        ? ['', 'requests', `requests/${booking.id}`, 'resources', `resources/${resource.id}`, `resources/${resource.id}/edit`, 'profile']
        : ['', 'resources', `resources/${resource.id}`, 'bookings', 'profile']
    await signIn(page, user)

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      for (const width of [375, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        for (const route of routes) {
          await page.goto(`/#/${route}`)
          // The theme is applied on load, so reload after changing the system setting.
          await page.reload()
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
          await expect(page.getByText('Loading', { exact: true })).toHaveCount(0)
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
          expect(overflow, `${route} at ${width}px, ${colorScheme}`).toBeLessThanOrEqual(0)
        }
      }
    }
  })
}

test('on a phone the menu opens, navigates and closes', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await signIn(page, await createUser())
  const menu = page.getByRole('dialog', { name: 'Menu' })

  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await menu.getByRole('link', { name: 'Resources' }).click()

  await expect(menu).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resources')
  await signOut(page)
})
