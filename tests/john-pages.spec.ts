import { test, expect } from './auth-utils';

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

test.slow();
test('can authenticate a specific user', async ({ getUserPage }) => {
  const customUserPage = await getUserPage('john@foo.com', 'changeme');

  // Navigate to the home page and verify signed-in state
  await customUserPage.goto(`${BASE_URL}/`);
  await expect(
    customUserPage.getByRole('button', { name: 'john@foo.com' })
  ).toBeVisible({ timeout: 10000 });

  // Verify updated Navbar links for a standard user
  await expect(
    customUserPage.getByRole('link', { name: /manoa-bathroom-finder/i })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    customUserPage.getByRole('link', { name: 'Restroom Directory' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    customUserPage.getByRole('link', { name: 'Interactive Map' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    customUserPage.getByRole('link', { name: 'My Dashboard' })
  ).toBeVisible({ timeout: 5000 });
});

test('standard user is redirected from the admin console', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/admin`);

  await expect(page).toHaveURL(`${BASE_URL}/auth/signin`);
  await expect(page.getByRole('heading', { name: 'Sign In', exact: true })).toBeVisible();
});

test('standard user can view restroom details without the edit shortcut', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/bathroom`);
  await page.getByRole('link', { name: /View all fields & details/i }).first().click();

  await expect(page).toHaveURL(/\/bathroom\/\d+$/);
  await expect(page.getByRole('heading', { name: 'All Bathroom Fields' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit Restroom' })).toHaveCount(0);
});
