import { expect, test } from '@playwright/test';
import { freezeLocalDay, gotoApp, openLoginWithTasks, openSignedInDashboard, signIn, task, tasksFor } from '../../support/storage';
import { addTask, deleteTask, expectRowHidden, expectRowVisible, openEditDialog, toggleTask } from '../../support/ui';

const sampleTasks = tasksFor('FAC-003').slice(0, 4);
const packingTask = task('task-persist-pack-order');
const invoiceTask = task('task-persist-call-vendor');
const editedInvoiceTitle = 'Call vendor about corrected invoice';

async function expectChangedDashboard(page) {
  await expectRowVisible(page, { ...packingTask, status: 'Completed' });
  await expect(page.getByRole('article', { name: packingTask.title }).getByText('Completed', { exact: true })).toBeVisible();
  await expectRowVisible(page, { ...invoiceTask, title: editedInvoiceTitle });
  await expectRowHidden(page, invoiceTask.title);
  await expectRowHidden(page, sampleTasks[0].title);
}

test('First clean sign-in creates the demo sample list', { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page }) => {
  await test.step('Given the browser has no saved task document', async () => {
    await openLoginWithTasks(page, null);
  });

  await test.step('When the visitor signs in with the displayed credentials', async () => {
    await signIn(page);
  });

  await test.step('Then the dashboard shows pending sample tasks', async () => {
    await expectRowVisible(page, sampleTasks[0]);
    await expectRowVisible(page, sampleTasks[1]);
    await expectRowVisible(page, sampleTasks[3]);
  });

  await test.step('And the dashboard shows completed sample tasks', async () => {
    await expectRowVisible(page, sampleTasks[2]);
    await expect(page.getByRole('article', { name: sampleTasks[2].title }).getByText('Completed', { exact: true })).toBeVisible();
  });

  await test.step('And the dashboard shows an overdue sample task', async () => {
    await expect(page.getByRole('article', { name: sampleTasks[0].title }).getByText('Overdue')).toBeVisible();
  });
});

test('Task changes persist through refresh, re-entry, and same-profile restart', { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page, context }) => {
  await test.step('Given the visitor is signed in with saved tasks', async () => {
    await openSignedInDashboard(page, [packingTask, invoiceTask, sampleTasks[0]]);
  });

  await test.step('When the visitor adds a new packing task', async () => {
    await addTask(page, {
      title: 'Pack return box',
      description: 'Set aside labels and packing tape.',
      due: '2025-04-11',
      priority: 'High',
    });
  });

  await test.step('And the visitor edits an invoice task title', async () => {
    const dialog = await openEditDialog(page, invoiceTask.title);
    await dialog.getByLabel('Title').fill(editedInvoiceTitle);
    await dialog.getByRole('button', { name: 'Save changes' }).click();
  });

  await test.step('And the visitor marks the packing task Completed', async () => {
    await toggleTask(page, packingTask.title, 'Completed');
  });

  await test.step('And the visitor deletes one saved task', async () => {
    await deleteTask(page, sampleTasks[0].title);
  });

  await test.step('Then those task changes are shown on the dashboard', async () => {
    await expectChangedDashboard(page);
    await expectRowVisible(page, { ...packingTask, title: 'Pack return box' });
  });

  await test.step('When the tab is refreshed', async () => {
    await page.reload();
  });

  await test.step('Then those task changes are still shown', async () => {
    await expectChangedDashboard(page);
    await expectRowVisible(page, { ...packingTask, title: 'Pack return box' });
  });

  await test.step('When the visitor signs out and signs in again', async () => {
    await page.getByRole('button', { name: 'Sign out' }).click();
    await signIn(page);
  });

  await test.step('Then those task changes are still shown', async () => {
    await expectChangedDashboard(page);
    await expectRowVisible(page, { ...packingTask, title: 'Pack return box' });
  });

  let restartedPage = page;
  await test.step('When the same browser profile is restarted and the visitor signs in again', async () => {
    await page.close();
    restartedPage = await context.newPage();
    await freezeLocalDay(restartedPage);
    await gotoApp(restartedPage);
    await signIn(restartedPage);
  });

  await test.step('Then those task changes are still shown', async () => {
    await expectChangedDashboard(restartedPage);
    await expectRowVisible(restartedPage, { ...packingTask, title: 'Pack return box' });
  });
});

test('A deliberately empty saved list stays empty after sign-in', { tag: ['@FEAT-001', '@FAC-003'] }, async ({ page }) => {
  await test.step('Given the browser has a saved empty task list', async () => {
    await openLoginWithTasks(page, []);
  });

  await test.step('When the visitor signs in with the displayed credentials', async () => {
    await signIn(page);
  });

  await test.step('Then the dashboard shows no tasks yet', async () => {
    await expect(page.getByRole('heading', { name: 'No tasks yet' })).toBeVisible();
  });

  await test.step('And sample tasks are not created', async () => {
    for (const sampleTask of sampleTasks) {
      await expectRowHidden(page, sampleTask.title);
    }
  });
});
