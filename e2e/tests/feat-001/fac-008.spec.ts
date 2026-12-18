import { expect, test } from '@playwright/test';
import { nextLocalDay, openSignedInDashboard, setLocalDay, task, tasksFor } from '../../support/storage';
import { expectSummary, filterStatus, rowFor, searchTasks, toggleTask } from '../../support/ui';

const summaryTasks = tasksFor('FAC-008');
const pendingYesterday = task('task-summary-pending-yesterday');
const pendingToday = task('task-summary-pending-today');
const pendingUndated = task('task-summary-pending-undated');
const completedYesterday = task('task-summary-completed-yesterday');

test('Controlled summary counts and overdue state are correct', { tag: ['@FEAT-001', '@FAC-008'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with the controlled four-task summary list', async () => {
    await openSignedInDashboard(page, summaryTasks);
  });

  await test.step('Then the summary says Total 4, Pending 3, Completed 1, and Overdue 1', async () => {
    await expectSummary(page, { total: 4, pending: 3, completed: 1, overdue: 1 });
  });

  await test.step('And only the pending task due yesterday is marked overdue', async () => {
    await expect(rowFor(page, pendingYesterday.title).getByText('Overdue')).toBeVisible();
    await expect(rowFor(page, pendingToday.title).getByText('Overdue')).toHaveCount(0);
    await expect(rowFor(page, pendingUndated.title).getByText('Overdue')).toHaveCount(0);
    await expect(rowFor(page, completedYesterday.title).getByText('Overdue')).toHaveCount(0);
  });

  await test.step('And the pending task due today is not overdue', async () => {
    await expect(rowFor(page, pendingToday.title).getByText('Overdue')).toHaveCount(0);
  });

  await test.step('And the pending task with no due date is not overdue', async () => {
    await expect(rowFor(page, pendingUndated.title).getByText('Overdue')).toHaveCount(0);
  });

  await test.step('And the completed task due yesterday is not overdue', async () => {
    await expect(rowFor(page, completedYesterday.title).getByText('Overdue')).toHaveCount(0);
  });
});

test('Toggling the overdue task reverses and restores summary state', { tag: ['@FEAT-001', '@FAC-008'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with the controlled four-task summary list', async () => {
    await openSignedInDashboard(page, summaryTasks);
  });

  await test.step('When the visitor marks the pending task due yesterday Completed', async () => {
    await toggleTask(page, pendingYesterday.title, 'Completed');
  });

  await test.step('Then the overdue label is removed from that task', async () => {
    await expect(rowFor(page, pendingYesterday.title).getByText('Overdue')).toHaveCount(0);
  });

  await test.step('And the summary says Total 4, Pending 2, Completed 2, and Overdue 0', async () => {
    await expectSummary(page, { total: 4, pending: 2, completed: 2, overdue: 0 });
  });

  await test.step('When the visitor returns the same task to Pending', async () => {
    await toggleTask(page, pendingYesterday.title, 'Pending');
  });

  await test.step('Then the overdue label is shown again', async () => {
    await expect(rowFor(page, pendingYesterday.title).getByText('Overdue')).toBeVisible();
  });

  await test.step('And the summary says Total 4, Pending 3, Completed 1, and Overdue 1', async () => {
    await expectSummary(page, { total: 4, pending: 3, completed: 1, overdue: 1 });
  });
});

test('Search and filters do not change summary totals', { tag: ['@FEAT-001', '@FAC-008'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with the controlled four-task summary list', async () => {
    await openSignedInDashboard(page, summaryTasks);
  });

  await test.step('When the visitor filters to Completed', async () => {
    await filterStatus(page, 'Completed');
  });

  await test.step('And the visitor searches for "summary"', async () => {
    await searchTasks(page, 'summary');
  });

  await test.step('Then the summary still says Total 4, Pending 3, Completed 1, and Overdue 1', async () => {
    await expectSummary(page, { total: 4, pending: 3, completed: 1, overdue: 1 });
  });
});

test('The next local day makes the former due-today task overdue', { tag: ['@FEAT-001', '@FAC-008'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with the controlled four-task summary list', async () => {
    await openSignedInDashboard(page, summaryTasks);
  });

  await test.step('When the local calendar day becomes 2025-04-11', async () => {
    await setLocalDay(page, nextLocalDay);
  });

  await test.step('Then the pending task that was due today is marked overdue', async () => {
    await expect(rowFor(page, pendingToday.title).getByText('Overdue')).toBeVisible();
  });

  await test.step('And the summary says Total 4, Pending 3, Completed 1, and Overdue 2', async () => {
    await expectSummary(page, { total: 4, pending: 3, completed: 1, overdue: 2 });
  });
});
