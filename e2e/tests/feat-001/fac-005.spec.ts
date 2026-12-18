import { expect, test } from '@playwright/test';
import { openSignedInDashboard, task } from '../../support/storage';
import { deleteTask, expectRowVisible, expectSummary, rowFor } from '../../support/ui';

const flyerTask = task('task-delete-selected');
const displayCardTask = task('task-delete-kept');

test('Canceling a named delete keeps the list unchanged', { tag: ['@FEAT-001', '@FAC-005'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a flyer task and a display card task', async () => {
    await openSignedInDashboard(page, [flyerTask, displayCardTask]);
    await expectSummary(page, { total: 2, pending: 1, completed: 1, overdue: 1 });
  });

  await test.step('When the visitor asks to delete the flyer task', async () => {
    await rowFor(page, flyerTask.title).getByRole('button', { name: `Delete ${flyerTask.title}` }).click();
  });

  await test.step('Then the confirmation names the flyer task', async () => {
    await expect(page.getByRole('dialog', { name: 'Delete task?' })).toContainText(flyerTask.title);
  });

  await test.step('When the visitor cancels the delete', async () => {
    await page.getByRole('dialog', { name: 'Delete task?' }).getByRole('button', { name: 'Cancel' }).click();
  });

  await test.step('Then both tasks remain visible', async () => {
    await expectRowVisible(page, flyerTask);
    await expectRowVisible(page, displayCardTask);
  });

  await test.step('And the summary counts are unchanged', async () => {
    await expectSummary(page, { total: 2, pending: 1, completed: 1, overdue: 1 });
  });
});

test('Confirming a named delete removes only the selected task', { tag: ['@FEAT-001', '@FAC-005'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a flyer task and a display card task', async () => {
    await openSignedInDashboard(page, [flyerTask, displayCardTask]);
  });

  await test.step('When the visitor confirms deletion of the flyer task', async () => {
    await deleteTask(page, flyerTask.title);
  });

  await test.step('Then the flyer task is removed', async () => {
    await expect(rowFor(page, flyerTask.title)).toHaveCount(0);
  });

  await test.step('And the display card task remains visible', async () => {
    await expectRowVisible(page, displayCardTask);
  });

  await test.step('And the summary counts are updated', async () => {
    await expectSummary(page, { total: 1, pending: 0, completed: 1, overdue: 0 });
  });
});
