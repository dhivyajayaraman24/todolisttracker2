import { useEffect, useRef, useState } from 'react';
import DeleteDialog from '../components/DeleteDialog.jsx';
import TaskBoard from '../components/TaskBoard.jsx';
import TaskDialog from '../components/TaskDialog.jsx';
import TaskSummary from '../components/TaskSummary.jsx';
import { getTodayLocalDate } from '../domain/localDay.js';
import {
  createTask,
  deleteTask,
  editTask,
  toggleTaskStatus,
} from '../domain/tasks.js';
import '../styles/dashboard.css';
import '../styles/dialogs.css';

const storageFailureMessage = (
  'Task changes were not saved. Search and filters are still available; refresh or reopen the dashboard after site storage is working.'
);

export default function Dashboard({
  headingRef,
  notice,
  onAddTask = () => {},
  onCommit,
  onDeleteTask = () => {},
  onDialogStateChange = () => {},
  onEditTask = () => {},
  tasks,
}) {
  const [today, setToday] = useState(() => getTodayLocalDate());
  const [mutationBlocked, setMutationBlocked] = useState(false);
  const [localNotice, setLocalNotice] = useState(null);
  const [activeDialog, setActiveDialog] = useState(null);
  const addButtonRef = useRef(null);
  const filterRef = useRef(null);
  const restoreFocusRef = useRef(null);

  useEffect(() => {
    const refreshToday = () => {
      setToday((currentToday) => {
        const nextToday = getTodayLocalDate();
        return nextToday === currentToday ? currentToday : nextToday;
      });
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        refreshToday();
      }
    };

    refreshToday();
    const timerId = globalThis.setInterval(refreshToday, 60_000);
    globalThis.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      globalThis.clearInterval(timerId);
      globalThis.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  useEffect(() => {
    onDialogStateChange(activeDialog !== null);

    return () => {
      onDialogStateChange(false);
    };
  }, [activeDialog, onDialogStateChange]);

  const openDialog = (dialog) => {
    restoreFocusRef.current = document.activeElement;
    setActiveDialog(dialog);
  };

  const closeDialog = () => {
    setActiveDialog(null);
    globalThis.setTimeout(() => {
      restoreFocusRef.current?.focus?.();
      restoreFocusRef.current = null;
    }, 0);
  };

  const getCommitFailureMessage = () => (
    'Task changes were not saved. Check that site storage is available, then try again.'
  );

  const handleAddTask = () => {
    if (mutationBlocked) {
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    onAddTask();
    openDialog({
      type: 'add',
      taskId: null,
    });
  };

  const handleEditTask = (taskId) => {
    if (mutationBlocked) {
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    onEditTask(taskId);
    openDialog({
      type: 'edit',
      taskId,
    });
  };

  const handleDeleteTask = (taskId) => {
    if (mutationBlocked) {
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    onDeleteTask(taskId);
    openDialog({
      type: 'delete',
      taskId,
    });
  };

  const mapTaskErrorToField = (error) => {
    if (error.code === 'blank-title') {
      return 'title';
    }

    if (error.code === 'invalid-due') {
      return 'due';
    }

    return null;
  };

  const commitTaskDialog = (input) => {
    const result = activeDialog?.type === 'edit'
      ? editTask(tasks, activeDialog.taskId, input)
      : createTask(tasks, input);

    if (!result.ok) {
      return {
        ok: false,
        field: mapTaskErrorToField(result.error),
        message: result.error.message,
      };
    }

    const committed = onCommit(result.tasks);
    if (!committed.ok) {
      setMutationBlocked(true);
      return {
        ok: false,
        blocked: true,
        field: null,
        message: getCommitFailureMessage(),
      };
    }

    const action = activeDialog?.type === 'edit' ? 'updated' : 'added';
    setLocalNotice({
      tone: 'success',
      message: `${result.task.title} ${action}.`,
    });
    setActiveDialog(null);
    globalThis.setTimeout(() => {
      addButtonRef.current?.focus();
    }, 0);

    return {
      ok: true,
    };
  };

  const focusAfterDelete = (taskId) => {
    const deletedIndex = tasks.findIndex((task) => task.id === taskId);
    const neighboringTask = tasks[deletedIndex + 1] ?? tasks[deletedIndex - 1] ?? null;

    globalThis.setTimeout(() => {
      if (neighboringTask !== null) {
        const action = document.querySelector(
          `[data-task-id="${neighboringTask.id}"] [data-task-action="delete"]`,
        );
        action?.focus();
        return;
      }

      filterRef.current?.focus();
      if (document.activeElement !== filterRef.current) {
        addButtonRef.current?.focus();
      }
    }, 0);
  };

  const commitDeleteDialog = () => {
    const taskId = activeDialog?.taskId;
    const result = deleteTask(tasks, taskId);

    if (!result.ok) {
      return {
        ok: false,
        message: result.error.message,
      };
    }

    const task = tasks.find((candidate) => candidate.id === taskId);
    const committed = onCommit(result.tasks);
    if (!committed.ok) {
      setMutationBlocked(true);
      return {
        ok: false,
        blocked: true,
        message: getCommitFailureMessage(),
      };
    }

    setLocalNotice({
      tone: 'success',
      message: `${task.title} deleted.`,
    });
    setActiveDialog(null);
    focusAfterDelete(taskId);

    return {
      ok: true,
    };
  };

  const handleToggleTask = (taskId, focusTarget) => {
    if (mutationBlocked) {
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    const toggled = toggleTaskStatus(tasks, taskId);
    if (!toggled.ok) {
      setLocalNotice({
        tone: 'warning',
        message: toggled.error.message,
      });
      return;
    }

    setLocalNotice(null);
    const committed = onCommit(toggled.tasks);
    if (!committed.ok) {
      setMutationBlocked(true);
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    setLocalNotice({
      tone: 'success',
      message: `${toggled.task.title} is now ${toggled.task.status}.`,
    });
    if (focusTarget === 'filter') {
      filterRef.current?.focus();
    } else if (focusTarget === 'add') {
      addButtonRef.current?.focus();
    }
  };

  const activeNotice = localNotice ?? notice;

  const editingTask = activeDialog?.type === 'edit'
    ? tasks.find((task) => task.id === activeDialog.taskId) ?? null
    : null;
  const deletingTask = activeDialog?.type === 'delete'
    ? tasks.find((task) => task.id === activeDialog.taskId) ?? null
    : null;

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 id="dashboard-title" ref={headingRef} tabIndex={-1}>
            Tasks
          </h1>
          <p className="dashboard-guidance">
            Browser-only data stays in this profile, origin and tab session. Clearing site
            data resets the demo; refresh or reopen this dashboard before switching editing
            tabs.
          </p>
        </div>
        <button
          className="primary-button dashboard-add-button"
          disabled={mutationBlocked}
          onClick={handleAddTask}
          ref={addButtonRef}
          type="button"
        >
          Add task
        </button>
      </div>
      {activeNotice === null ? null : (
        <div className={`inline-alert ${activeNotice.tone}`} role="status">
          {activeNotice.message}
        </div>
      )}
      <TaskSummary tasks={tasks} today={today} />
      <TaskBoard
        addButtonRef={addButtonRef}
        filterRef={filterRef}
        mutationBlocked={mutationBlocked}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onEditTask={handleEditTask}
        onToggleTask={handleToggleTask}
        tasks={tasks}
        today={today}
      />
      {activeDialog?.type === 'add' ? (
        <TaskDialog mode="add" onCancel={closeDialog} onSubmit={commitTaskDialog} />
      ) : null}
      {editingTask === null ? null : (
        <TaskDialog
          mode="edit"
          onCancel={closeDialog}
          onSubmit={commitTaskDialog}
          task={editingTask}
        />
      )}
      {deletingTask === null ? null : (
        <DeleteDialog
          onCancel={closeDialog}
          onConfirm={commitDeleteDialog}
          task={deletingTask}
        />
      )}
    </section>
  );
}
