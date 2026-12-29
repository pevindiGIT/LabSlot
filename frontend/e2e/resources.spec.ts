import { call, createResource, createUser, expect, signIn, test, unique } from './support.ts'

test('browsing searches, filters and pages on the server', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const tag = unique()
  for (let i = 1; i <= 13; i++) {
    await createResource(admin, { name: `Scope ${tag} ${String(i).padStart(2, '0')}`, type: 'EQUIPMENT', location: `Store ${tag}`, capacity: null })
  }
  await createResource(admin, { name: `Room ${tag}`, location: `Wing ${tag}`, description: 'Has fume hoods' })
  await signIn(page, await createUser())
  await page.goto('/#/resources')
  const cards = page.getByRole('heading', { level: 2 })

  await page.getByLabel('Search').fill(tag)
  // Wait for the search itself: the unfiltered list has two pages too.
  await expect(page.getByText('14 resources found')).toBeAttached()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(cards).toHaveCount(2)

  await page.getByRole('button', { name: 'Labs' }).click()
  await expect(cards).toHaveText([`Room ${tag}`])
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await page.getByLabel('Location').selectOption(`Store ${tag}`)
  await expect(page.getByText('13 resources found')).toBeAttached()
  await page.getByLabel('Search').fill(`${tag} 07`)
  await expect(cards).toHaveText([`Scope ${tag} 07`])
  await page.getByLabel('Search').fill('nothing matches this')
  await expect(page.getByText('No resources to show')).toBeVisible()
})

test('details show specifications, and inactive or unknown resources are not found', async ({ page }) => {
  const admin = await createUser('ADMIN')
  const resource = await createResource(admin, { description: 'Racked routers', location: 'Level 3', capacity: 40 })
  await signIn(page, await createUser('LECTURER'))

  await page.goto(`/#/resources/${resource.id}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(resource.name)
  for (const text of ['Racked routers', 'Level 3', '40 people', 'Nothing is booked on this day.']) {
    await expect(page.getByText(text)).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Deactivate' })).toHaveCount(0)

  await call('PATCH', `/api/admin/resources/${resource.id}/status`, admin.token, { status: 'INACTIVE' })
  await page.reload()
  await expect(page.getByText('Resource not found')).toBeVisible()
  await page.goto('/#/resources/not-a-uuid')
  await expect(page.getByText('Resource not found')).toBeVisible()
})
