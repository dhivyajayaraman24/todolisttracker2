import { useEffect, useRef, useState } from 'react';
import TaskBoard from '../components/TaskBoard.jsx';
import TaskSummary from '../components/TaskSummary.jsx';
import { getTodayLocalDate } from '../domain/localDay.js';
import { toggleTaskStatus } from '../domain/tasks.js';
import '../styles/dashboard.css';

const storageFailureMessage = (
  'Task changes were not saved. Search and filters are still available; refresh or reopen the dashboard after site storage is working.'
);

export default function Dashboard({
  headingRef,
  notice,
  onAddTask = () => {},
  onCommit,
  onDeleteTask = () => {},
  onEditTask = () => {},
  tasks,
}) {
  const [today, setToday] = useState(() => getTodayLocalDate());
  const [mutationBlocked, setMutationBlocked] = useState(false);
  const [localNotice, setLocalNotice] = useState(null);
  const addButtonRef = useRef(null);
  const filterRef = useRef(null);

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

  const handleAddTask = () => {
    if (mutationBlocked) {
      setLocalNotice({
        tone: 'warning',
        message: storageFailureMessage,
      });
      return;
    }

    onAddTask();
  };

  const handleEditTask = (taskId) => {
    onEditTask(taskId);
  };

  const handleDeleteTask = (taskId) => {
    onDeleteTask(taskId);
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
    </section>
  );
}
