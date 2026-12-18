# todolisttracker2

Local preview scaffold for the To-Do List Tracker. FastAPI exposes the health
contract and serves the compiled React app from `frontend/dist`.

## Install, Build and Test

```sh
cd frontend
npm install
npm run build
```

Frontend unit tests exercise the domain, persistence and UI integration
contracts:

```sh
cd frontend
npm test
```

Backend unit tests exercise the health and static host contracts:

```sh
cd backend
pip install -r requirements.txt
pytest --json-report --json-report-file=pytest.json --cov=. --cov-report=json:pytest-coverage.json
```

BuildIQ owns the required build, lint, coverage and dependency/CVE gates. Do
not replace those gates with unrelated numeric targets in release notes.

For Vite development preview, run:

```sh
cd frontend
npm run dev
```

## Start the Loopback FastAPI Host

```sh
cd backend
pip install -r requirements.txt
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000` in Chromium or iOS Simulator Safari. Use the same
loopback origin for mobile checks and smoke-test reachability before continuing.
Do not widen the bind address for Simulator troubleshooting.

Health checks are available at `GET /health` and `GET /api/health`, returning
`{"status":"ok"}`. Health only confirms the FastAPI process can answer; it does
not verify the React UI or browser Web Storage, and the app does not poll it.

If `/` reports that the React build is missing, rerun the frontend install and
build commands above before retrying the built-app smoke check.

## Loopback Release Runbook

Use one editing tab at a time for each browser profile. The app stores tasks in
`localStorage` for the exact scheme, host and port, and stores the current tab
session marker in `sessionStorage`. Clearing site data resets the demo. The
public demo values are `demo@tasks.example` and `demo-tasks`; they are labels
for the local demo only, not provider credentials.

Before browser evidence, confirm the loopback host:

| Check | Result | Notes |
| --- | --- | --- |
| Listening socket is bound to `127.0.0.1:8000` only | Pass / Fail | Record command and output. |
| `GET http://127.0.0.1:8000/health` returns `{"status":"ok"}` | Pass / Fail | Record status and content type. |
| `GET http://127.0.0.1:8000/api/health` returns `{"status":"ok"}` | Pass / Fail | Record status and content type. |
| `GET /` serves the React shell with `text/html` | Pass / Fail | Missing build must be resolved before release. |
| Emitted `/assets/...` files serve JS/CSS MIME types | Pass / Fail | Missing assets must return 404. |

During browser checks, use DevTools or Safari Web Inspector network/navigation
recording after the initial load. Task changes, search, filtering and summary
updates must not trigger task/sign-in HTTP requests or page reloads. Local
operational logs and HTTP requests must contain no password, session marker or
task document content.

### Desktop Chromium Evidence

Record: Chromium version, OS, profile name/path, origin, date/time and tester.
Viewport emulation is not mobile evidence.

| Workflow | Result | Evidence |
| --- | --- | --- |
| Independent fresh tab entry opens login, signs in with public demo labels and seeds only when the task document is absent | Pass / Fail | |
| Sign out hides dashboard; Back and direct `/#/dashboard` entry do not expose tasks without the session marker | Pass / Fail | |
| Add, edit, complete, delete, search, filter and summary updates occur without network requests or reloads after initial load | Pass / Fail | |
| Ordinary close/reopen of the same profile, same origin and same port restores tasks after re-login | Pass / Fail | Resolve any failure before release. |
| Full browser restart of the same profile restores tasks after re-login | Pass / Fail | |
| Separate Chromium profile starts isolated with no existing tasks | Pass / Fail | |
| Clearing site data resets demo data and does not create in-memory fallback state | Pass / Fail | |
| Storage faults show recovery messaging; rejected writes leave stored document and rendered list/summary unchanged | Pass / Fail | |
| Controls, states and dialogs are readable with no horizontal scroll at supported desktop sizes | Pass / Fail | |
| Public demo labeling is visible and does not imply production authentication | Pass / Fail | |

ARC-OQ-001 observation only: record what happens for tab restore and tab
duplicate separately. They are not supported sharing modes and must not be used
as proof of cross-tab synchronization.

### iOS Simulator Safari Evidence

Record: iOS Simulator device, iOS version, Safari/WebKit version when available,
Mac host OS, origin, date/time and tester. Use the actual Simulator Safari, not
desktop responsive mode.

| Workflow | Result | Evidence |
| --- | --- | --- |
| Independent fresh tab entry opens login, signs in with public demo labels and seeds only when the task document is absent | Pass / Fail | |
| Sign out hides dashboard; Back and direct `/#/dashboard` entry do not expose tasks without the session marker | Pass / Fail | |
| Add, edit, complete, delete, search, filter and summary updates occur without network requests or reloads after initial load | Pass / Fail | |
| Ordinary close/reopen of the same Simulator Safari profile, same origin and same port restores tasks after re-login | Pass / Fail | Resolve any failure before release. |
| Full Simulator/Safari restart of the same profile restores tasks after re-login | Pass / Fail | |
| Separate Simulator/Safari profile or erased Simulator starts isolated with no existing tasks | Pass / Fail | |
| Clearing site data resets demo data and does not create in-memory fallback state | Pass / Fail | |
| Storage faults show recovery messaging; rejected writes leave stored document and rendered list/summary unchanged | Pass / Fail | |
| Touch controls, states and dialogs are readable with no horizontal scroll | Pass / Fail | |
| Public demo labeling is visible and does not imply production authentication | Pass / Fail | |

Record actual results only. Do not mark a checklist row as passing from unit
tests, viewport emulation or assumptions.
