import { expect, test } from '@playwright/test';
import { openLoginWithTasks, openSignedInDashboard, signIn, task } from '../../support/storage';
import { expectTaskDetails, rowFor, toggleTask } from '../../support/ui';

const overdueReportTask = task('task-details-overdue');
const completedBasketTask = task('task-details-completed');

test('The unfiltered board shows each saved task and its details', { tag: ['@FEAT-001', '@FAC-006'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with an overdue report task and a completed basket task', async () => {
    await openSignedInDashboard(page, [overdueReportTask, completedBasketTask]);
  });

  await test.step('When the visitor views all tasks', async () => {
    await page.getByLabel('Filter by status').selectOption({ label: 'All Tasks' });
  });

  await test.step('Then both tasks are visible', async () => {
    await expect(rowFor(page, overdueReportTask.title)).toBeVisible();
    await expect(rowFor(page, completedBasketTask.title)).toBeVisible();
  });

  await test.step('And each visible task shows its title, description, due date, priority, and status', async () => {
    await expectTaskDetails(page, overdueReportTask);
    await expectTaskDetails(page, completedBasketTask);
  });

  await test.step('And the overdue pending task is marked overdue', async () => {
    await expect(rowFor(page, overdueReportTask.title).getByText('Overdue')).toBeVisible();
  });
});

test('Task status can be completed and returned to pending', { tag: ['@FEAT-001', '@FAC-006'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with an overdue report task', async () => {
    await openSignedInDashboard(page, [overdueReportTask]);
  });

  await test.step('When the visitor marks the overdue report task Completed', async () => {
    await toggleTask(page, overdueReportTask.title, 'Completed');
  });

  await test.step('Then the task status changes to Completed', async () => {
    await expect(rowFor(page, overdueReportTask.title).getByText('Completed', { exact: true })).toBeVisible();
  });

  await test.step('And the overdue indicator is removed', async () => {
    await expect(rowFor(page, overdueReportTask.title).getByText('Overdue')).toHaveCount(0);
  });

  await test.step('When the visitor marks the same task Pending', async () => {
    await toggleTask(page, overdueReportTask.title, 'Pending');
  });

  await test.step('Then the task status changes to Pending', async () => {
    await expect(rowFor(page, overdueReportTask.title).getByText('Pending', { exact: true })).toBeVisible();
  });

  await test.step('And the overdue indicator is shown again', async () => {
    await expect(rowFor(page, overdueReportTask.title).getByText('Overdue')).toBeVisible();
  });
});

test('Zero saved tasks show an empty board message', { tag: ['@FEAT-001', '@FAC-006'] }, async ({ page }) => {
  await test.step('Given the browser has a saved empty task list', async () => {
    await openLoginWithTasks(page, []);
  });

  await test.step('When the visitor signs in with the displayed credentials', async () => {
    await signIn(page);
  });

  await test.step('Then the board says "No tasks yet"', async () => {
    await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible();
  });
});
