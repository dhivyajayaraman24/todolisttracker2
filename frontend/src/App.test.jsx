import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

test('renders the React preview shell', () => {
  // run_id: 02bda42dcb974913bfd13a90ffbe96bb; task_id: TASK-001; AC-001.
  // Verifies the frontend entry component is renderable for Vite dev/build.
  const host = document.createElement('div');
  const root = createRoot(host);

  act(() => {
    root.render(createElement(App));
  });

  expect(host.textContent).toContain('To-Do List Tracker');

  act(() => {
    root.unmount();
  });
});
