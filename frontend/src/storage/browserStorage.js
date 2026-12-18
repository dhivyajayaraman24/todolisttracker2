import { createDemoTasks } from '../config/demo.js';
import { isValidLocalDate } from '../domain/localDay.js';
import { validateTaskList } from '../domain/tasks.js';

export const TASKS_STORAGE_KEY = 'todo-list-tracker.v1.tasks';
export const SESSION_STORAGE_KEY = 'todo-list-tracker.v1.signed-in';
export const SESSION_SIGNED_IN_MARKER = 'yes';

const makeStorageError = (code, message, cause) => ({
  code,
  message,
  cause,
});

const getBrowserStorage = (storageName) => {
  try {
    const storage = globalThis[storageName];

    if (storage === undefined || storage === null) {
      return {
        ok: false,
        error: makeStorageError('storage-unavailable', `${storageName} is unavailable.`),
      };
    }

    return {
      ok: true,
      storage,
    };
  } catch (error) {
    return {
      ok: false,
      error: makeStorageError('storage-unavailable', `${storageName} is unavailable.`, error),
    };
  }
};

const resolveStorage = (providedStorage, storageName) => {
  if (providedStorage !== undefined) {
    return {
      ok: true,
      storage: providedStorage,
    };
  }

  return getBrowserStorage(storageName);
};

const readRawItem = (storage, key) => {
  try {
    const getItem = storage.getItem;

    if (typeof getItem !== 'function') {
      return {
        ok: false,
        error: makeStorageError('storage-unavailable', 'Storage getItem is unavailable.'),
      };
    }

    return {
      ok: true,
      value: getItem.call(storage, key),
    };
  } catch (error) {
    return {
      ok: false,
      error: makeStorageError('storage-read-failed', 'Storage read failed.', error),
    };
  }
};

const writeRawItem = (storage, key, value) => {
  try {
    const setItem = storage.setItem;

    if (typeof setItem !== 'function') {
      return {
        ok: false,
        error: makeStorageError('storage-unavailable', 'Storage setItem is unavailable.'),
      };
    }

    setItem.call(storage, key, value);

    return {
      ok: true,
    };
  } catch (error) {
    return {
      ok: false,
      error: makeStorageError('storage-write-failed', 'Storage write failed.', error),
    };
  }
};

const removeRawItem = (storage, key) => {
  try {
    const removeItem = storage.removeItem;

    if (typeof removeItem !== 'function') {
      return {
        ok: false,
        error: makeStorageError('storage-unavailable', 'Storage removeItem is unavailable.'),
      };
    }

    removeItem.call(storage, key);

    return {
      ok: true,
    };
  } catch (error) {
    return {
      ok: false,
      error: makeStorageError('storage-remove-failed', 'Storage removal failed.', error),
    };
  }
};

export function readTasks(storage) {
  const storageResult = resolveStorage(storage, 'localStorage');
  if (!storageResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: storageResult.error,
    };
  }

  const rawDocument = readRawItem(storageResult.storage, TASKS_STORAGE_KEY);
  if (!rawDocument.ok) {
    return {
      ok: false,
      status: 'failed',
      error: rawDocument.error,
    };
  }

  if (rawDocument.value === null) {
    return {
      ok: true,
      status: 'missing',
      tasks: null,
    };
  }

  let parsedDocument;
  try {
    parsedDocument = JSON.parse(rawDocument.value);
  } catch (error) {
    return {
      ok: false,
      status: 'corrupt',
      error: makeStorageError('invalid-json', 'Stored tasks are not valid JSON.', error),
    };
  }

  const validatedTasks = validateTaskList(parsedDocument);
  if (!validatedTasks.ok) {
    return {
      ok: false,
      status: 'corrupt',
      error: validatedTasks.error,
    };
  }

  return {
    ok: true,
    status: 'found',
    tasks: validatedTasks.tasks,
  };
}

export function saveTasks(nextTasks, storage) {
  const validatedTasks = validateTaskList(nextTasks);
  if (!validatedTasks.ok) {
    return {
      ok: false,
      status: 'rejected',
      error: validatedTasks.error,
    };
  }

  const storageResult = resolveStorage(storage, 'localStorage');
  if (!storageResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: storageResult.error,
    };
  }

  const writeResult = writeRawItem(
    storageResult.storage,
    TASKS_STORAGE_KEY,
    JSON.stringify(validatedTasks.tasks),
  );
  if (!writeResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: writeResult.error,
    };
  }

  return {
    ok: true,
    status: 'saved',
    tasks: validatedTasks.tasks,
  };
}

export function initializeTasksAfterValidSignIn(today, storage) {
  if (!isValidLocalDate(today)) {
    return {
      ok: false,
      status: 'rejected',
      error: makeStorageError('invalid-today', 'Today must be a real YYYY-MM-DD date.'),
    };
  }

  const existingTasks = readTasks(storage);
  if (!existingTasks.ok) {
    return existingTasks;
  }

  if (existingTasks.status !== 'missing') {
    return {
      ok: true,
      status: 'existing',
      tasks: existingTasks.tasks,
    };
  }

  const sampleTasks = createDemoTasks(today);
  const savedTasks = saveTasks(sampleTasks, storage);
  if (!savedTasks.ok) {
    return savedTasks;
  }

  return {
    ok: true,
    status: 'initialized',
    tasks: savedTasks.tasks,
  };
}

export function readSession(storage) {
  const storageResult = resolveStorage(storage, 'sessionStorage');
  if (!storageResult.ok) {
    return {
      ok: false,
      status: 'failed',
      signedIn: false,
      error: storageResult.error,
    };
  }

  const rawMarker = readRawItem(storageResult.storage, SESSION_STORAGE_KEY);
  if (!rawMarker.ok) {
    return {
      ok: false,
      status: 'failed',
      signedIn: false,
      error: rawMarker.error,
    };
  }

  if (rawMarker.value === null) {
    return {
      ok: true,
      status: 'absent',
      signedIn: false,
    };
  }

  if (rawMarker.value !== SESSION_SIGNED_IN_MARKER) {
    return {
      ok: false,
      status: 'corrupt',
      signedIn: false,
      error: makeStorageError('invalid-session-marker', 'Stored session marker is invalid.'),
    };
  }

  return {
    ok: true,
    status: 'active',
    signedIn: true,
  };
}

export function writeSession(storage) {
  const storageResult = resolveStorage(storage, 'sessionStorage');
  if (!storageResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: storageResult.error,
    };
  }

  const writeResult = writeRawItem(
    storageResult.storage,
    SESSION_STORAGE_KEY,
    SESSION_SIGNED_IN_MARKER,
  );
  if (!writeResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: writeResult.error,
    };
  }

  return {
    ok: true,
    status: 'saved',
  };
}

export function clearSession(storage) {
  const storageResult = resolveStorage(storage, 'sessionStorage');
  if (!storageResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: storageResult.error,
    };
  }

  const removeResult = removeRawItem(storageResult.storage, SESSION_STORAGE_KEY);
  if (!removeResult.ok) {
    return {
      ok: false,
      status: 'failed',
      error: removeResult.error,
    };
  }

  return {
    ok: true,
    status: 'cleared',
  };
}
