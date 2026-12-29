import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { expect, test as base, type Page } from '@playwright/test'
import { API_URL, DATABASE } from './settings.ts'

export { expect }

export const PASSWORD = 'e2e-password-1'

/** Every test also fails on an uncaught error or a Content Security Policy violation. */
export const test = base.extend<{ pageProblems: string[] }>({
  pageProblems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('console', (message) => {
        if (message.text().includes('Content Security Policy')) problems.push(message.text())
      })
      await use(problems)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

export const unique = () => randomUUID().slice(0, 8)

export function sql(query: string) {
  return execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'postgres', 'psql', '-U', process.env.DB_USERNAME ?? 'labslot', '-d', DATABASE, '-At', '-v', 'ON_ERROR_STOP=1'],
    { cwd: fileURLToPath(new URL('../../', import.meta.url)), input: query },
  )
    .toString()
    .trim()
}

export async function call<T>(method: string, path: string, token?: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}: ${await response.text()}`)
  return (await response.json()) as T
}

export interface Account {
  email: string
  fullName: string
  token: string
}

export async function createUser(role: 'STUDENT' | 'LECTURER' | 'ADMIN' = 'STUDENT'): Promise<Account> {
  const id = unique()
  const email = `${role.toLowerCase()}-${id}@e2e.test`
  const fullName = `${role[0]}${role.slice(1).toLowerCase()} ${id}`
  await call('POST', '/api/auth/register', undefined, { fullName, email, password: PASSWORD, role: role === 'ADMIN' ? 'STUDENT' : role })
  // Administrators cannot register themselves.
  if (role === 'ADMIN') sql(`UPDATE users SET role = 'ADMIN' WHERE email = '${email}';`)
  const { accessToken } = await call<{ accessToken: string }>('POST', '/api/auth/login', undefined, { email, password: PASSWORD })
  return { email, fullName, token: accessToken }
}

export function createResource(admin: Account, details: Record<string, unknown> = {}) {
  return call<{ id: string; name: string }>('POST', '/api/admin/resources', admin.token, {
    name: `Lab ${unique()}`,
    type: 'LAB',
    location: 'Block A',
    capacity: 20,
    quantity: 1,
    ...details,
  })
}

/** A local time `days` from today. */
export function at(days: number, hour: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date
}

/** yyyy-mm-dd, as a date input wants it. */
export const dateValue = (days: number) => at(days, 12).toLocaleDateString('en-CA')

export function createBooking(user: Account, resourceId: string, days: number, from: number, to: number, purpose = 'Practice session') {
  return call<{ id: string; reference: string }>('POST', '/api/bookings', user.token, {
    resourceId,
    startTime: at(days, from).toISOString(),
    endTime: at(days, to).toISOString(),
    purpose,
  })
}

export const approve = (admin: Account, bookingId: string) => call('PATCH', `/api/admin/bookings/${bookingId}/approve`, admin.token)

export async function signIn(page: Page, account: Account) {
  await page.goto('/#/login')
  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
}

export const signOut = (page: Page) => page.getByLabel('Sign out').click()

export async function fillBooking(page: Page, days: number, from: string, to: string, purpose: string) {
  await page.getByLabel('Booking date').fill(dateValue(days))
  await page.getByLabel('Start time').fill(from)
  await page.getByLabel('End time').fill(to)
  await page.getByLabel('Purpose').fill(purpose)
}

export const confirmIn = (page: Page, button: string) => page.getByRole('dialog').getByRole('button', { name: button }).click()
