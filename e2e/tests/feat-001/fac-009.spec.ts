import { expect, test } from '@playwright/test';
import {
  TASKS_KEY,
  blockTaskReads,
  freezeLocalDay,
  gotoApp,
  openSignedInDashboard,
  readStoredTasks,
  rejectTaskWrites,
  seedBrowserStorage,
  signIn,
  task,
} from '../../support/storage';
import { addTask, expectRowVisible, expectSummary, rowFor } from '../../support/ui';

const committedTask = task('task-storage-committed');
const completedTask = task('task-storage-completed');
const committedTasks = [committedTask, completedTask];

test('Unavailable saved tasks show an actionable error without reseeding', { tag: ['@FEAT-001', '@FAC-009'] }, async ({ page }) => {
  await test.step('Given the visitor has saved tasks from an earlier successful session', async () => {
    await freezeLocalDay(page);
    await seedBrowserStorage(page, committedTasks);
  });

  await test.step('And saved tasks cannot be read', async () => {
    await blockTaskReads(page);
  });

  await test.step('When the visitor signs in with the displayed credentials', async () => {
    await gotoApp(page);
    await signIn(page);
  });

  await test.step('Then an actionable storage error is shown', async () => {
    await expect(page.getByRole('alert')).toContainText('Stored tasks need attention before the dashboard can open.');
  });

  await test.step('And sample tasks are not created', async () => {
    await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toHaveCount(0);
    await expect(page.getByText('Review supply order')).toHaveCount(0);
  });

  await test.step('And the saved task list is not overwritten', async () => {
    const rawDocument = await page.evaluate((storageKey) => (
      window.__e2eOriginalLocalStorageGetItem?.call(localStorage, storageKey)
    ), TASKS_KEY);
    expect(rawDocument).toBe(JSON.stringify(committedTasks));
  });
});

test('Unreadable saved tasks show an actionable error without overwrite', { tag: ['@FEAT-001', '@FAC-009'] }, async ({ page }) => {
  await test.step('Given the browser has an unreadable saved task document', async () => {
    await freezeLocalDay(page);
    await seedBrowserStorage(page, null, { corruptDocument: true });
  });

  await test.step('When the visitor signs in with the displayed credentials', async () => {
    await gotoApp(page);
    await signIn(page);
  });

  await test.step('Then an actionable storage error is shown', async () => {
    await expect(page.getByRole('alert')).toContainText('Stored tasks need attention before the dashboard can open.');
  });

  await test.step('And sample tasks are not created', async () => {
    await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toHaveCount(0);
    await expect(page.getByText('Review supply order')).toHaveCount(0);
  });

  await test.step('And the unreadable document is not overwritten', async () => {
    await expect.poll(async () => page.evaluate((storageKey) => localStorage.getItem(storageKey), TASKS_KEY))
      .toBe('{not readable task json');
  });
});

test('Rejected task changes leave the last committed state intact', { tag: ['@FEAT-001', '@FAC-009'] }, async ({ page, context }) => {
  await test.step('Given the visitor is signed in with committed saved tasks', async () => {
    await openSignedInDashboard(page, committedTasks);
    await expectSummary(page, { total: 2, pending: 1, completed: 1, overdue: 0 });
  });

  await test.step('And browser storage will reject the next change', async () => {
    await rejectTaskWrites(page);
  });

  await test.step('When the visitor tries to add another task', async () => {
    await addTask(page, {
      title: 'Unsaved storage change',
      description: 'This save should be rejected.',
      due: '2025-04-13',
      priority: 'Medium',
    });
  });

  await test.step('Then a save failure is shown instead of success', async () => {
    await expect(page.getByRole('alert')).toContainText('Task changes were not saved.');
    await expect(page.getByText('Unsaved storage change added.')).toHaveCount(0);
  });

  await test.step('And the saved list and summary counts stay unchanged', async () => {
    expect(await readStoredTasks(page)).toEqual(committedTasks);
    await expect(rowFor(page, 'Unsaved storage change')).toHaveCount(0);
    await expectSummary(page, { total: 2, pending: 1, completed: 1, overdue: 0 });
  });

  await test.step('And further unsavable task changes are blocked', async () => {
    await expect(page.getByRole('dialog', { name: 'Add task' }).getByRole('button', { name: 'Add task' })).toBeDisabled();
  });

  let restoredPage = page;
  await test.step('When storage is restored and the app is reopened', async () => {
    await page.close();
    restoredPage = await context.newPage();
    await freezeLocalDay(restoredPage);
    await gotoApp(restoredPage);
    await signIn(restoredPage);
  });

  await test.step('Then the last committed task list is shown', async () => {
    await expectRowVisible(restoredPage, committedTask);
    await expectRowVisible(restoredPage, completedTask);
    await expect(rowFor(restoredPage, 'Unsaved storage change')).toHaveCount(0);
  });

  await test.step('And the summary counts match the last committed state', async () => {
    await expectSummary(restoredPage, { total: 2, pending: 1, completed: 1, overdue: 0 });
  });
});
