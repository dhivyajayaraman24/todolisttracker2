import { useEffect, useRef, useState } from 'react';
import AppHeader from './components/AppHeader.jsx';
import { DEMO_EMAIL, DEMO_PASSWORD } from './config/demo.js';
import {
  clearSession,
  initializeTasksAfterValidSignIn,
  readSession,
  readTasks,
  saveTasks,
  writeSession,
} from './storage/browserStorage.js';
import Dashboard from './views/Dashboard.jsx';
import Login from './views/Login.jsx';

const LOGIN_HASH = '#/login';
const DASHBOARD_HASH = '#/dashboard';

const makeNotice = (tone, message) => ({
  tone,
  message,
});

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const moveHash = (hash, replace = false) => {
  if (globalThis.location.hash === hash) {
    return;
  }

  if (replace) {
    globalThis.history.replaceState(null, '', hash);
    return;
  }

  globalThis.location.hash = hash;
};

const getStorageRecoveryMessage = (context) => (
  `${context} Check that site storage is enabled and not full, then try again.`
);

export default function App() {
  const [signedIn, setSignedIn] = useState(false);
  const [tasks, setTasks] = useState(null);
  const [notice, setNotice] = useState(null);
  const [theme, setTheme] = useState('light');
  const loginHeadingRef = useRef(null);
  const dashboardHeadingRef = useRef(null);
  const headerRegionRef = useRef(null);
  const mainRegionRef = useRef(null);
  const signOutHiddenRef = useRef(false);
  const [modalBackgroundInert, setModalBackgroundInert] = useState(false);

  useEffect(() => {
    const focusTarget = signedIn ? dashboardHeadingRef.current : loginHeadingRef.current;
    focusTarget?.focus();
  }, [signedIn]);

  useEffect(() => {
    const backgroundRegions = [
      headerRegionRef.current,
      mainRegionRef.current,
    ].filter(Boolean);

    backgroundRegions.forEach((region) => {
      region.inert = modalBackgroundInert;

      if (modalBackgroundInert) {
        region.setAttribute('aria-hidden', 'true');
      } else {
        region.removeAttribute('aria-hidden');
      }
    });

    return () => {
      backgroundRegions.forEach((region) => {
        region.inert = false;
        region.removeAttribute('aria-hidden');
      });
    };
  }, [modalBackgroundInert]);

  useEffect(() => {
    const restoreSession = () => {
      if (signOutHiddenRef.current) {
        setSignedIn(false);
        setTasks(null);
        return;
      }

      const session = readSession();

      if (!session.ok || !session.signedIn) {
        setSignedIn(false);
        setTasks(null);

        if (globalThis.location.hash === DASHBOARD_HASH) {
          moveHash(LOGIN_HASH, true);
          if (!session.ok) {
            setNotice(makeNotice(
              'warning',
              getStorageRecoveryMessage('Demo sign-in could not be restored.'),
            ));
          }
        }

        return;
      }

      const storedTasks = readTasks();
      if (!storedTasks.ok || storedTasks.status !== 'found') {
        setSignedIn(false);
        setTasks(null);
        moveHash(LOGIN_HASH, true);
        setNotice(makeNotice(
          'warning',
          getStorageRecoveryMessage(
            'A signed-in marker was found, but the task document could not be loaded.',
          ),
        ));
        return;
      }

      setTasks(storedTasks.tasks);
      setSignedIn(true);
      setNotice(null);
      moveHash(DASHBOARD_HASH, true);
    };

    restoreSession();

    globalThis.addEventListener('hashchange', restoreSession);
    globalThis.addEventListener('pageshow', restoreSession);

    return () => {
      globalThis.removeEventListener('hashchange', restoreSession);
      globalThis.removeEventListener('pageshow', restoreSession);
    };
  }, []);

  const handleSignIn = ({ email, password }) => {
    const normalizedEmail = email.trim().toLocaleLowerCase();

    if (normalizedEmail === '' || password === '') {
      return {
        ok: false,
        field: normalizedEmail === '' ? 'email' : 'password',
        message: 'Enter the public demo email and password shown on this page.',
      };
    }

    if (normalizedEmail !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      return {
        ok: false,
        field: normalizedEmail !== DEMO_EMAIL ? 'email' : 'password',
        message: 'Those credentials do not match the public demo values.',
      };
    }

    const sessionAvailability = readSession();
    if (!sessionAvailability.ok && sessionAvailability.status === 'failed') {
      setNotice(makeNotice(
        'warning',
        getStorageRecoveryMessage('This tab cannot access session storage.'),
      ));
      return {
        ok: false,
        field: null,
        message: 'Enable site storage for this tab, then try signing in again.',
      };
    }

    const initializedTasks = initializeTasksAfterValidSignIn(getToday());
    if (!initializedTasks.ok) {
      setNotice(makeNotice(
        'warning',
        getStorageRecoveryMessage('Tasks could not be loaded or initialized.'),
      ));
      return {
        ok: false,
        field: null,
        message: 'Stored tasks need attention before the dashboard can open.',
      };
    }

    const sessionWrite = writeSession();
    if (!sessionWrite.ok) {
      setSignedIn(false);
      setTasks(null);
      setNotice(makeNotice(
        'warning',
        getStorageRecoveryMessage(
          'Tasks were prepared, but this tab could not store the signed-in marker.',
        ),
      ));
      return {
        ok: false,
        field: null,
        message: 'Try signing in again after session storage is available.',
      };
    }

    signOutHiddenRef.current = false;
    setTasks(initializedTasks.tasks);
    setSignedIn(true);
    setNotice(null);
    moveHash(DASHBOARD_HASH);

    return {
      ok: true,
    };
  };

  const handleCommit = (nextTasks) => {
    const savedTasks = saveTasks(nextTasks);

    if (!savedTasks.ok) {
      setNotice(makeNotice(
        'warning',
        'Task changes were not saved. The dashboard is still showing the last committed data.',
      ));
      return {
        ok: false,
        error: savedTasks.error,
      };
    }

    setTasks(savedTasks.tasks);
    setNotice(null);
    return {
      ok: true,
      tasks: savedTasks.tasks,
    };
  };

  const handleSignOut = () => {
    signOutHiddenRef.current = true;
    const clearResult = clearSession();

    setModalBackgroundInert(false);
    setSignedIn(false);
    setTasks(null);
    moveHash(LOGIN_HASH);

    if (!clearResult.ok) {
      setNotice(makeNotice(
        'warning',
        'Task UI is hidden for this document, but durable sign-out failed. Close this tab and open the app independently.',
      ));
      return;
    }

    setNotice(null);
  };

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'));
  };

  const view = signedIn && Array.isArray(tasks) ? 'dashboard' : 'login';

  return (
    <div className="app-shell" data-theme={theme}>
      <div ref={headerRegionRef}>
        <AppHeader
          isSignedIn={signedIn}
          onSignOut={handleSignOut}
          onToggleTheme={toggleTheme}
          theme={theme}
        />
      </div>
      <main id="main" className="app-main" ref={mainRegionRef} tabIndex={-1}>
        {view === 'dashboard' ? (
          <Dashboard
            headingRef={dashboardHeadingRef}
            notice={notice}
            onCommit={handleCommit}
            onDialogStateChange={setModalBackgroundInert}
            tasks={tasks}
          />
        ) : (
          <Login
            headingRef={loginHeadingRef}
            notice={notice}
            onSignIn={handleSignIn}
          />
        )}
      </main>
    </div>
  );
}
