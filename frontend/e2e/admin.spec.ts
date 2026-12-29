import { call, confirmIn, createBooking, createResource, createUser, expect, signIn, sql, test, unique } from './support.ts'

test('an administrator creates, edits, deactivates and reactivates a resource', async ({ page }) => {
  await signIn(page, await createUser('ADMIN'))
  await page.goto('/#/resources/new')
  await page.getByRole('button', { name: 'Save resource' }).click()
  await expect(page.getByText('Enter a name.')).toBeVisible()
  await expect(page.getByText('Enter a location.')).toBeVisible()

  // Markup in a name must be shown as text, never run.
  const name = `Laser ${unique()} <img src=x onerror=window.hacked=1>`
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Location').fill('Design Studio')
  await page.getByLabel('Type').selectOption('EQUIPMENT')
  await page.getByLabel('Quantity').fill('2.5')
  await expect(page.getByText('Enter a whole number from 1 to 100000.')).toBeVisible()
  await page.getByLabel('Quantity').fill('2')
  await page.getByRole('button', { name: 'Save resource' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false)

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Name').fill('Laser cutter')
  await page.getByRole('button', { name: 'Save resource' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Laser cutter')
  const id = page.url().split('/').pop()

  await page.getByRole('button', { name: 'Deactivate' }).click()
  await confirmIn(page, 'Deactivate resource')
  await expect(page.getByText('Inactive', { exact: true })).toBeVisible()
  expect(sql(`SELECT status FROM resources WHERE id = '${id}'`)).toBe('INACTIVE')
  await page.getByRole('button', { name: 'Activate' }).click()
  await confirmIn(page, 'Activate resource')
  await expect(page.getByText('Active', { exact: true })).toBeVisible()
  expect(sql(`SELECT status FROM resources WHERE id = '${id}'`)).toBe('ACTIVE')
})

test('an administrator approves, rejects and completes bookings', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const resource = await createResource(admin)
  const student = await createUser()
  const first = await createBooking(student, resource.id, 5, 10, 12)
  const second = await createBooking(student, resource.id, 5, 11, 13)
  const status = (id: string) => sql(`SELECT status FROM bookings WHERE id = '${id}'`)
  await signIn(page, admin)

  await page.goto(`/#/requests/${first.id}`)
  await page.getByRole('button', { name: 'Approve' }).click()
  await confirmIn(page, 'Approve booking')
  await expect(page.getByText(`${first.reference} approved.`)).toBeVisible()
  expect(status(first.id)).toBe('APPROVED')

  await page.goto(`/#/requests/${second.id}`)
  await page.getByRole('button', { name: 'Approve' }).click()
  await confirmIn(page, 'Approve booking')
  await expect(page.getByText('The resource is already booked for this time')).toBeVisible()
  expect(status(second.id)).toBe('PENDING')

  await page.getByRole('button', { name: 'Reject' }).click()
  await confirmIn(page, 'Reject booking')
  await expect(page.getByText('Enter a reason.')).toBeVisible()
  await page.getByLabel('Reason for rejection').fill('Needed for examinations')
  await confirmIn(page, 'Reject booking')
  await expect(page.getByText('Needed for examinations')).toBeVisible()
  expect(status(second.id)).toBe('REJECTED')

  // The API only books the future, so the finished booking is made by moving one into the past.
  sql(`UPDATE bookings SET start_time = now() - interval '2 hours', end_time = now() - interval '1 hour' WHERE id = '${first.id}'`)
  await page.goto(`/#/requests/${first.id}`)
  await page.getByRole('button', { name: 'Mark completed' }).click()
  await confirmIn(page, 'Mark completed')
  await expect(page.getByText('Completed', { exact: true })).toBeVisible()
  expect(status(first.id)).toBe('COMPLETED')

  await page.goto('/#/requests?status=COMPLETED')
  await expect(page.getByText(first.reference, { exact: true })).toBeVisible()
  await expect(page.getByText(second.reference, { exact: true })).toHaveCount(0)
})

test('a booking changed elsewhere is refused and the screen catches up', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const student = await createUser()
  const booking = await createBooking(student, (await createResource(admin)).id, 6, 9, 10)
  await signIn(page, admin)
  await page.goto(`/#/requests/${booking.id}`)
  await page.getByRole('button', { name: 'Approve' }).click()

  await call('PATCH', `/api/bookings/${booking.id}/cancel`, student.token)
  await confirmIn(page, 'Approve booking')

  await expect(page.getByText('Only a PENDING booking can be approved')).toBeVisible()
  await expect(page.getByText('Cancelled', { exact: true })).toBeVisible()
})
