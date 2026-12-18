import { vi } from 'vitest';
import {
  TASKS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  clearSession,
  initializeTasksAfterValidSignIn,
  readSession,
  readTasks,
  saveTasks,
  writeSession,
} from './browserStorage.js';

const createStorage = (initialValues = {}) => {
  const values = new Map(Object.entries(initialValues));

  return {
    getItem: vi.fn((key) => (values.has(key) ? values.get(key) : null)),
    removeItem: vi.fn((key) => {
      values.delete(key);
    }),
    setItem: vi.fn((key, value) => {
      values.set(key, value);
    }),
    values,
  };
};

test('initializes sample tasks only when the tasks document is missing', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-004.
  // Verifies only absent localStorage data is eligible for first-run initialization.
  const missingStorage = createStorage();
  const initialized = initializeTasksAfterValidSignIn('2026-12-18', missingStorage);

  expect(initialized).toMatchObject({
    ok: true,
    status: 'initialized',
  });
  expect(initialized.tasks.map((task) => task.id)).toEqual([
    'sample-supplies',
    'sample-checklist',
    'sample-receipts',
    'sample-labels',
  ]);
  expect(initialized.tasks.map((task) => task.due)).toEqual([
    '2026-12-16',
    '2026-12-18',
    '2026-12-15',
    '',
  ]);

  const emptyStorage = createStorage({
    [TASKS_STORAGE_KEY]: '[]',
  });
  const existing = initializeTasksAfterValidSignIn('2026-12-18', emptyStorage);

  expect(existing).toEqual({
    ok: true,
    status: 'existing',
    tasks: [],
  });
  expect(emptyStorage.setItem).not.toHaveBeenCalled();

  expect(initializeTasksAfterValidSignIn('not-a-date', createStorage())).toMatchObject({
    ok: false,
    status: 'rejected',
    error: {
      code: 'invalid-today',
    },
  });
});

test('invalid or unreadable task documents are not treated as missing', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-004.
  // Verifies corrupt JSON and unreadable storage fail distinctly without overwriting raw data.
  const corruptStorage = createStorage({
    [TASKS_STORAGE_KEY]: '{not-json',
  });
  const corruptRead = readTasks(corruptStorage);

  expect(corruptRead).toMatchObject({
    ok: false,
    status: 'corrupt',
    error: {
      code: 'invalid-json',
    },
  });
  expect(corruptStorage.values.get(TASKS_STORAGE_KEY)).toBe('{not-json');

  const unreadableStorage = {
    getItem: vi.fn(() => {
      throw new Error('blocked');
    }),
  };
  const unreadableInit = initializeTasksAfterValidSignIn('2026-12-18', unreadableStorage);

  expect(unreadableInit).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-read-failed',
    },
  });

  const wrongShapeStorage = createStorage({
    [TASKS_STORAGE_KEY]: JSON.stringify({ tasks: [] }),
  });

  expect(readTasks(wrongShapeStorage)).toMatchObject({
    ok: false,
    status: 'corrupt',
    error: {
      code: 'invalid-document-shape',
    },
  });
});

test('storage commits and failures return distinguishable outcomes', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-004.
  // Verifies successful writes and failed writes expose typed outcomes.
  const task = {
    id: 'saved-task',
    title: 'Saved',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  };
  const writableStorage = createStorage();
  const savedTasks = saveTasks([task], writableStorage);

  expect(savedTasks).toMatchObject({
    ok: true,
    status: 'saved',
    tasks: [task],
  });
  expect(JSON.parse(writableStorage.values.get(TASKS_STORAGE_KEY))).toEqual([task]);

  const failingStorage = {
    setItem: vi.fn(() => {
      throw new Error('quota');
    }),
  };

  expect(saveTasks([task], failingStorage)).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-write-failed',
    },
  });

  expect(saveTasks([{ ...task, title: '' }], writableStorage)).toMatchObject({
    ok: false,
    status: 'rejected',
    error: {
      code: 'blank-title',
    },
  });

  expect(saveTasks([task], {})).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-unavailable',
    },
  });
});

test('session storage uses only the exact signed-in marker', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-004.
  // Verifies session reads distinguish absence, exact success, and invalid markers.
  const storage = createStorage();

  expect(readSession(storage)).toMatchObject({
    ok: true,
    status: 'absent',
    signedIn: false,
  });
  expect(writeSession(storage)).toEqual({
    ok: true,
    status: 'saved',
  });
  expect(readSession(storage)).toMatchObject({
    ok: true,
    status: 'active',
    signedIn: true,
  });

  storage.values.set(SESSION_STORAGE_KEY, 'true');
  expect(readSession(storage)).toMatchObject({
    ok: false,
    status: 'corrupt',
    signedIn: false,
  });
});

test('session storage failures are typed for reads, writes and clears', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-004.
  // Verifies session storage access wraps property failures and removal failures.
  const storage = createStorage({
    [SESSION_STORAGE_KEY]: 'yes',
  });

  expect(clearSession(storage)).toEqual({
    ok: true,
    status: 'cleared',
  });
  expect(storage.values.has(SESSION_STORAGE_KEY)).toBe(false);

  expect(readSession({})).toMatchObject({
    ok: false,
    status: 'failed',
    signedIn: false,
    error: {
      code: 'storage-unavailable',
    },
  });
  expect(writeSession({})).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-unavailable',
    },
  });
  expect(clearSession({})).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-unavailable',
    },
  });

  const throwingRemoveStorage = {
    removeItem: vi.fn(() => {
      throw new Error('blocked');
    }),
  };

  expect(clearSession(throwingRemoveStorage)).toMatchObject({
    ok: false,
    status: 'failed',
    error: {
      code: 'storage-remove-failed',
    },
  });
});

test('explicit empty arrays persist and corrupt documents are never overwritten', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
  // Verifies [] is committed data and malformed/wrong-shape/duplicate-ID data is preserved.
  const emptyStorage = createStorage({
    [TASKS_STORAGE_KEY]: '[]',
  });
  const malformedStorage = createStorage({
    [TASKS_STORAGE_KEY]: '{broken',
  });
  const wrongShapeStorage = createStorage({
    [TASKS_STORAGE_KEY]: JSON.stringify({ tasks: [] }),
  });
  const duplicateIdTask = {
    id: 'duplicate',
    title: 'Duplicate',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  };
  const duplicateStorage = createStorage({
    [TASKS_STORAGE_KEY]: JSON.stringify([duplicateIdTask, duplicateIdTask]),
  });

  expect(initializeTasksAfterValidSignIn('2026-12-18', emptyStorage)).toEqual({
    ok: true,
    status: 'existing',
    tasks: [],
  });
  expect(emptyStorage.values.get(TASKS_STORAGE_KEY)).toBe('[]');
  expect(malformedStorage.values.get(TASKS_STORAGE_KEY)).toBe('{broken');

  expect(initializeTasksAfterValidSignIn('2026-12-18', malformedStorage)).toMatchObject({
    ok: false,
    status: 'corrupt',
    error: { code: 'invalid-json' },
  });
  expect(initializeTasksAfterValidSignIn('2026-12-18', wrongShapeStorage)).toMatchObject({
    ok: false,
    status: 'corrupt',
    error: { code: 'invalid-document-shape' },
  });
  expect(initializeTasksAfterValidSignIn('2026-12-18', duplicateStorage)).toMatchObject({
    ok: false,
    status: 'corrupt',
    error: { code: 'duplicate-id' },
  });
  expect(wrongShapeStorage.values.get(TASKS_STORAGE_KEY)).toBe(JSON.stringify({ tasks: [] }));
  expect(duplicateStorage.values.get(TASKS_STORAGE_KEY)).toBe(
    JSON.stringify([duplicateIdTask, duplicateIdTask]),
  );
});

test('browser storage access failures are explicit without fallback documents', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
  // Verifies unavailable reads and marker access failures do not invent in-memory state.
  const originalLocalStorage = globalThis.localStorage;
  const originalSessionStorage = globalThis.sessionStorage;

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('local storage blocked');
    },
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    get() {
      throw new Error('session storage blocked');
    },
  });

  expect(readTasks()).toMatchObject({
    ok: false,
    status: 'failed',
    error: { code: 'storage-unavailable' },
  });
  expect(initializeTasksAfterValidSignIn('2026-12-18')).toMatchObject({
    ok: false,
    status: 'failed',
    error: { code: 'storage-unavailable' },
  });
  expect(readSession()).toMatchObject({
    ok: false,
    status: 'failed',
    signedIn: false,
    error: { code: 'storage-unavailable' },
  });
  expect(writeSession()).toMatchObject({
    ok: false,
    status: 'failed',
    error: { code: 'storage-unavailable' },
  });
  expect(clearSession()).toMatchObject({
    ok: false,
    status: 'failed',
    error: { code: 'storage-unavailable' },
  });

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: originalLocalStorage,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: originalSessionStorage,
  });
});
