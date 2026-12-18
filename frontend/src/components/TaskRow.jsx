import { parseLocalDate } from '../domain/localDay.js';

const formatLocalDate = (dateValue) => {
  const parsedDate = parseLocalDate(dateValue);
  if (!parsedDate.ok) {
    return dateValue;
  }

  const { year, month, day } = parsedDate.parts;
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const isTaskOverdue = (task, today) => (
  task.status === 'Pending'
  && task.due !== ''
  && task.due < today
);

export default function TaskRow({
  mutationBlocked,
  onDeleteTask,
  onEditTask,
  onToggleTask,
  statusFilter,
  task,
  today,
  visibleTaskCount,
}) {
  const nextStatus = task.status === 'Pending' ? 'Completed' : 'Pending';
  const overdue = isTaskOverdue(task, today);

  const handleToggle = () => {
    let focusTarget = null;
    if (statusFilter !== 'All') {
      focusTarget = visibleTaskCount > 1 ? 'filter' : 'add';
    }

    onToggleTask(task.id, focusTarget);
  };

  return (
    <article className="task-row" aria-labelledby={`${task.id}-title`} data-task-id={task.id}>
      <div className="task-status-cell">
        <button
          aria-label={`Mark ${task.title} as ${nextStatus}`}
          aria-pressed={task.status === 'Completed'}
          className="status-toggle"
          disabled={mutationBlocked}
          onClick={handleToggle}
          type="button"
        >
          <span aria-hidden="true" className="status-toggle-mark">
            {task.status === 'Completed' ? 'OK' : ''}
          </span>
          <span>{task.status}</span>
        </button>
      </div>
      <div className="task-row-content">
        <h3 id={`${task.id}-title`}>{task.title}</h3>
        {task.description === '' ? null : <p>{task.description}</p>}
        <div className="task-chip-list" aria-label={`${task.title} attributes`}>
          <span className={`task-chip status-${task.status.toLocaleLowerCase()}`}>
            {task.status}
          </span>
          <span className={`task-chip priority-${task.priority.toLocaleLowerCase()}`}>
            {task.priority} priority
          </span>
          {overdue ? <span className="task-chip overdue-chip">Overdue</span> : null}
          {task.due === '' ? (
            <span className="task-chip neutral-chip">No due date</span>
          ) : (
            <time className="task-chip neutral-chip" dateTime={task.due}>
              Due {formatLocalDate(task.due)}
            </time>
          )}
        </div>
      </div>
      <div className="task-actions" aria-label={`Actions for ${task.title}`}>
        <button
          className="secondary-button compact-action"
          data-task-action="edit"
          disabled={mutationBlocked}
          onClick={() => onEditTask(task.id)}
          type="button"
        >
          Edit <span className="visually-hidden">{task.title}</span>
        </button>
        <button
          className="secondary-button compact-action danger-action"
          data-task-action="delete"
          disabled={mutationBlocked}
          onClick={() => onDeleteTask(task.id)}
          type="button"
        >
          Delete <span className="visually-hidden">{task.title}</span>
        </button>
      </div>
    </article>
  );
}
