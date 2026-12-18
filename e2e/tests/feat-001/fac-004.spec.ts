import { expect, test } from '@playwright/test';
import { invalidInputs, openSignedInDashboard, task } from '../../support/storage';
import { addTask, expectRowVisible, openEditDialog, rowFor } from '../../support/ui';

const titleOnlyTask = task('task-form-title-only');
const weekendTask = task('task-form-editable-plan');

test('A title-only task saves with default fields', { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with no saved tasks', async () => {
    await openSignedInDashboard(page, []);
  });

  await test.step('When the visitor adds a task with only the title "Sweep entryway"', async () => {
    await addTask(page, { title: titleOnlyTask.title });
  });

  await test.step('Then the new task is saved as Medium priority', async () => {
    await expect(rowFor(page, titleOnlyTask.title).getByText('Medium priority')).toBeVisible();
  });

  await test.step('And the new task is Pending', async () => {
    await expect(rowFor(page, titleOnlyTask.title).getByText('Pending', { exact: true })).toBeVisible();
  });

  await test.step('And the new task has no description', async () => {
    await expect(rowFor(page, titleOnlyTask.title).getByText(titleOnlyTask.description, { exact: true })).toHaveCount(0);
  });

  await test.step('And the new task has no due date', async () => {
    await expect(rowFor(page, titleOnlyTask.title).getByText('No due date')).toBeVisible();
  });
});

test('Title and due date corrections block invalid saves', { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with no saved tasks', async () => {
    await openSignedInDashboard(page, []);
  });

  await test.step('When the visitor tries to save a task with a blank title', async () => {
    await page.getByRole('button', { name: 'Add task' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Add task' });
    await dialog.getByLabel('Title').fill(invalidInputs.blankTitle);
    await dialog.getByRole('button', { name: 'Add task' }).click();
  });

  await test.step('Then the task is not saved', async () => {
    await expect(page.getByLabel('Saved tasks')).toHaveCount(0);
  });

  await test.step('And a title correction is shown', async () => {
    await expect(page.getByText('Enter a task title.')).toBeVisible();
  });

  await test.step('When the visitor tries to save a task with an impossible due date', async () => {
    const dialog = page.getByRole('dialog', { name: 'Add task' });
    await dialog.getByLabel('Title').fill('Date correction task');
    await dialog.getByLabel('Due date').pressSequentially('02302025');
    await dialog.getByRole('button', { name: 'Add task' }).click();
  });

  await test.step('Then the task is not saved', async () => {
    await expect(rowFor(page, 'Date correction task')).toHaveCount(0);
  });

  await test.step('And a due date correction is shown', async () => {
    await expect(page.getByText('Enter a real date or leave the field empty.')).toBeVisible();
  });
});

test('Editing opens saved values and can clear optional fields', { tag: ['@FEAT-001', '@FAC-004'] }, async ({ page }) => {
  await test.step('Given the visitor is signed in with a saved weekend planning task', async () => {
    await openSignedInDashboard(page, [weekendTask]);
  });

  let dialog;
  await test.step('When the visitor edits the weekend planning task', async () => {
    dialog = await openEditDialog(page, weekendTask.title);
  });

  await test.step('Then the edit form opens with its saved title, description, due date, priority, and status', async () => {
    await expect(dialog.getByLabel('Title')).toHaveValue(weekendTask.title);
    await expect(dialog.getByLabel('Description')).toHaveValue(weekendTask.description);
    await expect(dialog.getByLabel('Due date')).toHaveValue(weekendTask.due);
    await expect(dialog.getByLabel('Priority')).toHaveValue(weekendTask.priority);
    await expect(rowFor(page, weekendTask.title).getByText(weekendTask.status, { exact: true })).toBeVisible();
  });

  await test.step('When the visitor clears the description and due date and saves', async () => {
    await dialog.getByLabel('Description').fill('');
    await dialog.getByLabel('Due date').fill('');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
  });

  await test.step('Then the weekend planning task remains in the list', async () => {
    await expectRowVisible(page, weekendTask);
  });

  await test.step('And the task has no description', async () => {
    await expect(rowFor(page, weekendTask.title).getByText(weekendTask.description)).toHaveCount(0);
  });

  await test.step('And the task has no due date', async () => {
    await expect(rowFor(page, weekendTask.title).getByText('No due date')).toBeVisible();
  });

  await test.step('And no additional task is created', async () => {
    await expect(page.getByText('Showing 1 of 1 tasks')).toBeVisible();
  });
});
