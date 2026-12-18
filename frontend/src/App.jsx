const panelStyle = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: '32px',
  color: '#172033',
  background: '#f6f8fb',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
};

const contentStyle = {
  width: 'min(100%, 720px)',
};

const eyebrowStyle = {
  margin: '0 0 10px',
  color: '#526174',
  fontSize: '0.875rem',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
};

const titleStyle = {
  margin: 0,
  fontSize: 'clamp(2rem, 5vw, 4rem)',
  lineHeight: 1,
};

const bodyStyle = {
  maxWidth: '54ch',
  margin: '18px 0 0',
  color: '#3b485c',
  fontSize: '1.125rem',
  lineHeight: 1.6,
};

export default function App() {
  return (
    <main style={panelStyle}>
      <section style={contentStyle} aria-labelledby="app-title">
        <p style={eyebrowStyle}>Preview scaffold</p>
        <h1 id="app-title" style={titleStyle}>
          To-Do List Tracker
        </h1>
        <p style={bodyStyle}>
          The React shell is ready for the task dashboard workflow. FastAPI
          serves this built app over loopback while keeping health checks
          separate from browser storage and UI state.
        </p>
      </section>
    </main>
  );
}
