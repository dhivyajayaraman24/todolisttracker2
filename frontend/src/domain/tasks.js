import { isValidLocalDate } from './localDay.js';

export const TASK_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);
export const TASK_STATUSES = Object.freeze(['Pending', 'Completed']);
export const DEFAULT_TASK_PRIORITY = 'Medium';
export const DEFAULT_TASK_STATUS = 'Pending';

const isPlainObject = (value) => (
  typeof value === 'object'
  && value !== null
  && !Array.isArray(value)
);

const makeError = (code, message) => ({
  code,
  message,
});

const TASK_RECORD_KEYS = Object.freeze([
  'description',
  'due',
  'id',
  'priority',
  'status',
  'title',
]);

const hasExactTaskRecordKeys = (record) => {
  const recordKeys = Object.keys(record).sort();

  return (
    recordKeys.length === TASK_RECORD_KEYS.length
    && recordKeys.every((key, index) => key === TASK_RECORD_KEYS[index])
  );
};

const trimOptionalString = (value) => {
  if (value === undefined || value === null) {
    return '';
  }

  if (typeof value !== 'string') {
    return null;
  }

  return value.trim();
};

const hasDuplicateIds = (tasks) => {
  const ids = new Set();

  return tasks.some((task) => {
    if (ids.has(task.id)) {
      return true;
    }

    ids.add(task.id);
    return false;
  });
};

const validateTaskFields = (input, defaults = {}) => {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      error: makeError('invalid-task-shape', 'Expected a task object.'),
    };
  }

  const title = trimOptionalString(input.title ?? defaults.title);
  const description = trimOptionalString(input.description ?? defaults.description);
  const due = trimOptionalString(input.due ?? defaults.due);
  const priority = input.priority ?? defaults.priority ?? DEFAULT_TASK_PRIORITY;
  const status = input.status ?? defaults.status ?? DEFAULT_TASK_STATUS;

  if (typeof title !== 'string' || title === '') {
    return {
      ok: false,
      error: makeError('blank-title', 'Task title is required.'),
    };
  }

  if (description === null) {
    return {
      ok: false,
      error: makeError('invalid-description', 'Task description must be a string.'),
    };
  }

  if (due === null || (due !== '' && !isValidLocalDate(due))) {
    return {
      ok: false,
      error: makeError('invalid-due', 'Task due date must be empty or a real YYYY-MM-DD date.'),
    };
  }

  if (!TASK_PRIORITIES.includes(priority)) {
    return {
      ok: false,
      error: makeError('invalid-priority', 'Task priority must be Low, Medium or High.'),
    };
  }

  if (!TASK_STATUSES.includes(status)) {
    return {
      ok: false,
      error: makeError('invalid-status', 'Task status must be Pending or Completed.'),
    };
  }

  return {
    ok: true,
    fields: {
      title,
      description,
      due,
      priority,
      status,
    },
  };
};

const randomHex = (byteCount) => {
  const browserCrypto = globalThis.crypto;
  const bytes = new Uint8Array(byteCount);

  if (browserCrypto?.getRandomValues) {
    browserCrypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export function generateTaskId() {
  const browserCrypto = globalThis.crypto;
  if (browserCrypto?.randomUUID) {
    return `task-${browserCrypto.randomUUID()}`;
  }

  return `task-${Date.now().toString(36)}-${randomHex(16)}`;
}

const createUniqueTaskId = (existingTasks, idFactory) => {
  const existingIds = new Set(existingTasks.map((task) => task.id));

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const id = idFactory();
    if (typeof id === 'string' && id.trim() !== '' && !existingIds.has(id)) {
      return {
        ok: true,
        id,
      };
    }
  }

  return {
    ok: false,
    error: makeError('id-generation-failed', 'Could not create a unique task ID.'),
  };
};

export function validateTaskRecord(record) {
  if (!isPlainObject(record) || typeof record.id !== 'string' || record.id.trim() === '') {
    return {
      ok: false,
      error: makeError('invalid-id', 'Task ID must be a nonblank string.'),
    };
  }

  if (!hasExactTaskRecordKeys(record)) {
    return {
      ok: false,
      error: makeError('invalid-task-shape', 'Task records must use the exact task fields.'),
    };
  }

  const validatedFields = validateTaskFields(record);
  if (!validatedFields.ok) {
    return validatedFields;
  }

  return {
    ok: true,
    task: {
      id: record.id,
      ...validatedFields.fields,
    },
  };
}

export function validateTaskList(records) {
  if (!Array.isArray(records)) {
    return {
      ok: false,
      error: makeError('invalid-document-shape', 'Expected a JSON array of tasks.'),
    };
  }

  const tasks = [];
  for (const record of records) {
    const validatedTask = validateTaskRecord(record);
    if (!validatedTask.ok) {
      return validatedTask;
    }

    tasks.push(validatedTask.task);
  }

  if (hasDuplicateIds(tasks)) {
    return {
      ok: false,
      error: makeError('duplicate-id', 'Task IDs must be unique.'),
    };
  }

  return {
    ok: true,
    tasks,
  };
}

export function createTask(tasks, input, options = {}) {
  const validatedTasks = validateTaskList(tasks);
  if (!validatedTasks.ok) {
    return validatedTasks;
  }

  const validatedFields = validateTaskFields(input);
  if (!validatedFields.ok) {
    return validatedFields;
  }

  const idResult = createUniqueTaskId(
    validatedTasks.tasks,
    options.idFactory ?? generateTaskId,
  );
  if (!idResult.ok) {
    return idResult;
  }

  const task = {
    id: idResult.id,
    ...validatedFields.fields,
  };

  return {
    ok: true,
    task,
    tasks: [task, ...validatedTasks.tasks],
  };
}

export function editTask(tasks, taskId, input) {
  const validatedTasks = validateTaskList(tasks);
  if (!validatedTasks.ok) {
    return validatedTasks;
  }

  const targetTask = validatedTasks.tasks.find((task) => task.id === taskId);
  if (targetTask === undefined) {
    return {
      ok: false,
      error: makeError('missing-task', 'No task exists for the requested ID.'),
    };
  }

  const validatedFields = validateTaskFields(input, {
    title: targetTask.title,
    description: targetTask.description,
    due: targetTask.due,
    priority: targetTask.priority,
    status: targetTask.status,
  });
  if (!validatedFields.ok) {
    return validatedFields;
  }

  const updatedTask = {
    id: targetTask.id,
    ...validatedFields.fields,
    status: targetTask.status,
  };

  return {
    ok: true,
    task: updatedTask,
    tasks: validatedTasks.tasks.map((task) => (
      task.id === taskId ? updatedTask : task
    )),
  };
}

export function toggleTaskStatus(tasks, taskId) {
  const validatedTasks = validateTaskList(tasks);
  if (!validatedTasks.ok) {
    return validatedTasks;
  }

  const targetTask = validatedTasks.tasks.find((task) => task.id === taskId);
  if (targetTask === undefined) {
    return {
      ok: false,
      error: makeError('missing-task', 'No task exists for the requested ID.'),
    };
  }

  const updatedTask = {
    ...targetTask,
    status: targetTask.status === 'Pending' ? 'Completed' : 'Pending',
  };

  return {
    ok: true,
    task: updatedTask,
    tasks: validatedTasks.tasks.map((task) => (
      task.id === taskId ? updatedTask : task
    )),
  };
}

export function deleteTask(tasks, taskId) {
  const validatedTasks = validateTaskList(tasks);
  if (!validatedTasks.ok) {
    return validatedTasks;
  }

  if (!validatedTasks.tasks.some((task) => task.id === taskId)) {
    return {
      ok: false,
      error: makeError('missing-task', 'No task exists for the requested ID.'),
    };
  }

  return {
    ok: true,
    tasks: validatedTasks.tasks.filter((task) => task.id !== taskId),
  };
}

export function filterTasks(tasks, filters = {}) {
  const status = filters.status ?? 'All';
  const titleQuery = (filters.title ?? filters.query ?? '').trim().toLocaleLowerCase();

  return tasks.filter((task) => {
    const matchesStatus = status === 'All' || task.status === status;
    const matchesTitle = task.title.toLocaleLowerCase().includes(titleQuery);

    return matchesStatus && matchesTitle;
  });
}

export function getOverdueTasks(tasks, today) {
  if (!isValidLocalDate(today)) {
    return {
      ok: false,
      error: makeError('invalid-today', 'Today must be a real YYYY-MM-DD date.'),
    };
  }

  return {
    ok: true,
    tasks: tasks.filter((task) => (
      task.status === 'Pending'
      && task.due !== ''
      && task.due < today
    )),
  };
}

export function summarizeTasks(tasks, today) {
  const overdueTasks = getOverdueTasks(tasks, today);
  if (!overdueTasks.ok) {
    return overdueTasks;
  }

  return {
    ok: true,
    summary: {
      total: tasks.length,
      pending: tasks.filter((task) => task.status === 'Pending').length,
      completed: tasks.filter((task) => task.status === 'Completed').length,
      overdue: overdueTasks.tasks.length,
    },
  };
}
