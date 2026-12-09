import { test, expect } from './auth-utils';

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

test.slow();
test('test access to admin page', async ({ getUserPage }) => {
  const adminPage = await getUserPage('admin@foo.com', 'changeme');

  // Navigate to the home page and verify signed-in state
  await adminPage.goto(`${BASE_URL}/`);
  await expect(
    adminPage.getByRole('button', { name: 'admin@foo.com' })
  ).toBeVisible({ timeout: 10000 });

  // Verify updated Navbar links
  await expect(
    adminPage.getByRole('link', { name: /manoa-bathroom-finder/i })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('link', { name: 'Restroom Directory' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('link', { name: 'Interactive Map' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('link', { name: 'My Dashboard' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('link', { name: /Admin Queue/i })
  ).toBeVisible({ timeout: 5000 });

  // Navigate to Admin Queue and verify Admin Console renders
  await adminPage.getByRole('link', { name: /Admin Queue/i }).click();
  await expect(adminPage).toHaveURL(`${BASE_URL}/admin`);
  await expect(
    adminPage.getByRole('heading', { name: 'Site Administration Console' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('heading', { name: 'Review Moderation Queue' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    adminPage.getByRole('button', { name: 'Add New Restroom' })
  ).toBeVisible({ timeout: 5000 });
});

test('admin can open the user dashboard', async ({ getUserPage }) => {
  const page = await getUserPage('admin@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/dashboard`);

  await expect(page).toHaveURL(`${BASE_URL}/dashboard`);
  await expect(page.getByRole('heading', { name: 'User Dashboard', exact: true })).toBeVisible();
});

test('admin can open the selected restroom edit form from its details', async ({ getUserPage }) => {
  const page = await getUserPage('admin@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/bathroom`);
  await page.getByRole('link', { name: /View all fields & details/i }).first().click();

  await expect(page).toHaveURL(/\/bathroom\/\d+$/);
  const id = new URL(page.url()).pathname.split('/').pop();
  const building = await page.getByRole('heading', { level: 1 }).innerText();
  const room = await page.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Room Number', exact: true }),
  }).getByRole('cell').innerText();
  await page.getByRole('link', { name: 'Edit Restroom' }).click();

  await expect(page).toHaveURL(`${BASE_URL}/admin?edit=${id}`);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(`Edit Restroom: ${building}`, {
    exact: true,
  })).toBeVisible();
  await expect(dialog.getByPlaceholder('e.g., 204')).toHaveValue(room === 'N/A' ? '' : room);
});
