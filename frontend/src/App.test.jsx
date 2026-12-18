import { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { DEMO_EMAIL, DEMO_PASSWORD } from './config/demo.js';
import {
  SESSION_SIGNED_IN_MARKER,
  SESSION_STORAGE_KEY,
  TASKS_STORAGE_KEY,
} from './storage/browserStorage.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const renderApp = () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);

  act(() => {
    root.render(<App />);
  });

  return {
    host,
    root,
  };
};

const unmountApp = (root, host) => {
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

const submitLogin = (host) => {
  const form = host.querySelector('form');

  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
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

  unmountApp(root, host);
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
