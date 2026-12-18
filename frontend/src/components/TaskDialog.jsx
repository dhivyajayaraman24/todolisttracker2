import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEFAULT_TASK_PRIORITY, TASK_PRIORITIES } from '../domain/tasks.js';

const emptyDraft = Object.freeze({
  title: '',
  description: '',
  due: '',
  priority: DEFAULT_TASK_PRIORITY,
});

const getDraftFromTask = (task) => ({
  title: task?.title ?? '',
  description: task?.description ?? '',
  due: task?.due ?? '',
  priority: task?.priority ?? DEFAULT_TASK_PRIORITY,
});

const isDateControlInvalid = (input) => {
  if (input === null) {
    return false;
  }

  return input.validity.badInput || input.validity.typeMismatch || input.validity.rangeOverflow
    || input.validity.rangeUnderflow || input.validity.stepMismatch;
};

const getFocusableElements = (container) => Array.from(container.querySelectorAll(
  'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), '
    + 'select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
)).filter((element) => !element.hidden);

export default function TaskDialog({
  mode,
  onCancel,
  onSubmit,
  task = null,
}) {
  const [draft, setDraft] = useState(() => (
    task === null ? emptyDraft : getDraftFromTask(task)
  ));
  const [errors, setErrors] = useState({});
  const [failureMessage, setFailureMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [writeBlocked, setWriteBlocked] = useState(false);
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const dueRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const errorPrefix = useId();
  const isAddMode = mode === 'add';
  const dialogTitle = isAddMode ? 'Add task' : 'Edit task';
  const actionLabel = isAddMode ? 'Add task' : 'Save changes';
  const titleErrorId = `${errorPrefix}-title-error`;
  const dueErrorId = `${errorPrefix}-due-error`;

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key !== 'Tab' || dialogRef.current === null) {
        return;
      }

      const focusableElements = getFocusableElements(dialogRef.current);
      if (focusableElements.length === 0) {
        event.preventDefault();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCancel]);

  const updateDraft = (field, value) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      [field]: value,
    }));
    setErrors((currentErrors) => ({
      ...currentErrors,
      [field]: '',
    }));
    setFailureMessage('');
  };

  const validateDraft = () => {
    const nextErrors = {};

    if (draft.title.trim() === '') {
      nextErrors.title = 'Enter a task title.';
    }

    if (isDateControlInvalid(dueRef.current)) {
      nextErrors.due = 'Enter a real date or leave the field empty.';
    }

    return nextErrors;
  };

  const focusFirstInvalidControl = (nextErrors) => {
    if (nextErrors.title) {
      titleRef.current?.focus();
      return;
    }

    if (nextErrors.due) {
      dueRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validateDraft();

    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      focusFirstInvalidControl(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = onSubmit({
      title: draft.title,
      description: draft.description,
      due: draft.due,
      priority: draft.priority,
    });
    setSubmitting(false);

    if (!result.ok) {
      const field = result.field ?? null;
      if (field === 'title' || field === 'due') {
        const nextFieldErrors = {
          [field]: result.message,
        };
        setErrors(nextFieldErrors);
        focusFirstInvalidControl(nextFieldErrors);
      } else {
        setFailureMessage(result.message);
        setWriteBlocked(Boolean(result.blocked));
      }
    }
  };

  return createPortal(
    <div className="dialog-backdrop">
      <form
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        className="task-dialog modal-panel"
        onSubmit={handleSubmit}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
      >
        <div className="dialog-heading">
          <h2 id={titleId}>{dialogTitle}</h2>
          <p id={descriptionId}>
            Keep task details concise so the dashboard stays easy to scan.
          </p>
        </div>
        {failureMessage === '' ? null : (
          <div className="dialog-alert" role="alert">
            {failureMessage}
          </div>
        )}
        <div className="field-group">
          <label htmlFor="task-dialog-title">Title</label>
          <input
            aria-describedby={errors.title ? titleErrorId : undefined}
            aria-invalid={errors.title ? 'true' : 'false'}
            id="task-dialog-title"
            onChange={(event) => updateDraft('title', event.target.value)}
            ref={titleRef}
            type="text"
            value={draft.title}
          />
          {errors.title ? (
            <p className="field-error" id={titleErrorId}>
              {errors.title}
            </p>
          ) : null}
        </div>
        <div className="field-group">
          <label htmlFor="task-dialog-description">Description</label>
          <textarea
            id="task-dialog-description"
            onChange={(event) => updateDraft('description', event.target.value)}
            rows="4"
            value={draft.description}
          />
        </div>
        <div className="dialog-grid">
          <div className="field-group">
            <label htmlFor="task-dialog-due">Due date</label>
            <input
              aria-describedby={errors.due ? dueErrorId : undefined}
              aria-invalid={errors.due ? 'true' : 'false'}
              id="task-dialog-due"
              onChange={(event) => updateDraft('due', event.target.value)}
              ref={dueRef}
              type="date"
              value={draft.due}
            />
            {errors.due ? (
              <p className="field-error" id={dueErrorId}>
                {errors.due}
              </p>
            ) : null}
          </div>
          <div className="field-group">
            <label htmlFor="task-dialog-priority">Priority</label>
            <select
              id="task-dialog-priority"
              onChange={(event) => updateDraft('priority', event.target.value)}
              value={draft.priority}
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="dialog-actions">
          <button className="secondary-button" onClick={onCancel} type="button">
            Cancel
          </button>
          <button
            className="primary-button"
            disabled={submitting || writeBlocked}
            type="submit"
          >
            {actionLabel}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
