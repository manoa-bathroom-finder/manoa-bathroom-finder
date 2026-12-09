import { test, expect } from './auth-utils';

const BASE_URL =
  process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';

test.slow();

/**
 * TEST 1: Admin restroom form.
 * Creates a restroom, confirms it persists after refreshing,
 * edits its room number, verifies the edit, and deletes the test record.
 */
test('admin restroom form saves changes after refreshing', async ({
  getUserPage,
}, testInfo) => {
  const page = await getUserPage('admin@foo.com', 'changeme');
  const building = `Playwright ${testInfo.project.name} ${Date.now()}`;

  await page.goto(`${BASE_URL}/admin`);
  await page.getByRole('button', { name: /Add New Restroom/ }).click();

  const modal = page.getByRole('dialog');

  await expect(modal).toBeVisible();
  await modal.getByPlaceholder('e.g., Hamilton Library').fill(building);
  await modal.getByPlaceholder('e.g., 2 or B1').fill('2');
  await modal.getByPlaceholder('e.g., 204').fill('201');
  await modal.getByRole('button', { name: /Add Restroom/ }).click();

  const row = page.getByRole('row').filter({
    has: page.getByText(building, { exact: true }),
  });

  // Verify creation persisted.
  await expect(row).toBeVisible();
  await page.reload();
  await expect(row).toBeVisible();
  await expect(row).toContainText('Room 201');

  // Edit the restroom created by this test.
  await row.getByRole('button', { name: /Edit/ }).click();
  await expect(modal).toBeVisible();
  await modal.getByPlaceholder('e.g., 204').fill('202');
  await modal.getByRole('button', { name: /Save Changes/ }).click();

  // Verify the edit persisted.
  await expect(row).toContainText('Room 202');
  await page.reload();
  await expect(row).toContainText('Room 202');

  // Delete the test restroom and verify removal.
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: /Delete/ }).click();
  await expect(row).toHaveCount(0);
  await page.reload();
  await expect(row).toHaveCount(0);
});

/**
 * TEST 2: Quick condition report form.
 * Posts a valid report, verifies its note survives a refresh,
 * and removes the report created by this test.
 */
test('condition report remains after refreshing', async ({
  getUserPage,
}, testInfo) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  const note = `Playwright report ${testInfo.project.name} ${Date.now()}`;

  await page.goto(`${BASE_URL}/dashboard`);
  await page.getByRole('button', {
    name: /Quick Condition Report/,
  }).click();

  const form = page.locator('form').filter({
    has: page.getByRole('button', { name: /Post Live Report/ }),
  });

  await expect(form).toBeVisible();
  await form.locator('select').selectOption({ index: 0 });
  await form.getByRole('button', {
    name: 'Well Stocked',
    exact: true,
  }).click();
  await form.locator('textarea').fill(note);
  await form.getByRole('button', { name: /Post Live Report/ }).click();

  await expect(
    page.getByRole('alert').filter({
      hasText: 'Live condition report posted!',
    }),
  ).toBeVisible();

  // Verify the submitted report persisted.
  await expect(page.getByText(note, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(note, { exact: true })).toBeVisible();

  // Delete only this test's report.
  const report = page.locator('li').filter({
    has: page.getByText(note, { exact: true }),
  });

  await report.getByRole('button', {
    name: 'Remove report',
    exact: true,
  }).click();

  await expect(page.getByText(note, { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(note, { exact: true })).toHaveCount(0);
});

/**
 * TEST 3: Restroom review form.
 * Submits valid scores and a written review, verifies persistence,
 * and deletes the review created by this test.
 */
test('review remains after refreshing', async ({
  getUserPage,
}, testInfo) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  const comment = `Playwright review ${testInfo.project.name} ${Date.now()}`;

  await page.goto(`${BASE_URL}/dashboard`);
  await page.getByRole('button', { name: /Write Review/ }).click();

  const form = page.locator('form').filter({
    has: page.getByRole('button', { name: /Submit Review/ }),
  });

  await expect(form).toBeVisible();

  const selects = form.locator('select');
  await selects.nth(0).selectOption({ index: 0 });
  await selects.nth(1).selectOption('4');
  await selects.nth(2).selectOption('5');
  await selects.nth(3).selectOption('4');
  await form.locator('textarea').fill(comment);

  await form.getByRole('button', { name: /Submit Review/ }).click();

  await expect(
    page.getByRole('alert').filter({ hasText: 'Review posted!' }),
  ).toBeVisible();

  // Verify the review persisted.
  // Check the visible dashboard content during refresh transitions.
  const visibleComment = page
    .getByRole('main')
    .getByText(comment, { exact: true })
    .filter({ visible: true });

  await expect(visibleComment).toBeVisible();
  await page.reload();
  await expect(visibleComment).toBeVisible();

  // Delete only this test's review.
  const review = page.locator('main li:visible').filter({
    has: page.getByText(comment, { exact: true }),
  });

  await review.getByRole('button', { name: /Delete review/i }).click();

  await expect(page.getByText(comment, { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(comment, { exact: true })).toHaveCount(0);
});

/**
 * TEST 4: Registration, password change, sign-out, and sign-in.
 * Creates a unique account and changes its password.
 * Signs out, then confirms the new password permits signing in again.
 * Leaves the unique account in the local test database.
 */
test('user can register, change password, and sign in again', async ({
  page,
}, testInfo) => {
  const email =
    `playwright-${testInfo.project.name}-${Date.now()}@example.com`;
  const originalPassword = 'TestPassword123!';
  const updatedPassword = 'UpdatedPassword456!';

  await page.goto(`${BASE_URL}/auth/signup`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(originalPassword);
  await page.locator('input[name="confirmPassword"]').fill(originalPassword);
  await page.getByRole('button', {
    name: 'Register',
    exact: true,
  }).click();

  // Wait for the automatic sign-in redirect before navigating again.
  await expect(page).toHaveURL(`${BASE_URL}/dashboard`, {
    timeout: 15000,
  });
  await expect(
    page.getByRole('heading', { name: 'User Dashboard', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: email, exact: true }),
  ).toBeVisible({ timeout: 10000 });

  // Submit a valid password change.
  await page.goto(`${BASE_URL}/auth/change-password`);
  await page.locator('input[name="oldpassword"]').fill(originalPassword);
  await page.locator('input[name="password"]').fill(updatedPassword);
  await page.locator('input[name="confirmPassword"]').fill(updatedPassword);
  await page.getByRole('button', {
    name: 'Change',
    exact: true,
  }).click();

  await expect(
    page.getByText('Your password has been changed', { exact: true }),
  ).toBeVisible();

  // Sign out through the confirmation page.
  await page.goto(`${BASE_URL}/auth/signout`);
  await page.getByRole('button', {
    name: 'Sign Out',
    exact: true,
  }).click();

  await expect(page).toHaveURL(`${BASE_URL}/`);
  await expect(
    page.getByRole('button', { name: email, exact: true }),
  ).toHaveCount(0);

  // Confirm the changed password works in a new sign-in.
  await page.goto(`${BASE_URL}/auth/signin`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(updatedPassword);
  await page.getByRole('button', {
    name: 'Sign In',
    exact: true,
  }).click();

  await expect(page).toHaveURL(`${BASE_URL}/dashboard`);
  await expect(
    page.getByRole('button', { name: email, exact: true }),
  ).toBeVisible();
});

/**
 * TEST 5: New bathroom proposal form.
 * Submits a valid proposal and verifies its pending status after refreshing.
 * Leaves the proposal in request history without approving it.
 */
test('bathroom proposal remains after refreshing', async ({
  getUserPage,
}, testInfo) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  const building =
    `Playwright proposal ${testInfo.project.name} ${Date.now()}`;

  await page.goto(`${BASE_URL}/dashboard`);
  await page.getByRole('button', {
    name: /Propose Bathroom \/ Correction/,
  }).click();

  const form = page.locator('form').filter({
    has: page.getByRole('button', {
      name: /Submit for Admin Approval/,
    }),
  });

  await expect(form).toBeVisible();
  await form.getByPlaceholder('e.g., Hamilton Library').fill(building);
  await form.getByPlaceholder('e.g., 2', { exact: true }).fill('2');
  await form.getByPlaceholder('e.g., 204', { exact: true }).fill('201');
  await form.locator('textarea').fill('Automated local form test.');

  await form.getByRole('button', {
    name: /Submit for Admin Approval/,
  }).click();

  await expect(
    page.getByRole('alert').filter({
      hasText: 'New restroom proposal sent to admin queue!',
    }),
  ).toBeVisible();

  // Check the visible request in the dashboard.
  const request = page.locator('main li:visible').filter({
    hasText: building,
  });

  await expect(request).toHaveCount(1);
  await expect(request).toContainText('PENDING');
  await page.reload();
  await expect(request).toHaveCount(1);
  await expect(request).toContainText('PENDING');
});

/**
 * TEST 6: Bathroom correction form.
 * Submits suggested hours for a temporary restroom and verifies that
 * its public detail page updates only after an admin approves the request.
 */
test('approved bathroom hours correction updates public restroom details', async ({
  page: publicPage,
  getUserPage,
}, testInfo) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  const adminPage = await getUserPage('admin@foo.com', 'changeme');
  const building =
    `Playwright hours ${testInfo.project.name} ${Date.now()}`;
  const note = `Corrected access hours for ${building}`;
  const openingTime = '07:30';
  const closingTime = '18:45';

  await adminPage.goto(`${BASE_URL}/admin`);
  await adminPage.getByRole('button', { name: 'Add New Restroom' }).click();
  const dialog = adminPage.getByRole('dialog');
  await dialog.getByPlaceholder('e.g., Hamilton Library').fill(building);
  await dialog.getByPlaceholder('e.g., 2 or B1').fill('2');
  await dialog.getByPlaceholder('e.g., 204').fill('202');
  await dialog.getByRole('button', { name: /Add Restroom$/ }).click();

  const restroomRow = adminPage.getByRole('row').filter({
    has: adminPage.getByText(building, { exact: true }),
  });
  await expect(restroomRow).toBeVisible();

  try {
    await page.goto(`${BASE_URL}/dashboard`);
    await page.getByRole('button', { name: /Propose Bathroom \/ Correction/ }).click();

    const submit = page.getByRole('button', { name: 'Submit for Admin Approval' });
    const form = page.locator('form').filter({ has: submit });
    await form.getByRole('button', { name: 'Suggest Static Correction' }).click();

    const label = `${building} — Floor 2 (Room 202)`;
    const target = form.locator('select').filter({
      has: page.getByRole('option', { name: label, exact: true }),
    });
    const [restroomId] = await target.selectOption({ label });
    await form.getByLabel('Opening Time').fill(openingTime);
    await form.getByLabel('Closing Time').fill(closingTime);
    await form.locator('textarea').fill(note);
    await submit.click();

    await expect(page.getByRole('alert').filter({
      hasText: 'Correction request sent to admin queue!',
    })).toBeVisible();

    const request = page.locator('main li:visible').filter({ hasText: building });
    await page.reload();
    await expect(request).toContainText('Correction');
    await expect(request).toContainText('PENDING');

    await publicPage.goto(`${BASE_URL}/bathroom/${restroomId}`);
    await expect(publicPage.getByRole('heading', { name: building, exact: true })).toBeVisible();
    const hoursTable = publicPage.getByRole('table').filter({
      has: publicPage.getByRole('columnheader', { name: 'Opening Time', exact: true }),
    }).last();
    await expect(hoursTable.getByRole('cell', { name: 'Unavailable', exact: true })).toHaveCount(2);

    await adminPage.reload();
    const approve = adminPage.getByRole('button', { name: /Approve Changes$/ });
    const queueEntry = adminPage.locator('div.border-bottom').filter({
      has: adminPage.getByText(note, { exact: true }),
    }).filter({ has: approve });
    await expect(queueEntry).toContainText(`Opening: ${openingTime}`);
    await expect(queueEntry).toContainText(`Closing: ${closingTime}`);
    await queueEntry.getByRole('button', { name: /Approve Changes$/ }).click();

    await expect(adminPage.getByText(`Applied correction to ${building} — Floor 2.`)).toBeVisible();
    await page.reload();
    await expect(request).toContainText('APPROVED');

    await publicPage.reload();
    const publishedHours = hoursTable.getByRole('cell');
    await expect(publishedHours.nth(1)).toHaveText(openingTime);
    await expect(publishedHours.nth(2)).toHaveText(closingTime);
  } finally {
    adminPage.once('dialog', (confirmation) => confirmation.accept());
    await restroomRow.getByRole('button', { name: /Delete$/ }).click();
    await expect(restroomRow).toHaveCount(0);
  }
});

/**
 * TEST 7: Favorite selection.
 * Saves an unfavorited seeded restroom and verifies it after refreshing.
 * Removes that favorite and verifies the removal persisted.
 */
test('favorite can be saved and removed after refreshing', async ({
  getUserPage,
}) => {
  const page = await getUserPage('john@foo.com', 'changeme');
  await page.goto(`${BASE_URL}/dashboard`);

  const section = page.locator('section').filter({
    has: page.getByRole('heading', {
      name: /My Favorite Bathrooms/,
    }),
  });

  const selector = section.locator('select');
  await expect(selector).toBeVisible();

  // Exclude temporary restrooms created by other tests.
  const options = await selector.locator('option').evaluateAll((elements) =>
    elements.map((element) => ({
      value: (element as HTMLOptionElement).value,
      label: element.textContent || '',
    })),
  );

  const bathroom = options.find(
    (option) => !option.label.includes('Playwright'),
  );

  if (!bathroom) {
    throw new Error(
      'No unfavorited seeded bathroom is available for testing.',
    );
  }

  await selector.selectOption(bathroom.value);
  await section.getByRole('button', { name: /Save Favorite/ }).click();

  await expect(
    page.getByRole('alert').filter({
      hasText: 'Updated your saved favorites.',
    }),
  ).toBeVisible();

  const card = section.locator('.card').filter({
    has: page.getByRole('heading', {
      name: bathroom.label,
      exact: true,
    }),
  });

  await expect(card).toHaveCount(1);
  await page.reload();
  await expect(card).toHaveCount(1);

  // Remove only the favorite added by this test.
  await card.getByRole('button', { name: /Unfavorite/ }).click();

  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(card).toHaveCount(0);
  await expect(
    selector.locator(`option[value="${bathroom.value}"]`),
  ).toHaveCount(1);
});
