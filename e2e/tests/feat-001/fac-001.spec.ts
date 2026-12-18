import { expect, test } from '@playwright/test';
import { credentials, freezeLocalDay, gotoApp, invalidInputs, signIn } from '../../support/storage';

test('Public credentials explain how to enter the demo', { tag: ['@FEAT-001', '@FAC-001'] }, async ({ page }) => {
  await test.step('Given the visitor is on the sign-in screen', async () => {
    await freezeLocalDay(page);
    await gotoApp(page);
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  });

  await test.step('Then the screen shows the public demo email and password', async () => {
    const credentialsRegion = page.getByLabel('Public demo credentials');
    await expect(credentialsRegion).toContainText(credentials.email);
    await expect(credentialsRegion).toContainText(credentials.password);
  });

  await test.step('When the visitor signs in with an email and password that are not the displayed pair', async () => {
    await page.getByLabel('Email').fill(invalidInputs.signIn.email);
    await page.getByLabel('Password').fill(invalidInputs.signIn.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
  });

  await test.step('Then a clear sign-in error is shown', async () => {
    await expect(page.getByRole('alert')).toContainText('Those credentials do not match the public demo values.');
  });

  await test.step('And no dashboard task data is shown', async () => {
    await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toHaveCount(0);
    await expect(page.getByLabel('Saved tasks')).toHaveCount(0);
  });

  await test.step('When the visitor signs in with the displayed email and password', async () => {
    await signIn(page);
  });

  await test.step('Then the dashboard opens', async () => {
    await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toBeVisible();
  });
});
