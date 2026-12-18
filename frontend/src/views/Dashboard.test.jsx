import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './Dashboard.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const tasks = Object.freeze([
  {
    id: 'task-report',
    title: 'Write report',
    description: 'Draft the weekly summary',
    due: '2026-12-17',
    priority: 'High',
    status: 'Pending',
  },
  {
    id: 'task-invoice',
    title: 'Send invoice',
    description: '',
    due: '',
    priority: 'Low',
    status: 'Completed',
  },
  {
    id: 'task-archive',
    title: 'Archive notes',
    description: 'Move old notes to storage',
    due: '2026-12-20',
    priority: 'Medium',
    status: 'Completed',
  },
]);

function DashboardHarness({ initialTasks, onCommit }) {
  const [committedTasks, setCommittedTasks] = useState(initialTasks);

  const handleCommit = (nextTasks) => {
    const result = onCommit(nextTasks);
    if (result.ok) {
      setCommittedTasks(result.tasks ?? nextTasks);
    }

    return result;
  };

  return (
    <Dashboard
      headingRef={{ current: null }}
      notice={null}
      onCommit={handleCommit}
      tasks={committedTasks}
    />
  );
}

const renderDashboard = ({
  initialTasks = tasks,
  onCommit = () => ({ ok: true }),
} = {}) => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);

  act(() => {
    root.render(<DashboardHarness initialTasks={initialTasks} onCommit={onCommit} />);
  });

  return {
    host,
    root,
  };
};

const unmountDashboard = (root, host) => {
  act(() => {
    root.unmount();
  });
  host.remove();
};

const setInputValue = (input, value) => {
  const valueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  ).set;

  act(() => {
    valueSetter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const setTextareaValue = (textarea, value) => {
  const valueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value',
  ).set;

  act(() => {
    valueSetter.call(textarea, value);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const setSelectValue = (select, value) => {
  const valueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLSelectElement.prototype,
    'value',
  ).set;

  act(() => {
    valueSetter.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

const clickButtonByName = (container, label) => {
  const button = Array.from(container.querySelectorAll('button')).find((candidate) => (
    candidate.getAttribute('aria-label') === label
    || candidate.textContent.includes(label)
  ));

  act(() => {
    button.click();
  });

  return button;
};

const getDialog = () => document.body.querySelector('[role="dialog"]');

const getSummaryValue = (host, label) => {
  const card = Array.from(host.querySelectorAll('.summary-card')).find((candidate) => (
    candidate.textContent.includes(label)
  ));

  return card.querySelector('span').textContent;
};

const normalizedText = (host) => host.textContent.replace(/\s+/g, ' ');

const getOverdueChips = (host) => host.querySelectorAll('.overdue-chip');

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 11, 18, 12));
  document.body.innerHTML = '';
});

afterEach(() => {
  jest.useRealTimers();
});

test('dashboard details, composed search filters and empty states use committed summary counts', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-004; AC-007.
  // Verifies task details, composed title/status filters, and empty/no-match states.
  const { host, root } = renderDashboard();

  expect(host.textContent).toContain('Draft the weekly summary');
  expect(host.textContent).toContain('High priority');
  expect(host.textContent).toContain('Overdue');
  expect(host.querySelector('input[type="search"]').placeholder).toBe('Search by title');
  expect(host.textContent).toContain('Showing 3 of 3 tasks');
  expect(getSummaryValue(host, 'Total tasks')).toBe('3');
  expect(getSummaryValue(host, 'Pending tasks')).toBe('1');
  expect(getSummaryValue(host, 'Completed tasks')).toBe('2');
  expect(getSummaryValue(host, 'Overdue tasks')).toBe('1');

  setInputValue(host.querySelector('input[type="search"]'), 'invoice');
  setSelectValue(host.querySelector('select'), 'Completed');

  expect(host.textContent).toContain('Send invoice');
  expect(host.textContent).not.toContain('Write report');
  expect(host.textContent).toContain('Showing 1 of 3 tasks');
  expect(getSummaryValue(host, 'Total tasks')).toBe('3');
  expect(getSummaryValue(host, 'Pending tasks')).toBe('1');

  clickButtonByName(host, 'Clear search');

  expect(document.activeElement).toBe(host.querySelector('input[type="search"]'));
  expect(host.textContent).toContain('Send invoice');
  expect(host.textContent).toContain('Archive notes');
  expect(host.textContent).not.toContain('Write report');
  expect(host.textContent).toContain('Showing 2 of 3 tasks');

  setInputValue(host.querySelector('input[type="search"]'), 'missing');

  expect(host.textContent).toContain('No matching tasks');
  expect(normalizedText(host)).toContain('Summary counts still reflect all saved tasks');
  expect(getSummaryValue(host, 'Total tasks')).toBe('3');

  unmountDashboard(root, host);

  const emptyDashboard = renderDashboard({ initialTasks: [] });
  expect(emptyDashboard.host.textContent).toContain('No tasks yet');
  expect(emptyDashboard.host.textContent).toContain('Add task');

  unmountDashboard(emptyDashboard.root, emptyDashboard.host);
});

test('status toggles wait for persistence and local day changes reclassify overdue tasks', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-004; AC-008.
  // Verifies successful and rejected status writes plus date-only overdue derivation.
  const onCommit = jest.fn((nextTasks) => ({
    ok: true,
    tasks: nextTasks,
  }));
  const { host, root } = renderDashboard({
    initialTasks: [{
      id: 'task-due-today',
      title: 'Due today',
      description: '',
      due: '2026-12-18',
      priority: 'Medium',
      status: 'Pending',
    }],
    onCommit,
  });

  expect(getSummaryValue(host, 'Overdue tasks')).toBe('0');

  jest.setSystemTime(new Date(2026, 11, 19, 9));
  act(() => {
    globalThis.dispatchEvent(new Event('focus'));
  });

  expect(onCommit).not.toHaveBeenCalled();
  expect(getSummaryValue(host, 'Overdue tasks')).toBe('1');
  expect(host.textContent).toContain('Overdue');

  clickButtonByName(host, 'Mark Due today as Completed');

  expect(onCommit).toHaveBeenCalledTimes(1);
  expect(host.textContent).toContain('Due today is now Completed.');
  expect(getSummaryValue(host, 'Pending tasks')).toBe('0');
  expect(getSummaryValue(host, 'Completed tasks')).toBe('1');
  expect(getOverdueChips(host)).toHaveLength(0);

  unmountDashboard(root, host);

  const rejectedCommit = jest.fn(() => ({
    ok: false,
    error: { message: 'Storage failed.' },
  }));
  const rejectedDashboard = renderDashboard({
    initialTasks: [{
      id: 'task-write-fails',
      title: 'Write fails',
      description: '',
      due: '',
      priority: 'Low',
      status: 'Pending',
    }],
    onCommit: rejectedCommit,
  });

  clickButtonByName(rejectedDashboard.host, 'Mark Write fails as Completed');

  expect(rejectedCommit).toHaveBeenCalledTimes(1);
  expect(rejectedDashboard.host.textContent).toContain('Task changes were not saved');
  expect(getSummaryValue(rejectedDashboard.host, 'Pending tasks')).toBe('1');
  expect(getSummaryValue(rejectedDashboard.host, 'Completed tasks')).toBe('0');
  expect(rejectedDashboard.host.textContent).toContain('Showing 1 of 1 tasks');
  expect(rejectedDashboard.host.querySelector('input[type="search"]').disabled).toBe(false);
  expect(rejectedDashboard.host.querySelector('.status-toggle').disabled).toBe(true);
  expect(rejectedDashboard.host.querySelector('.dashboard-add-button').disabled).toBe(true);

  unmountDashboard(rejectedDashboard.root, rejectedDashboard.host);
});

test('task editor validates fields, applies add defaults and edits one stable record', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-005; AC-009.
  // Verifies title-only add defaults, invalid title/date blocking, and one-record edits.
  const onCommit = jest.fn((nextTasks) => ({
    ok: true,
    tasks: nextTasks,
  }));
  const { host, root } = renderDashboard({ onCommit });

  clickButtonByName(host, 'Add task');
  expect(getDialog().textContent).toContain('Add task');
  expect(document.activeElement).toBe(document.body.querySelector('#task-dialog-title'));
  expect(document.body.querySelector('#task-dialog-priority').value).toBe('Medium');

  clickButtonByName(getDialog(), 'Add task');

  expect(onCommit).not.toHaveBeenCalled();
  expect(getDialog().textContent).toContain('Enter a task title.');
  expect(document.activeElement).toBe(document.body.querySelector('#task-dialog-title'));

  setInputValue(document.body.querySelector('#task-dialog-title'), 'Plan launch');
  Object.defineProperty(document.body.querySelector('#task-dialog-due'), 'validity', {
    configurable: true,
    value: {
      badInput: true,
      rangeOverflow: false,
      rangeUnderflow: false,
      stepMismatch: false,
      typeMismatch: false,
    },
  });

  clickButtonByName(getDialog(), 'Add task');

  expect(onCommit).not.toHaveBeenCalled();
  expect(getDialog().textContent).toContain('Enter a real date');
  expect(document.activeElement).toBe(document.body.querySelector('#task-dialog-due'));

  Object.defineProperty(document.body.querySelector('#task-dialog-due'), 'validity', {
    configurable: true,
    value: {
      badInput: false,
      rangeOverflow: false,
      rangeUnderflow: false,
      stepMismatch: false,
      typeMismatch: false,
    },
  });

  clickButtonByName(getDialog(), 'Add task');

  expect(onCommit).toHaveBeenCalledTimes(1);
  expect(onCommit.mock.calls[0][0][0]).toMatchObject({
    title: 'Plan launch',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  });
  expect(host.textContent).toContain('Plan launch added.');

  clickButtonByName(host, 'Edit Write report');

  expect(document.body.querySelector('#task-dialog-title').value).toBe('Write report');
  expect(document.body.querySelector('#task-dialog-description').value).toBe(
    'Draft the weekly summary',
  );
  expect(document.body.querySelector('#task-dialog-due').value).toBe('2026-12-17');
  expect(document.body.querySelector('#task-dialog-priority').value).toBe('High');

  setInputValue(document.body.querySelector('#task-dialog-title'), 'Write final report');
  setTextareaValue(document.body.querySelector('#task-dialog-description'), '');
  setInputValue(document.body.querySelector('#task-dialog-due'), '');
  setSelectValue(document.body.querySelector('#task-dialog-priority'), 'Low');
  clickButtonByName(getDialog(), 'Save changes');

  const editedTasks = onCommit.mock.calls[1][0];
  expect(onCommit).toHaveBeenCalledTimes(2);
  expect(editedTasks).toHaveLength(4);
  expect(editedTasks.find((task) => task.id === 'task-report')).toEqual({
    id: 'task-report',
    title: 'Write final report',
    description: '',
    due: '',
    priority: 'Low',
    status: 'Pending',
  });
  expect(editedTasks.find((task) => task.id === 'task-invoice').title).toBe('Send invoice');
  expect(host.textContent).toContain('Write final report updated.');

  unmountDashboard(root, host);
});

test('named delete confirms selected ID only and rejected writes stay in the modal', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-005; AC-010.
  // Verifies named delete cancel, selected-record commit, and rejected-write handling.
  const onCommit = jest.fn((nextTasks) => ({
    ok: true,
    tasks: nextTasks,
  }));
  const { host, root } = renderDashboard({ onCommit });

  clickButtonByName(host, 'Delete Send invoice');

  expect(getDialog().textContent).toContain('Delete "Send invoice"?');
  expect(document.activeElement).toBe(
    Array.from(document.body.querySelectorAll('button')).find((button) => (
      button.textContent.includes('Cancel')
    )),
  );

  clickButtonByName(getDialog(), 'Cancel');

  expect(onCommit).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Send invoice');

  clickButtonByName(host, 'Delete Send invoice');
  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
  });

  expect(onCommit).not.toHaveBeenCalled();
  expect(host.textContent).toContain('Send invoice');

  clickButtonByName(host, 'Delete Send invoice');
  clickButtonByName(getDialog(), 'Delete task');

  expect(onCommit).toHaveBeenCalledTimes(1);
  expect(onCommit.mock.calls[0][0].map((task) => task.id)).toEqual([
    'task-report',
    'task-archive',
  ]);
  expect(host.textContent).toContain('Send invoice deleted.');
  expect(host.querySelector('[data-task-id="task-invoice"]')).toBeNull();

  unmountDashboard(root, host);

  const rejectedCommit = jest.fn(() => ({
    ok: false,
    error: { message: 'Storage failed.' },
  }));
  const rejectedDashboard = renderDashboard({ onCommit: rejectedCommit });

  clickButtonByName(rejectedDashboard.host, 'Delete Write report');
  clickButtonByName(getDialog(), 'Delete task');

  expect(rejectedCommit).toHaveBeenCalledTimes(1);
  expect(getDialog().textContent).toContain('Task changes were not saved.');
  expect(rejectedDashboard.host.textContent).toContain('Write report');
  expect(rejectedDashboard.host.textContent).not.toContain('Write report deleted.');

  unmountDashboard(rejectedDashboard.root, rejectedDashboard.host);
});
