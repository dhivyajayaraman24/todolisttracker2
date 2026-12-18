import { act, fireEvent, render } from '@testing-library/react';
import App from './App.jsx';
import { DEMO_EMAIL, DEMO_PASSWORD } from './config/demo.js';
import {
  SESSION_SIGNED_IN_MARKER,
  SESSION_STORAGE_KEY,
  TASKS_STORAGE_KEY,
} from './storage/browserStorage.js';

const renderApp = () => {
  const { container, unmount } = render(<App />);

  return {
    host: container,
    root: { unmount },
    unmount,
  };
};

const unmountApp = (app) => app.unmount();

const setInputValue = (input, value) => {
  fireEvent.input(input, { target: { value } });
};

const submitLogin = (host) => {
  const form = host.querySelector('form');

  fireEvent.submit(form);
};

const clickButtonByName = (container, label) => {
  const button = Array.from(container.querySelectorAll('button')).find((candidate) => (
    candidate.getAttribute('aria-label') === label
    || candidate.textContent.includes(label)
  ));

  fireEvent.click(button);

  return button;
};

const signInWithDemoCredentials = (host) => {
  setInputValue(host.querySelector('input[type="email"]'), DEMO_EMAIL);
  setInputValue(host.querySelector('input[type="password"]'), DEMO_PASSWORD);
  submitLogin(host);
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '#/login');
  document.body.innerHTML = '';
});

test('wrong credentials stay on login without initializing task storage', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-003; AC-005.
  // Verifies public demo values render before submit and bad credentials never seed tasks.
  const { host, root } = renderApp();

  expect(host.textContent).toContain('Public demo credentials');
  expect(host.textContent).toContain(DEMO_EMAIL);
  expect(host.textContent).toContain(DEMO_PASSWORD);

  const email = host.querySelector('input[type="email"]');
  const password = host.querySelector('input[type="password"]');

  setInputValue(email, 'wrong@example.test');
  setInputValue(password, DEMO_PASSWORD);
  submitLogin(host);

  expect(host.textContent).toContain('Keep daily work on track');
  expect(host.textContent).toContain('Those credentials do not match');
  expect(localStorage.getItem(TASKS_STORAGE_KEY)).toBeNull();
  expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  expect(host.textContent).not.toContain('Review supply order');

  unmountApp(root);
});

test('first sign-in seeds once while explicit empty task lists stay empty', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
  // Verifies UI integration initializes only absent storage and treats [] as committed data.
  const firstApp = renderApp();

  signInWithDemoCredentials(firstApp.host);

  expect(firstApp.host.textContent).toContain('Dashboard');
  expect(JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY))).toHaveLength(4);

  clickButtonByName(firstApp.host, 'Sign Out');
  unmountApp(firstApp.root, firstApp.host);

  localStorage.setItem(TASKS_STORAGE_KEY, '[]');

  const emptyApp = renderApp();

  signInWithDemoCredentials(emptyApp.host);

  expect(emptyApp.host.textContent).toContain('Dashboard');
  expect(emptyApp.host.textContent).toContain('No tasks yet');
  expect(emptyApp.host.textContent).not.toContain('Review supply order');
  expect(localStorage.getItem(TASKS_STORAGE_KEY)).toBe('[]');

  unmountApp(emptyApp.root, emptyApp.host);
});

test('losing the session marker unmounts dashboard on fresh browser events', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
  // Verifies a lost gate hides dashboard data after pageshow without task requests.
  const { host, root } = renderApp();

  signInWithDemoCredentials(host);

  expect(host.textContent).toContain('Dashboard');
  expect(host.textContent).toContain('Review supply order');

  sessionStorage.clear();
  act(() => {
    globalThis.dispatchEvent(new Event('pageshow'));
  });

  expect(host.textContent).toContain('Keep daily work on track');
  expect(host.textContent).not.toContain('Review supply order');
  expect(location.hash).toBe('#/login');

  unmountApp(root, host);
});

test('rejected task writes keep stored document and rendered summary unchanged', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-006; AC-011.
  // Verifies failed persistence has no false success and can restore last committed data.
  const committedTasks = [{
    id: 'committed',
    title: 'Committed task',
    description: '',
    due: '',
    priority: 'Medium',
    status: 'Pending',
  }];
  const committedJson = JSON.stringify(committedTasks);
  const storagePrototype = Object.getPrototypeOf(localStorage);
  const originalSetItem = storagePrototype.setItem;

  localStorage.setItem(TASKS_STORAGE_KEY, committedJson);
  sessionStorage.setItem(SESSION_STORAGE_KEY, SESSION_SIGNED_IN_MARKER);
  history.replaceState(null, '', '#/dashboard');

  const { host, root } = renderApp();

  expect(host.textContent).toContain('Committed task');
  expect(host.textContent).toContain('Pending tasks');

  Object.defineProperty(storagePrototype, 'setItem', {
    configurable: true,
    value(key, value) {
      if (key === TASKS_STORAGE_KEY) {
        throw new Error('quota exceeded');
      }

      return originalSetItem.call(this, key, value);
    },
  });

  clickButtonByName(host, 'Mark Committed task as Completed');

  expect(localStorage.getItem(TASKS_STORAGE_KEY)).toBe(committedJson);
  expect(host.textContent).toContain('Task changes were not saved');
  expect(host.textContent).not.toContain('Committed task is now Completed.');
  expect(host.textContent).toContain('Showing 1 of 1 tasks');
  expect(host.textContent).toContain('Pending tasks');

  Object.defineProperty(storagePrototype, 'setItem', {
    configurable: true,
    value: originalSetItem,
  });

  unmountApp(root, host);

  const restoredApp = renderApp();

  expect(restoredApp.host.textContent).toContain('Committed task');
  expect(restoredApp.host.textContent).toContain('Pending tasks');

  unmountApp(restoredApp.root, restoredApp.host);
});

test('dashboard is guarded by marker plus loaded task document', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-003; AC-006.
  // Verifies sign-in, same-tab refresh, sign-out, Back/direct nav and fresh-tab guarding.
  const signedInApp = renderApp();
  const email = signedInApp.host.querySelector('input[type="email"]');
  const password = signedInApp.host.querySelector('input[type="password"]');

  setInputValue(email, ` ${DEMO_EMAIL.toLocaleUpperCase()} `);
  setInputValue(password, DEMO_PASSWORD);
  submitLogin(signedInApp.host);

  expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(SESSION_SIGNED_IN_MARKER);
  expect(JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY))).toHaveLength(4);
  expect(signedInApp.host.textContent).toContain('Dashboard');
  expect(signedInApp.host.textContent).toContain('Review supply order');

  unmountApp(signedInApp.root, signedInApp.host);

  const refreshedApp = renderApp();
  expect(refreshedApp.host.textContent).toContain('Dashboard');
  expect(refreshedApp.host.textContent).toContain('Review supply order');

  const signOutButton = Array.from(refreshedApp.host.querySelectorAll('button'))
    .find((button) => button.textContent.includes('Sign Out'));

  act(() => {
    signOutButton.click();
  });

  expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  expect(refreshedApp.host.textContent).toContain('Keep daily work on track');
  expect(refreshedApp.host.textContent).not.toContain('Review supply order');

  act(() => {
    history.replaceState(null, '', '#/dashboard');
    globalThis.dispatchEvent(new Event('hashchange'));
  });

  expect(refreshedApp.host.textContent).toContain('Keep daily work on track');
  expect(refreshedApp.host.textContent).not.toContain('Review supply order');

  unmountApp(refreshedApp.root, refreshedApp.host);

  sessionStorage.clear();
  history.replaceState(null, '', '#/dashboard');
  const freshTabApp = renderApp();

  expect(freshTabApp.host.textContent).toContain('Keep daily work on track');
  expect(freshTabApp.host.textContent).not.toContain('Review supply order');

  unmountApp(freshTabApp.root, freshTabApp.host);
});

test('unreadable task document hides dashboard and keeps recovery guidance', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-003; AC-006.
  // Verifies a marker without a readable task document cannot expose task UI.
  sessionStorage.setItem(SESSION_STORAGE_KEY, SESSION_SIGNED_IN_MARKER);
  localStorage.setItem(TASKS_STORAGE_KEY, '{broken');
  history.replaceState(null, '', '#/dashboard');

  const { host, root } = renderApp();

  expect(host.textContent).toContain('Keep daily work on track');
  expect(host.textContent).toContain('task document could not be loaded');
  expect(host.textContent).not.toContain('Review supply order');

  unmountApp(root, host);
});
