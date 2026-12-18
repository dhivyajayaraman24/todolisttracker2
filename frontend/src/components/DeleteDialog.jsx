import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const getFocusableElements = (container) => Array.from(container.querySelectorAll(
  'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
)).filter((element) => !element.hidden);

export default function DeleteDialog({
  onCancel,
  onConfirm,
  task,
}) {
  const [failureMessage, setFailureMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [writeBlocked, setWriteBlocked] = useState(false);
  const cancelRef = useRef(null);
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    cancelRef.current?.focus();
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

  const handleConfirm = () => {
    setSubmitting(true);
    const result = onConfirm();
    setSubmitting(false);

    if (!result.ok) {
      setFailureMessage(result.message);
      setWriteBlocked(Boolean(result.blocked));
    }
  };

  return createPortal(
    <div className="dialog-backdrop">
      <div
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className="delete-dialog modal-panel"
        ref={dialogRef}
        role="dialog"
      >
        <div className="dialog-heading">
          <h2 id={titleId}>Delete task?</h2>
          <p id={descriptionId}>
            Delete "{task.title}"? This removal cannot be undone.
          </p>
        </div>
        {failureMessage === '' ? null : (
          <div className="dialog-alert" role="alert">
            {failureMessage}
          </div>
        )}
        <div className="dialog-actions">
          <button
            className="secondary-button"
            onClick={onCancel}
            ref={cancelRef}
            type="button"
          >
            Cancel
          </button>
          <button
            className="primary-button danger-button"
            disabled={submitting || writeBlocked}
            onClick={handleConfirm}
            type="button"
          >
            Delete task
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
