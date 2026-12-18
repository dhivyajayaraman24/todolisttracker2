import { useId, useRef, useState } from 'react';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../config/demo.js';

const makeFormError = (field, message) => ({
  field,
  message,
});

export default function Login({ headingRef, notice, onSignIn }) {
  const emailId = useId();
  const passwordId = useId();
  const alertId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const focusInvalidField = (field) => {
    if (field === 'email') {
      emailRef.current?.focus();
      return;
    }

    if (field === 'password') {
      passwordRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const result = onSignIn({
      email,
      password,
    });

    if (result.ok) {
      setEmail('');
      setPassword('');
      setFormError(null);
      return;
    }

    const nextError = makeFormError(
      result.field,
      result.message ?? 'Sign-in failed. Check the public demo values and try again.',
    );

    setFormError(nextError);
    focusInvalidField(result.field);
  };

  const alertMessage = formError?.message ?? notice?.message;
  const describedBy = alertMessage === undefined ? undefined : alertId;

  return (
    <section className="login-page" aria-labelledby="login-title">
      <article className="login-card">
        <div className="story-panel">
          <div>
            <p className="eyebrow">Public demo</p>
            <h1 id="login-title" ref={headingRef} tabIndex={-1}>
              Keep daily work on track
            </h1>
            <p>
              Sign in with the sample credentials to open a local-only task list
              for this browser tab.
            </p>
          </div>
          <div className="sample-illustration" aria-hidden="true">
            <span className="sample-line" />
            <span className="sample-task sample-task-high" />
            <span className="sample-task sample-task-medium" />
            <span className="sample-task sample-task-low" />
          </div>
        </div>
        <form className="login-form" onSubmit={handleSubmit}>
          <p className="eyebrow">Demo access</p>
          <h2>Sign in</h2>
          <div className="credential-card" aria-label="Public demo credentials">
            <span>Public demo credentials</span>
            <code>{DEMO_EMAIL}</code>
            <code>{DEMO_PASSWORD}</code>
          </div>
          <p className="demo-warning">
            This demo sign-in is not production authentication. Use sample data
            only; do not enter real business data.
          </p>
          {alertMessage === undefined ? null : (
            <div
              className={`inline-alert ${notice?.tone === 'warning' ? 'warning' : ''}`}
              id={alertId}
              role="alert"
            >
              {alertMessage}
            </div>
          )}
          <label htmlFor={emailId}>Email</label>
          <input
            aria-describedby={describedBy}
            autoComplete="username"
            id={emailId}
            onChange={(event) => setEmail(event.target.value)}
            ref={emailRef}
            type="email"
            value={email}
          />
          <label htmlFor={passwordId}>Password</label>
          <input
            aria-describedby={describedBy}
            autoComplete="current-password"
            id={passwordId}
            onChange={(event) => setPassword(event.target.value)}
            ref={passwordRef}
            type="password"
            value={password}
          />
          <button className="primary-button" type="submit">
            Sign in
          </button>
        </form>
      </article>
    </section>
  );
}
