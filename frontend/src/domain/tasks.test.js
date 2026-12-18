import {
  createTask,
  deleteTask,
  editTask,
  filterTasks,
  getOverdueTasks,
  generateTaskId,
  summarizeTasks,
  toggleTaskStatus,
  validateTaskList,
  validateTaskRecord,
} from './tasks.js';

test('valid task operations normalize records and preserve stable IDs', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies valid operations produce the task shape, prepend creates, and keep IDs stable.
  const existingTask = {
    id: 'existing-task',
    title: 'Existing',
    description: '',
    due: '2026-12-17',
    priority: 'Low',
    status: 'Completed',
  };

  const created = createTask([existingTask], {
    title: '  New task  ',
    description: null,
    due: undefined,
  }, {
    idFactory: () => 'new-task',
  });

  expect(created).toMatchObject({
    ok: true,
    task: {
      id: 'new-task',
      title: 'New task',
      description: '',
      due: '',
      priority: 'Medium',
      status: 'Pending',
    },
  });
  expect(created.tasks.map((task) => task.id)).toEqual(['new-task', 'existing-task']);

  const edited = editTask(created.tasks, 'existing-task', {
    title: '  Edited existing  ',
    description: '  still complete  ',
    due: '2026-12-18',
    priority: 'High',
    status: 'Pending',
  });

  expect(edited).toMatchObject({
    ok: true,
    task: {
      id: 'existing-task',
      title: 'Edited existing',
      description: 'still complete',
      due: '2026-12-18',
      priority: 'High',
      status: 'Completed',
    },
  });

  const toggled = toggleTaskStatus(edited.tasks, 'new-task');
  expect(toggled.task).toMatchObject({
    id: 'new-task',
    status: 'Completed',
  });
});

test('invalid task operation inputs are rejected without committing mutations', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies invalid title, priority, date, ID collisions, and missing targets cannot commit.
  const tasks = [{
    id: 'original',
    title: 'Original',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  }];

  expect(createTask(tasks, { title: ' ', priority: 'Medium' }).ok).toBe(false);
  expect(createTask(tasks, { title: 'Bad priority', priority: 'Urgent' }).ok).toBe(false);
  expect(createTask(tasks, { title: 'Bad date', due: '2026-02-29' }).ok).toBe(false);
  expect(createTask(tasks, { title: 'Collision' }, { idFactory: () => 'original' }).ok)
    .toBe(false);
  expect(editTask(tasks, 'missing', { title: 'Nope' }).ok).toBe(false);
  expect(toggleTaskStatus(tasks, 'missing').ok).toBe(false);
  expect(deleteTask(tasks, 'missing').ok).toBe(false);
  expect(tasks).toEqual([{
    id: 'original',
    title: 'Original',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  }]);
});

test('record validation rejects wrong shapes and duplicate stored IDs', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies invalid stored shapes and duplicate IDs are rejected before committing.
  const validRecord = {
    id: 'valid',
    title: 'Valid',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  };

  expect(validateTaskRecord(null)).toMatchObject({
    ok: false,
    error: { code: 'invalid-id' },
  });
  expect(validateTaskRecord({ ...validRecord, extra: true })).toMatchObject({
    ok: false,
    error: { code: 'invalid-task-shape' },
  });
  expect(validateTaskRecord({ ...validRecord, description: 12 })).toMatchObject({
    ok: false,
    error: { code: 'invalid-description' },
  });
  expect(validateTaskRecord({ ...validRecord, status: 'Archived' })).toMatchObject({
    ok: false,
    error: { code: 'invalid-status' },
  });
  expect(validateTaskList('not an array')).toMatchObject({
    ok: false,
    error: { code: 'invalid-document-shape' },
  });
  expect(validateTaskList([validRecord, { ...validRecord }])).toMatchObject({
    ok: false,
    error: { code: 'duplicate-id' },
  });
});

test('delete and filter operations preserve immutable task collections', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies delete-by-ID and combined status/title filtering do not mutate stored tasks.
  const tasks = [
    {
      id: 'one',
      title: 'Order coffee filters',
      description: '',
      due: '',
      priority: 'Medium',
      status: 'Pending',
    },
    {
      id: 'two',
      title: 'File receipts',
      description: '',
      due: '',
      priority: 'Low',
      status: 'Completed',
    },
  ];

  expect(deleteTask(tasks, 'one')).toEqual({
    ok: true,
    tasks: [tasks[1]],
  });
  expect(filterTasks(tasks, { status: 'Completed', title: '  RECEIPTS ' })).toEqual([tasks[1]]);
  expect(filterTasks(tasks, { query: 'coffee' })).toEqual([tasks[0]]);
  expect(tasks).toHaveLength(2);
});

test('ID generation accepts browser UUIDs and falls back to generated entropy', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies generated task IDs remain nonblank and collision-resistant in supported paths.
  const originalCrypto = globalThis.crypto;
  const originalDateNow = Date.now;
  const originalMathRandom = Math.random;

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {
      randomUUID: () => 'fixed-uuid',
    },
  });
  expect(generateTaskId()).toBe('task-fixed-uuid');

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: undefined,
  });
  Date.now = jest.fn(() => 1_700_000_000_000);
  Math.random = jest.fn(() => 0);
  expect(generateTaskId()).toMatch(/^task-[a-z0-9]+-0{32}$/);

  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: originalCrypto,
  });
  Date.now = originalDateNow;
  Math.random = originalMathRandom;
});

test('summary counts only pending dated tasks before injected today as overdue', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-002; AC-003.
  // Verifies derived summary is computed from injected local today and is not stored on tasks.
  const summary = summarizeTasks([
    {
      id: 'overdue',
      title: 'Overdue',
      description: '',
      due: '2026-12-17',
      priority: 'High',
      status: 'Pending',
    },
    {
      id: 'completed-old',
      title: 'Completed old',
      description: '',
      due: '2026-12-16',
      priority: 'Low',
      status: 'Completed',
    },
    {
      id: 'pending-undated',
      title: 'Pending undated',
      description: '',
      due: '',
      priority: 'Medium',
      status: 'Pending',
    },
  ], '2026-12-18');

  expect(summary).toEqual({
    ok: true,
    summary: {
      total: 3,
      pending: 2,
      completed: 1,
      overdue: 1,
    },
  });

  expect(getOverdueTasks([], 'not-a-date')).toMatchObject({
    ok: false,
    error: { code: 'invalid-today' },
  });
  expect(summarizeTasks([], 'not-a-date')).toMatchObject({
    ok: false,
    error: { code: 'invalid-today' },
  });
});
