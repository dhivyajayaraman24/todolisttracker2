import { expect, test } from '@playwright/test';
import { invalidInputs, openSignedInDashboard, task } from '../../support/storage';
import { expectRowHidden, expectRowVisible, filterStatus, searchTasks } from '../../support/ui';

const alphaPending = task('task-filter-alpha-pending');
const alphaCompleted = task('task-filter-alpha-completed');
const descriptionOnly = task('task-filter-description-only');
const betaPending = task('task-filter-beta-pending');

test('Status filters show only their matching tasks', { tag: ['@FEAT-001', '@FAC-007'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with mixed pending and completed tasks', async () => {
    await openSignedInDashboard(page, [alphaPending, alphaCompleted, betaPending]);
  });

  await test.step('When the visitor views all tasks', async () => {
    await filterStatus(page, 'All');
  });

  await test.step('Then pending and completed tasks are shown', async () => {
    await expectRowVisible(page, alphaPending);
    await expectRowVisible(page, alphaCompleted);
  });

  await test.step('When the visitor filters to Pending', async () => {
    await filterStatus(page, 'Pending');
  });

  await test.step('Then only pending tasks are shown', async () => {
    await expectRowVisible(page, alphaPending);
    await expectRowVisible(page, betaPending);
    await expectRowHidden(page, alphaCompleted.title);
  });

  await test.step('When the visitor filters to Completed', async () => {
    await filterStatus(page, 'Completed');
  });

  await test.step('Then only completed tasks are shown', async () => {
    await expectRowVisible(page, alphaCompleted);
    await expectRowHidden(page, alphaPending.title);
    await expectRowHidden(page, betaPending.title);
  });
});

test('Mixed-case title search is limited to the chosen filter', { tag: ['@FEAT-001', '@FAC-007'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with mixed pending and completed Alpha tasks', async () => {
    await openSignedInDashboard(page, [alphaPending, alphaCompleted, betaPending]);
  });

  await test.step('When the visitor filters to Pending', async () => {
    await filterStatus(page, 'Pending');
  });

  await test.step('And the visitor searches for "ALpHa"', async () => {
    await searchTasks(page, invalidInputs.mixedCaseTitleSearch);
  });

  await test.step('Then only the pending task with Alpha in the title is shown', async () => {
    await expectRowVisible(page, alphaPending);
    await expectRowHidden(page, alphaCompleted.title);
    await expectRowHidden(page, betaPending.title);
  });

  await test.step('When the visitor filters to Completed without changing the search', async () => {
    await filterStatus(page, 'Completed');
    await expect(page.getByLabel('Search tasks')).toHaveValue(invalidInputs.mixedCaseTitleSearch);
  });

  await test.step('Then only the completed task with Alpha in the title is shown', async () => {
    await expectRowVisible(page, alphaCompleted);
    await expectRowHidden(page, alphaPending.title);
    await expectRowHidden(page, betaPending.title);
  });
});

test('Description-only text does not match search', { tag: ['@FEAT-001', '@FAC-007'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a task whose description contains "inside-description-only"', async () => {
    await openSignedInDashboard(page, [descriptionOnly]);
  });

  await test.step('When the visitor searches for "inside-description-only"', async () => {
    await searchTasks(page, invalidInputs.descriptionOnlySearch);
  });

  await test.step('Then no matching tasks are shown', async () => {
    await expect(page.getByRole('heading', { name: 'No matching tasks' })).toBeVisible();
    await expectRowHidden(page, descriptionOnly.title);
  });
});

test('Clearing search restores results for the same filter', { tag: ['@FEAT-001', '@FAC-007'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with mixed pending and completed tasks', async () => {
    await openSignedInDashboard(page, [alphaPending, alphaCompleted, betaPending]);
  });

  await test.step('When the visitor filters to Pending', async () => {
    await filterStatus(page, 'Pending');
  });

  await test.step('And the visitor searches for "no matching errands"', async () => {
    await searchTasks(page, invalidInputs.noMatchSearch);
  });

  await test.step('Then no matching tasks are shown', async () => {
    await expect(page.getByRole('heading', { name: 'No matching tasks' })).toBeVisible();
  });

  await test.step('When the visitor clears the search', async () => {
    await page.getByRole('button', { name: 'Clear search' }).click();
  });

  await test.step('Then the pending tasks are shown again', async () => {
    await expectRowVisible(page, alphaPending);
    await expectRowVisible(page, betaPending);
    await expectRowHidden(page, alphaCompleted.title);
  });

  await test.step('And no task has been edited', async () => {
    await expect(page.getByLabel('Search tasks')).toHaveValue('');
    await expect(page.getByText('Showing 2 of 3 tasks')).toBeVisible();
  });
});
