import { expect, type Locator, type Page } from '@playwright/test';
import { type SeedTask } from './storage';

export function rowFor(page: Page, title: string): Locator {
  return page.getByRole('article', { name: title });
}

export async function expectRowVisible(page: Page, task: SeedTask): Promise<void> {
  const row = rowFor(page, task.title);
  await expect(row).toBeVisible();
}

export async function expectRowHidden(page: Page, title: string): Promise<void> {
  await expect(rowFor(page, title)).toHaveCount(0);
}

export async function expectTaskDetails(page: Page, task: SeedTask): Promise<void> {
  const row = rowFor(page, task.title);
  await expect(row).toBeVisible();
  if (task.description === '') {
    await expect(row.getByText(task.description, { exact: true })).toHaveCount(0);
  } else {
    await expect(row.getByText(task.description)).toBeVisible();
  }
  await expect(row.getByText(task.status, { exact: true })).toBeVisible();
  await expect(row.getByText(`${task.priority} priority`)).toBeVisible();
  if (task.due === '') {
    await expect(row.getByText('No due date')).toBeVisible();
  } else {
    await expect(row.locator(`time[datetime="${task.due}"]`)).toBeVisible();
  }
}

export async function expectSummary(
  page: Page,
  counts: { total: number; pending: number; completed: number; overdue: number },
): Promise<void> {
  await expect(page.getByLabel('Task summary counts')).toContainText(String(counts.total));
  await expect(summaryCard(page, 'Total tasks')).toContainText(String(counts.total));
  await expect(summaryCard(page, 'Pending tasks')).toContainText(String(counts.pending));
  await expect(summaryCard(page, 'Completed tasks')).toContainText(String(counts.completed));
  await expect(summaryCard(page, 'Overdue tasks')).toContainText(String(counts.overdue));
}

function summaryCard(page: Page, label: string): Locator {
  return page.locator('.summary-card').filter({ hasText: label });
}

export async function addTask(
  page: Page,
  fields: Partial<Pick<SeedTask, 'title' | 'description' | 'due' | 'priority'>>,
): Promise<void> {
  await page.getByRole('button', { name: 'Add task' }).first().click();
  await page.getByRole('dialog', { name: 'Add task' }).getByLabel('Title').fill(fields.title ?? '');
  if (fields.description !== undefined) {
    await page.getByRole('dialog', { name: 'Add task' }).getByLabel('Description').fill(fields.description);
  }
  if (fields.due !== undefined) {
    await page.getByRole('dialog', { name: 'Add task' }).getByLabel('Due date').fill(fields.due);
  }
  if (fields.priority !== undefined) {
    await page.getByRole('dialog', { name: 'Add task' }).getByLabel('Priority').selectOption(fields.priority);
  }
  await page.getByRole('dialog', { name: 'Add task' }).getByRole('button', { name: 'Add task' }).click();
}

export async function openEditDialog(page: Page, title: string): Promise<Locator> {
  await rowFor(page, title).getByRole('button', { name: `Edit ${title}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit task' });
  await expect(dialog).toBeVisible();
  return dialog;
}

export async function deleteTask(page: Page, title: string, confirm = true): Promise<void> {
  await rowFor(page, title).getByRole('button', { name: `Delete ${title}` }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete task?' });
  await expect(dialog).toBeVisible();
  if (confirm) {
    await dialog.getByRole('button', { name: 'Delete task' }).click();
  } else {
    await dialog.getByRole('button', { name: 'Cancel' }).click();
  }
}

export async function toggleTask(page: Page, title: string, nextStatus: 'Pending' | 'Completed'): Promise<void> {
  await rowFor(page, title).getByRole('button', { name: `Mark ${title} as ${nextStatus}` }).click();
}

export async function filterStatus(page: Page, status: 'All' | 'Pending' | 'Completed'): Promise<void> {
  const label = status === 'All' ? 'All Tasks' : `${status} Tasks`;
  await page.getByLabel('Filter by status').selectOption({ label });
}

export async function searchTasks(page: Page, query: string): Promise<void> {
  await page.getByLabel('Search tasks').fill(query);
}
