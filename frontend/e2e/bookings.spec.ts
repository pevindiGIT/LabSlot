import { approve, createBooking, createResource, createUser, expect, confirmIn, fillBooking, signIn, sql, test } from './support.ts'

test('a booking is validated, created, listed and cancelled', async ({ page }) => {
  const resource = await createResource(await createUser('ADMIN'))
  await signIn(page, await createUser())
  await page.goto(`/#/resources/${resource.id}`)
  const request = page.getByRole('button', { name: 'Request booking' })

  await request.click()
  for (const message of ['Choose a start time.', 'Choose an end time.', 'Enter the purpose.']) {
    await expect(page.getByText(message)).toBeVisible()
  }
  await fillBooking(page, -1, '10:00', '09:00', 'abc')
  for (const message of ['Choose today or a later date.', 'The end time must be after the start time.', 'Use at least 5 characters.']) {
    await expect(page.getByText(message)).toBeVisible()
  }

  await fillBooking(page, 2, '10:00', '12:00', 'Titration practice')
  await request.click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Booking BK-\d{6,}$/)
  await expect(page.getByText('Pending')).toBeVisible()

  await page.getByRole('button', { name: 'Cancel booking' }).click()
  await confirmIn(page, 'Go back')
  await expect(page.getByText('Pending')).toBeVisible()
  await page.getByRole('button', { name: 'Cancel booking' }).click()
  await confirmIn(page, 'Yes, cancel it')
  await expect(page.getByText('Cancelled', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Cancel booking' })).toHaveCount(0)

  await page.goto('/#/bookings')
  const filters = page.getByRole('group', { name: 'Booking status' })
  await filters.getByRole('button', { name: 'Cancelled' }).click()
  await expect(page.getByText('Titration practice')).toBeVisible()
  await filters.getByRole('button', { name: 'Approved' }).click()
  await expect(page.getByText('No bookings have this status.')).toBeVisible()
})

test('conflicts are warned about and refused, without showing whose booking it is', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const resource = await createResource(admin)
  const owner = await createUser()
  const taken = await createBooking(owner, resource.id, 3, 10, 12, 'Private research')
  await approve(admin, taken.id)
  await signIn(page, await createUser('LECTURER'))
  await page.goto(`/#/resources/${resource.id}`)

  await fillBooking(page, 3, '11:00', '13:00', 'Overlapping practical')
  await expect(page.getByText('Booked: 10:00 to 12:00.')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('The resource is already booked for this time.')
  await expect(page.getByText('Private research')).toHaveCount(0)
  await expect(page.getByText(owner.fullName)).toHaveCount(0)
  const refused = page.waitForResponse((response) => response.url().endsWith('/api/bookings') && response.status() === 409)
  await page.getByRole('button', { name: 'Request booking' }).click()
  await refused

  // Touching intervals do not overlap.
  await fillBooking(page, 3, '12:00', '13:00', 'Adjacent practical')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Request booking' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Booking BK-/)

  await page.goto(`/#/bookings/${taken.id}`)
  await expect(page.getByText('Booking not found')).toBeVisible()
})

test('a slot taken after the page loaded is refused by the server', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const resource = await createResource(admin)
  await signIn(page, await createUser())
  await page.goto(`/#/resources/${resource.id}`)
  await fillBooking(page, 4, '10:00', '11:00', 'Too late for this one')

  const other = await createBooking(await createUser(), resource.id, 4, 10, 11)
  await approve(admin, other.id)
  await page.getByRole('button', { name: 'Request booking' }).click()

  await expect(page.getByRole('alert')).toHaveText('The resource is already booked for this time')
  await expect(page.getByText('Booked: 10:00 to 11:00.')).toBeVisible()
  expect(sql(`SELECT count(*) FROM bookings WHERE resource_id = '${resource.id}'`)).toBe('1')
})
