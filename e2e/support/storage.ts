import { expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export type TaskStatus = 'Pending' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export type SeedTask = {
  id: string;
  title: string;
  description: string;
  due: string;
  priority: TaskPriority;
  status: TaskStatus;
};

type SeedFile = {
  clock: {
    localTestDay: string;
    nextLocalDay: string;
  };
  publicCredentials: {
    email: string;
    password: string;
  };
  invalidInputs: {
    signIn: {
      email: string;
      password: string;
    };
    blankTitle: string;
    invalidDueDate: string;
    mixedCaseTitleSearch: string;
    descriptionOnlySearch: string;
    noMatchSearch: string;
  };
  tasks: SeedTask[];
  scenarios: Record<string, string[]>;
};

export const TASKS_KEY = 'todo-list-tracker.v1.tasks';
export const SESSION_KEY = 'todo-list-tracker.v1.signed-in';
const SEED_SENTINEL_KEY = 'todo-list-tracker.e2e.seeded';
export const seedPath = path.resolve(__dirname, '../fixtures/feat-001-demo-to-do-list-tracker.seed.json');
export const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8')) as SeedFile;

export const credentials = seed.publicCredentials;
export const invalidInputs = seed.invalidInputs;
export const localTestDay = seed.clock.localTestDay;
export const nextLocalDay = seed.clock.nextLocalDay;

const taskById = new Map(seed.tasks.map((task) => [task.id, task]));

export function task(id: string): SeedTask {
  const found = taskById.get(id);
  if (found === undefined) {
    throw new Error(`Seed task not found: ${id}`);
  }
  return { ...found };
}

export function tasksFor(facId: string): SeedTask[] {
  return (seed.scenarios[facId] ?? []).map(task);
}

export async function freezeLocalDay(page: Page, day = localTestDay): Promise<void> {
  await page.addInitScript((isoDay) => {
    window.__setE2ELocalDay = (nextIsoDay: string) => {
      const fixedNow = new Date(`${nextIsoDay}T12:00:00`);
      const RealDate = Date;
      const MockDate = class extends RealDate {
        constructor(...args: any[]) {
          if (args.length === 0) {
            super(fixedNow.getTime());
          } else {
            super(...args);
          }
        }

        static now() {
          return fixedNow.getTime();
        }
      };

      MockDate.UTC = RealDate.UTC;
      MockDate.parse = RealDate.parse;
      globalThis.Date = MockDate as DateConstructor;
    };

    window.__setE2ELocalDay(isoDay);
  }, day);
}

export async function setLocalDay(page: Page, day: string): Promise<void> {
  await page.evaluate((isoDay) => {
    window.__setE2ELocalDay(isoDay);
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
  }, day);
}

declare global {
  interface Window {
    __setE2ELocalDay: (day: string) => void;
    __e2eOriginalLocalStorageGetItem?: Storage['getItem'];
  }
}

export async function seedBrowserStorage(
  page: Page,
  tasks: SeedTask[] | null,
  options: { signedIn?: boolean; corruptDocument?: boolean } = {},
): Promise<void> {
  await page.addInitScript(({ storageKey, sessionKey, sentinelKey, seededTasks, signedIn, corruptDocument }) => {
    if (localStorage.getItem(sentinelKey) === 'yes') {
      return;
    }

    localStorage.clear();
    sessionStorage.clear();

    if (corruptDocument) {
      localStorage.setItem(storageKey, '{not readable task json');
    } else if (seededTasks !== null) {
      localStorage.setItem(storageKey, JSON.stringify(seededTasks));
    }

    if (signedIn) {
      sessionStorage.setItem(sessionKey, 'yes');
    }

    localStorage.setItem(sentinelKey, 'yes');
  }, {
    storageKey: TASKS_KEY,
    sessionKey: SESSION_KEY,
    sentinelKey: SEED_SENTINEL_KEY,
    seededTasks: tasks,
    signedIn: options.signedIn ?? false,
    corruptDocument: options.corruptDocument ?? false,
  });
}

export async function blockTaskReads(page: Page): Promise<void> {
  await page.addInitScript((storageKey) => {
    const originalGetItem = Storage.prototype.getItem;
    window.__e2eOriginalLocalStorageGetItem = originalGetItem;
    Storage.prototype.getItem = function getItem(key: string) {
      if (this === localStorage && key === storageKey) {
        throw new Error('Storage read failed for test');
      }
      return originalGetItem.call(this, key);
    };
  }, TASKS_KEY);
}

export async function rejectTaskWrites(page: Page): Promise<void> {
  const installWriteRejection = (storageKey: string) => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(key: string, value: string) {
      if (this === localStorage && key === storageKey) {
        throw new Error('Storage write failed for test');
      }
      return originalSetItem.call(this, key, value);
    };
  };

  await page.addInitScript(installWriteRejection, TASKS_KEY);
  await page.evaluate(installWriteRejection, TASKS_KEY);
}

export async function gotoApp(page: Page, hash = '/'): Promise<void> {
  await page.goto(hash);
}

export async function signIn(page: Page): Promise<void> {
  await page.getByLabel('Email').fill(credentials.email);
  await page.getByLabel('Password').fill(credentials.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function openSignedInDashboard(page: Page, seededTasks: SeedTask[] | null): Promise<void> {
  await freezeLocalDay(page);
  await seedBrowserStorage(page, seededTasks, { signedIn: true });
  await gotoApp(page);
  await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toBeVisible();
}

export async function openLoginWithTasks(page: Page, seededTasks: SeedTask[] | null): Promise<void> {
  await freezeLocalDay(page);
  await seedBrowserStorage(page, seededTasks);
  await gotoApp(page);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
}

export async function expectStoredTasks(page: Page, expectedTasks: SeedTask[]): Promise<void> {
  await expect.poll(async () => page.evaluate((storageKey) => localStorage.getItem(storageKey), TASKS_KEY))
    .toBe(JSON.stringify(expectedTasks));
}

export async function readStoredTasks(page: Page): Promise<SeedTask[]> {
  return page.evaluate((storageKey) => JSON.parse(localStorage.getItem(storageKey) ?? '[]'), TASKS_KEY);
}
