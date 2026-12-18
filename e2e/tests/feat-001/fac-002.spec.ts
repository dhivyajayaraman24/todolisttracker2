import { expect, test } from '@playwright/test';
import { freezeLocalDay, gotoApp, openSignedInDashboard, seedBrowserStorage, signIn, task } from '../../support/storage';
import { expectRowHidden, expectRowVisible } from '../../support/ui';

const savedTask = task('task-session-plan-counter');

test('A refreshed signed-in tab stays on the dashboard', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a saved dashboard task', async () => {
    await openSignedInDashboard(page, [savedTask]);
    await expectRowVisible(page, savedTask);
  });

  await test.step('When the signed-in tab is refreshed', async () => {
    await page.reload();
  });

  await test.step('Then the dashboard is still shown', async () => {
    await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toBeVisible();
  });

  await test.step('And the saved dashboard task is still visible', async () => {
    await expectRowVisible(page, savedTask);
  });
});

test('Fresh entry after ordinary closure requires sign-in', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page, context }) => {
  await test.step('Given the visitor was signed in with a saved dashboard task', async () => {
    await openSignedInDashboard(page, [savedTask]);
    await expectRowVisible(page, savedTask);
  });

  await test.step('When that browser tab is ordinarily closed', async () => {
    await page.close();
  });

  let freshPage = page;
  await test.step('And the app is opened in an independent fresh tab', async () => {
    freshPage = await context.newPage();
    await freezeLocalDay(freshPage);
    await gotoApp(freshPage);
  });

  await test.step('Then the sign-in screen is shown', async () => {
    await expect(freshPage.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  await test.step('And the saved dashboard task is not revealed before sign-in', async () => {
    await expectRowHidden(freshPage, savedTask.title);
  });
});

test('Signed-out navigation cannot reveal task data', { tag: ['@FEAT-001', '@FAC-002'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a saved dashboard task', async () => {
    await openSignedInDashboard(page, [savedTask]);
    await expectRowVisible(page, savedTask);
  });

  await test.step('When the visitor signs out', async () => {
    await page.getByRole('button', { name: 'Sign out' }).click();
  });

  await test.step('Then the sign-in screen is shown', async () => {
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  await test.step('When the visitor uses Back navigation', async () => {
    await page.goBack();
  });

  await test.step('Then the dashboard task data is not shown', async () => {
    await expectRowHidden(page, savedTask.title);
  });

  await test.step('When the visitor directly opens the dashboard address', async () => {
    await page.goto('/#/dashboard');
  });

  await test.step('Then the sign-in screen is shown', async () => {
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  await test.step('And the saved dashboard task is not revealed before sign-in', async () => {
    await expectRowHidden(page, savedTask.title);
  });
});
