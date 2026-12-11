import { test, expect } from './auth-utils';

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

test.slow();

// Added checks for the public landing page.
test('landing page displays', async ({ page }) => {
  await page.goto(`${BASE_URL}/`);

  await expect(
    page.getByRole('heading', {
      name: 'Manoa Bathroom Finder',
      exact: true,
    }),
  ).toBeVisible();
});

// Added checks for database-backed directory and bathroom details.
test('directory opens bathroom details', async ({ page }) => {
  await page.goto(`${BASE_URL}/bathroom`);

  const detailsLink = page
    .getByRole('link', { name: /View all fields & details/i })
    .first();

  await expect(detailsLink).toBeVisible();
  await detailsLink.click();

  await expect(page).toHaveURL(/\/bathroom\/\d+$/);
  await expect(page.getByRole('link', { name: 'Edit Restroom' })).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'All Bathroom Fields' }),
  ).toBeVisible();
  await expect(
    page.getByRole('columnheader', {
      name: 'Closing Time',
      exact: true,
    }),
  ).toBeVisible();
});

// Added a check that the interactive map renders.
test('map page displays', async ({ page }) => {
  await page.goto(`${BASE_URL}/map`);

  await expect(page.locator('.leaflet-container')).toBeVisible();
  await expect(page.locator('.leaflet-control-zoom-in')).toBeVisible();
});

test('shared map pin opens the selected restroom details', async ({ page }) => {
  await page.goto(`${BASE_URL}/map`);

  const pin = page.getByTitle('Holmes Hall', { exact: true });
  await expect(pin).toHaveCount(1);
  await pin.click({ force: true });

  const popup = page.locator('.leaflet-popup');
  const room221 = popup.getByRole('link', { name: /\bRoom: 221\b/ });
  const room271 = popup.getByRole('link', { name: /\bRoom: 271\b/ });
  await expect(room221).toBeVisible();
  await expect(room271).toBeVisible();

  await room271.click();

  await expect(page).toHaveURL(/\/bathroom\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Holmes Hall', exact: true })).toBeVisible();
  const roomNumber = page.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: 'Room Number', exact: true }),
  });
  await expect(roomNumber.getByRole('cell', { name: '271', exact: true })).toBeVisible();
});

// Added checks for the authenticated user dashboard.
test('user dashboard displays', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/dashboard`);

  await expect(
    page.getByRole('heading', {
      name: 'User Dashboard',
      exact: true,
    }),
  ).toBeVisible();
});

test('retired template routes return 404', async ({ page }) => {
  for (const path of ['/add', '/list', '/edit/1']) {
    const response = await page.goto(`${BASE_URL}${path}`);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByText('Page not found', { exact: true })).toBeVisible();
  }
});

test('invalid bathroom ID displays the not-found page', async ({ page }) => {
  await page.goto(`${BASE_URL}/bathroom/0`);
  await expect(page.getByText('Page not found', { exact: true })).toBeVisible();
});

for (const path of ['/dashboard', '/admin']) {
  test(`guest is redirected to sign in from ${path}`, async ({ page }) => {
    await page.goto(`${BASE_URL}${path}`);
    await expect(page).toHaveURL(`${BASE_URL}/auth/signin`);
    await expect(page.getByRole('heading', { name: 'Sign In', exact: true })).toBeVisible();
  });
}

// Added a check that registration fields display without creating an account.
test('sign-up page displays its form', async ({ page }) => {
  await page.goto(`${BASE_URL}/auth/signup`);

  await expect(
    page.getByRole('heading', { name: 'Sign Up', exact: true }),
  ).toBeVisible();
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await expect(
    page.locator('input[name="confirmPassword"]'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Register', exact: true }),
  ).toBeVisible();
});

// Added a check that sign-out confirmation displays for a signed-in user.
test('sign-out page displays confirmation', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/auth/signout`);

  await expect(
    page.getByRole('heading', {
      name: 'Do you want to sign out?',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Sign Out', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page).toHaveURL(`${BASE_URL}/`);
  await expect(page.getByRole('button', { name: 'john@foo.com', exact: true })).toBeVisible();
});

// Added a check that the sign-in form displays.
test('sign-in page displays its form', async ({ page }) => {
  await page.goto(`${BASE_URL}/auth/signin`);

  await expect(
    page.getByRole('heading', { name: 'Sign In', exact: true }),
  ).toBeVisible();
  await expect(page.locator('input[name="email"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Sign In', exact: true }),
  ).toBeVisible();
});

// Added a check that password-change fields display for a signed-in user.
test('change-password page displays its form', async ({ getUserPage }) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/auth/change-password`);

  await expect(
    page.getByRole('heading', {
      name: 'Change Password',
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('input[name="oldpassword"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await expect(
    page.locator('input[name="confirmPassword"]'),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Change', exact: true }),
  ).toBeVisible();
});

// Added a check that the authorization-error page displays.
test('not-authorized page displays', async ({ page }) => {
  await page.goto(`${BASE_URL}/not-authorized`);

  await expect(
    page.getByRole('heading', {
      name: 'Not Authorized',
      exact: true,
    }),
  ).toBeVisible();
});