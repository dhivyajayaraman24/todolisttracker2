import Icon from './Icon.jsx';

export default function AppHeader({
  isSignedIn,
  onSignOut,
  onToggleTheme,
  theme,
}) {
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <header className="app-header">
      <a className="skip-link" href="#main">
        Skip to main
      </a>
      <div className="brand" aria-label="To-Do List Tracker">
        <span className="brand-mark" aria-hidden="true">
          <Icon name="brand" />
        </span>
        <span>To-Do List Tracker</span>
      </div>
      <nav className="header-actions" aria-label="Application">
        {isSignedIn ? (
          <a className="dashboard-link" href="#/dashboard">
            Dashboard
          </a>
        ) : null}
        <button
          aria-label={`Switch to ${nextTheme} theme`}
          aria-pressed={theme === 'dark'}
          className="icon-button"
          onClick={onToggleTheme}
          title={`Switch to ${nextTheme} theme`}
          type="button"
        >
          <Icon name={theme === 'light' ? 'moon' : 'sun'} />
        </button>
        {isSignedIn ? (
          <button className="sign-out-button" onClick={onSignOut} type="button">
            <Icon name="signOut" />
            <span>Sign Out</span>
          </button>
        ) : null}
      </nav>
    </header>
  );
}
