import { call, createUser, expect, PASSWORD, signIn, signOut, test, unique } from './support.ts'

test('registration validates, signs in, survives reload and signs out', async ({ page }) => {
  const email = `new-${unique()}@e2e.test`
  await page.goto('/#/register')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Enter your full name.')).toBeVisible()
  await expect(page.getByLabel('Full name')).toBeFocused()

  await page.getByLabel('Full name').fill('New Person')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('lettersonly')
  await expect(page.getByText('Include at least one letter and one number.')).toBeVisible()
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByLabel('Lecturer').check()
  await page.getByRole('button', { name: 'Create account' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, New')
  const stored = await page.evaluate(() => JSON.stringify(sessionStorage) + JSON.stringify(localStorage) + document.cookie)
  expect(stored).not.toContain(PASSWORD)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome, New')

  await page.goto('/#/profile')
  await expect(page.getByLabel('Email')).toHaveValue(email)
  await expect(page.getByLabel('Role')).toHaveValue('Lecturer')

  await signOut(page)
  await expect(page).toHaveURL(/#\/login$/)
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
})

test('the server rejects a duplicate email and a wrong password', async ({ page }) => {
  const user = await createUser()
  await page.goto('/#/register')
  await page.getByLabel('Full name').fill('Copy')
  await page.getByLabel('Email').fill(user.email.toUpperCase())
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('alert')).toHaveText('Email is already registered. Sign in instead.')

  await page.goto('/#/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill('wrong-password-1')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password')
})

test('repeated wrong passwords are throttled', async ({ page }) => {
  const user = await createUser()
  for (let attempt = 0; attempt < 5; attempt++) {
    await expect(call('POST', '/api/auth/login', undefined, { email: user.email, password: 'wrong-password-1' })).rejects.toThrow()
  }
  // The attempts above came straight to the backend; the page's come through the proxy from the same machine.
  await page.goto('/#/login')
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Too many sign-in attempts. Try again later.')
})

test('protected routes need a session, and roles limit them', async ({ page }) => {
  for (const route of ['', 'resources', 'bookings', 'profile', 'requests', 'resources/new']) {
    await page.goto(`/#/${route}`)
    await expect(page).toHaveURL(/#\/login$/)
  }

  await signIn(page, await createUser())
  await page.goto('/#/requests')
  await expect(page.getByText('You cannot open this page')).toBeVisible()
  await page.goto('/#/resources/new')
  await expect(page.getByText('Only administrators can add or edit resources.')).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Dashboard', 'Resources', 'My Bookings', 'Profile'])

  await signOut(page)
  await signIn(page, await createUser('ADMIN'))
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveText(['Dashboard', 'Booking requests', 'Resources', 'Profile'])
})

test('an altered token ends the session', async ({ page }) => {
  await signIn(page, await createUser())
  await page.evaluate(() => sessionStorage.setItem('labslot-token', `${sessionStorage.getItem('labslot-token')}x`))
  await page.reload()

  await expect(page).toHaveURL(/#\/login$/)
  await expect(page.getByText('Your session has ended. Sign in again.')).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
})
