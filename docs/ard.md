# Architecture Requirements Document (ARD)

## Document Metadata

- **Product/Application:** To-Do List Tracker
- **Version:** 1.0

---

## 1. Architecture Summary

Deliver one specification and one feature, FEAT-001. FastAPI serves a built React application and a health endpoint over loopback HTTP on the developer’s machine. React implements the demo sign-in gate and the complete task workflow. Tasks stay in browser-local storage; sign-in state is scoped to the current tab. There is no task API, server database, cloud service, or production authentication. Release readiness requires the full workflow to pass in current desktop Chromium and current Safari in the iOS Simulator.

## 2. Architecture Drivers

- PRD-FR-001 — Display public demo credentials; retain sign-in on refresh in the same tab, require sign-in after closing it, and guard dashboard navigation while signed out.
- PRD-FR-002 — Seed samples on first successful sign-in and preserve task changes in the same browser across refresh, sign-out, and restart without re-seeding an intentionally empty list.
- PRD-FR-003, PRD-FR-004, PRD-FR-005 — Validate task fields, confirm deletions, and support viewing and changing task status.
- PRD-FR-006, PRD-FR-007 — Combine title search with status filters and calculate full-list summaries using the browser’s local calendar date.
- PRD-NFR-001 — Keep all required controls and feedback readable and usable on desktop and mobile.
- PRD-NFR-002 — Restrict the demo to sample data and distinguish the UI gate from real authentication.
- CON-001, CON-002, CON-003 — Keep one lightweight feature, use a single public demo account, and limit persistence to the same browser with site storage intact.

## 3. Architecture Principles

1. Keep task interactions in the browser and avoid server-side state that the demo does not need.
2. Treat a change as saved only after persistence succeeds; show actionable errors instead of implying an unsaved change succeeded.
3. Reuse established repository and platform patterns where appropriate.
4. Keep presentation, orchestration, domain, integration, and persistence concerns separated.

## 4. System Context

### 4.1 Actors

- **Developer** — Sole demo user and local operator. Starts FastAPI, signs in using the displayed credentials, manages sample tasks, and checks the workflow in desktop Chromium and iOS Simulator Safari.

### 4.2 External Systems

| ID | System | Purpose | Interface | Owner |
|---|---|---|---|---|
| EXT-001 | Developer-controlled browser runtime | Runs React, stores tasks and tab session state, and supplies the local calendar date | Browser Web APIs: `localStorage`, `sessionStorage`, and local date APIs | Developer owns the browser profile and site data; the browser supplies the APIs. |

No external identity, storage, analytics, or monitoring services are integrated.

## 5. Technology Stack

| Layer | Technology | Version/Constraint | Rationale |
|---|---|---|---|
| Frontend | React | Use the repository-supported React stack | Standard frontend technology stack for generated applications. |
| Backend | FastAPI | Use the repository-supported FastAPI stack | Standard backend API technology stack for generated applications. |
| Data | Browser Web Storage | Origin-scoped `localStorage` for the task document; tab-scoped `sessionStorage` for the demo session; no database | Separates durable task data from short-lived sign-in state without a server data layer. |
| Hosting | FastAPI on the developer’s Mac | Loopback HTTP only; serves the React build and health endpoint from one origin | Supports desktop and iOS Simulator testing without hosting, a private-network listener, or certificates. |

## 6. Logical Architecture

### 6.1 Components

Repository areas below are logical placements to fit into the repository-supported layout; they do not prescribe new top-level directories.

#### COMP-001 — React UI and Workflow

- **Responsibility:** Render login and dashboard views, guard dashboard navigation, and orchestrate task forms, status actions, delete confirmation, search, filters, and user feedback.
- **Inputs:** User actions, demo configuration, session state, stored task data, and browser local date.
- **Outputs:** Responsive views, validation messages, and requests to read or change browser state.
- **Dependencies:** COMP-002 and COMP-003.
- **Repository Area:** React views and workflow modules.

#### COMP-002 — Task Domain Rules

- **Responsibility:** Validate title, optional date, and priority; apply new-task defaults; derive filtered results, summaries, and overdue state without saving derived values.
- **Inputs:** Task records, form values, title query, status filter, and local calendar date.
- **Outputs:** Validated task data or errors, visible task results, and summary counts.
- **Dependencies:** No storage or network dependency; receives the local date from its caller.
- **Repository Area:** React task domain modules.

#### COMP-003 — Browser Persistence

- **Responsibility:** Read and write the task document and demo session marker, initialize samples only when the task document is absent after valid sign-in, and report unavailable storage or invalid stored data without overwriting it.
- **Inputs:** Validated changes, sample definitions, and demo session actions.
- **Outputs:** Loaded or committed task and session state, or a storage error.
- **Dependencies:** EXT-001.
- **Repository Area:** React browser storage adapter.

#### COMP-004 — Local FastAPI Host

- **Responsibility:** Serve the React build and expose service health. Do not receive sign-in submissions or task content.
- **Inputs:** Loopback requests for the application, its static assets, or health.
- **Outputs:** HTML, static assets, or a health response.
- **Dependencies:** A React build and the local FastAPI runtime.
- **Repository Area:** FastAPI entry point and static serving configuration.

### 6.2 Data Flow

1. The browser loads the React entry point and assets from COMP-004. COMP-001 checks the tab session before rendering the dashboard and rechecks it on navigation, including Back and direct entry.
2. COMP-001 checks submitted credentials against the public demo configuration in React. Invalid credentials neither establish a session nor initialize samples. On successful credential validation, COMP-003 loads the existing task document or initializes it with representative samples based on the local date. The dashboard opens when the task document and tab session are available; storage errors are shown instead of reporting successful sign-in.
3. For a task mutation, COMP-001 gets validated data from COMP-002 and asks COMP-003 to save the next task document. The UI publishes the change only after the write succeeds. Canceling deletion sends no write. A failed write leaves the last saved state intact and blocks actions that cannot be saved.
4. COMP-002 applies search and status filters together, calculates summaries separately from the full task list, and identifies a task as overdue only if it is Pending and due before the current local calendar date. Dates are handled as calendar dates, not UTC timestamps. The dashboard recomputes on opening, including when reopened on a later day.
5. Sign Out clears the tab session and returns the user to login without clearing the task document. A fresh, independently opened tab requires sign-in; browser restore and opener behavior are verification risks, not supported ways to share a session.

## 7. Architecture Decisions

### ARD-DEC-001 — Same-Origin Static Host and Client-Owned Workflow

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-007, PRD-NFR-002

**Decision**

FastAPI serves the React build and health endpoint. React owns public demo configuration, sign-in validation, and all task operations. There are no sign-in or task API calls.

**Rationale**

Public credentials and sample-only browser data do not require a server-side identity or persistence layer.

**Consequences**

- Task interactions do not depend on a server round trip after the application loads.
- FastAPI health does not indicate whether browser storage is available.

**Alternatives Considered**

- Serve demo configuration or validate credentials in FastAPI. Neither adds protection for publicly displayed credentials, and both add a network dependency to the workflow.

### ARD-DEC-002 — Separate Durable Tasks from the Demo Session

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-NFR-002

**Decision**

Use one origin-scoped task document in `localStorage` and a separate demo session marker in `sessionStorage`. A successfully stored empty list is distinct from an absent document. Seed only an absent document on first successful sign-in; never treat unreadable data as first run.

**Rationale**

Task data must outlast sign-out and restart, while the demo session must survive refresh but not ordinary tab closure and reopening.

**Consequences**

- Keeping the same origin and site storage preserves tasks in that browser profile. Clearing site data resets the demo, and other browser profiles have independent data.
- No synchronization or recovery copy exists outside the browser.

**Alternatives Considered**

- Session-only tasks would be lost after tab closure. Account-backed storage would introduce a backend data service and cross-device behavior outside scope.

### ARD-DEC-003 — Fail Closed on Unsavable Changes; Support One Editing Tab

- **Status:** Accepted
- **Related Requirements:** PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005

**Decision**

When browser storage is unreadable or a write fails, explain the problem, do not claim success, preserve the last saved data, and block operations that cannot be persisted. Tell the developer to edit in one tab at a time and reopen or refresh the dashboard before switching editing tabs. Concurrent edits are unsupported.

**Rationale**

The demo should not misrepresent durability or add conflict-handling infrastructure for a single developer.

**Consequences**

- The last saved list can remain visible when available, but unsaved changes do not update the list or its counts.
- No merge, cross-tab lock, or concurrent-write guarantee is provided.

**Alternatives Considered**

- In-memory fallback would let users make changes that disappear. Cross-tab synchronization with stale-write protection would expand the single-editor scope.

### ARD-DEC-004 — Local-Only Delivery and Target Browsers

- **Status:** Accepted
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-NFR-001, PRD-NFR-002

**Decision**

Run FastAPI over HTTP on loopback only. Verify desktop workflows in current Chromium and mobile workflows in current Safari in the iOS Simulator on the developer’s Mac. Use FastAPI console logs and visible browser errors for diagnostics.

**Rationale**

This verifies the mobile workflow in Safari without a hosted environment, a LAN listener, certificate setup, or external monitoring.

**Consequences**

- Mobile acceptance requires a Mac with the iOS Simulator. Desktop viewport emulation alone does not satisfy mobile acceptance.
- The demo is not reachable on a physical device over the LAN.

**Alternatives Considered**

- Hosted deployment and temporary LAN access expand exposure. Local HTTPS adds certificate setup for a loopback-only sample-data demo.

## 8. API and Integration Architecture

### ARD-API-001 — Local Service Health

- **Type:** REST
- **Operation/Topic:** `GET /health`
- **Provider:** COMP-004
- **Consumers:** Developer and local smoke checks.
- **Authentication:** None; loopback only.
- **Versioning:** Unversioned local diagnostics contract.

**Request/Input Contract**

No request body or query parameters are required.

**Response/Output Contract**

HTTP `200` with JSON `{"status":"ok"}` when FastAPI can answer the request. This does not assert that the React UI or browser storage is healthy.

**Error Handling**

A connection error, non-`200` response, or unexpected response body fails the health check. The read is safe to repeat manually; the application does not poll or retry it.

### ARD-API-002 — React Entry Point and Assets

- **Type:** File
- **Operation/Topic:** `GET /` and generated asset URLs; any client route used for dashboard entry must resolve to React without bypassing the UI gate.
- **Provider:** COMP-004
- **Consumers:** Developer’s browser running COMP-001.
- **Authentication:** None for the static bundle. COMP-001 guards dashboard rendering; the bundle contains no persisted task data.
- **Versioning:** Entry point and assets come from the same React build; no separate public API version.

**Request/Input Contract**

Browser requests the app entry point or a referenced static asset. No credentials, session marker, or task data are sent to FastAPI.

**Response/Output Contract**

Serve the HTML application shell or the requested asset with the appropriate content type. The shell loads React, which determines whether to render login or the dashboard.

**Error Handling**

A missing asset returns a not-found response, not the React shell. If the build is absent or unusable, the local startup or smoke check fails and the developer rebuilds before retrying. Static reads are safe to retry and have no side effects.

## 9. Data Architecture

### DATA-001 — Task Document

- **Purpose:** Store the sample and developer-created demo tasks. Each task has a stable ID, nonblank title, optional description and calendar due date, priority (Low, Medium, High), and status (Pending, Completed). Priority defaults to Medium and status defaults to Pending for new tasks. The document’s presence records that initialization occurred, even when the list is empty.
- **System of Record:** `localStorage` in the current browser profile for the configured local origin.
- **Classification:** Internal demo data; sample data only, never real business records.
- **Retention:** Until a task is deleted or browser site data is cleared or removed. Sign-out does not delete the document. No server copy or backup.
- **Key Relationships:** One document contains zero or more tasks. Task IDs identify updates, status changes, and deletes; summary counts and overdue state are derived, not persisted.

### DATA-002 — Demo Session Marker

- **Purpose:** Indicate successful demo sign-in in the current tab. Store no password or production token.
- **System of Record:** `sessionStorage` for the current origin and tab.
- **Classification:** Internal demo state; not proof of identity or authorization to private data.
- **Retention:** Survives same-tab refresh; cleared on sign-out. Ordinary tab closure followed by fresh app entry requires sign-in.
- **Key Relationships:** Gates the dashboard UI but neither owns nor partitions the browser-local task list.

### DATA-003 — Public Demo Configuration

- **Purpose:** Supply the displayed email and password plus the sample task definitions used for first-run initialization.
- **System of Record:** React application configuration shipped in the build.
- **Classification:** Public.
- **Retention:** Ships with the build; sign-in does not copy credentials into browser session storage or task storage.
- **Key Relationships:** COMP-001 uses the credentials for the UI gate; COMP-003 uses the sample definitions only when initializing DATA-001.

### Data Migration

- **Required:** No.
- **Approach:** No legacy import or server migration. First successful sign-in initializes an absent task document. An unreadable document is reported, not silently replaced with sample tasks.

## 10. Security Architecture

### ARD-SEC-001 — Public Demo Boundary and Loopback-Only Exposure

- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-NFR-002

The implementation must:

- Label the displayed credentials as public demo credentials and tell the developer not to enter real business data.
- Check the tab’s demo session before displaying task data in the app UI, including after sign-out, Back navigation, or direct app entry.
- Bind FastAPI only to loopback and keep credentials and task content out of server requests and diagnostic logs.

The implementation must not:

- Present the UI gate as production authentication or treat browser storage as protection for sensitive data.
- Persist submitted passwords or add real user credentials, production tokens, or external identity services.
- Expose the demo on the LAN or internet under this architecture.

### Security Controls

- **Authentication:** Client-side comparison against explicitly public demo credentials; tab-local marker only.
- **Authorization:** Dashboard UI gate for the single demo user; no server roles or protected task API.
- **Secrets Management:** No application secrets are needed. Demo credentials are public configuration, not secrets.
- **Encryption:** Plain HTTP on loopback. No application-managed encryption at rest; site storage is isolated by browser origin and profile, not a confidentiality guarantee.
- **Audit Logging:** No user or task audit trail. FastAPI console diagnostics are operational only and exclude credentials and task contents.
- **Dependency/CVE Scanning:** Enforced by BuildIQ's build checks
- **SBOM:** Not in scope for now

No project-specific compliance obligations were specified. The security boundary is the approved local, sample-data-only scope.

## 11. Reliability, Performance, and Scalability

### ARD-OPS-001 — Required Workflow Completion

- **Target:** Every required desktop and mobile workflow check passes, including sign-in, task management, summary, sign-out, and visible states and controls without horizontal page scrolling.
- **Validation Method:** Run and record the approved acceptance checks in current desktop Chromium and current iOS Simulator Safari. Record the browser versions and verify readability, control access, and indicators that do not rely on color alone.

### ARD-OPS-002 — Durable Changes and Honest Failure Handling

- **Target:** Committed adds, edits, status changes, and deletes survive refresh, sign-out and re-entry, and same-profile restart. An intentionally empty list stays empty. A simulated storage failure shows an error, preserves the last saved data, and does not acknowledge the operation as saved.
- **Validation Method:** Run the persistence and restart scenarios on both target browsers. Inject unavailable reads and failed writes through the storage adapter, verify no reseeding or false success, and reopen the app with storage restored to check the last saved state.

### ARD-OPS-003 — Task Interactions Without Network or Reload

- **Target:** After initial application load, edits, search, status filtering, and summary updates appear without any network request or full page reload.
- **Validation Method:** In both target browsers, clear the network log after load, exercise each interaction, and verify that the expected UI changes occur with no new requests or document navigation.

### ARD-OPS-004 — Local Hosting Boundary

- **Target:** The configured loopback origin serves the application and a valid health response; FastAPI does not listen on non-loopback interfaces.
- **Validation Method:** Check the listening socket, inspect the health status and body, and open the configured loopback origin from desktop Chromium and iOS Simulator Safari.

The supported workload is one developer editing in one tab at a time. No concurrent-user capacity or uptime commitment applies to this local demo.

## 12. Observability

- **Logging:** Use FastAPI console startup, request, and error logs plus clear browser messages for invalid credentials, invalid form input, and storage failures.
- **Metrics:** No collection service. Use the health response and recorded acceptance-check results as local verification evidence.
- **Tracing:** No distributed tracing; use browser developer tools and FastAPI console diagnostics for local troubleshooting.
- **Alerting:** No external alerting. Browser feedback and console errors notify the developer locally.
- **Sensitive Data Restrictions:** Do not log submitted credentials, session markers, or task content. Do not forward diagnostics outside the developer’s machine.

## 13. Deployment Architecture

- **Environments:** Local development and local verification on the developer’s Mac. No staging or production hosting.
- **Deployment Model:** Build React using the repository-supported toolchain and serve that build from FastAPI over one loopback HTTP origin. Run desktop Chromium and iOS Simulator Safari against that origin. Each browser retains its own task data.
- **Configuration Management:** Keep public demo values in the React configuration and document the local startup command, build location, and configured origin. Reuse the same scheme, host, and port when reopening to access existing site storage.
- **Rollback:** Not in scope for now
- **Infrastructure as Code:** Not in scope for now

## 14. Testing Architecture

Required test levels:

- **Unit tests:** Cover nonblank title validation, optional date validation and clearing, allowed priorities and defaults, status transitions, case-insensitive partial title matching, and full-list summaries. Test the approved four-task scenario using a controlled local date, then advance the date to verify the due-today boundary.
- **Integration tests:** Exercise storage reads and writes, first-sign-in seeding, the persisted empty list, session clearing, and storage errors. Verify a rejected write leaves the existing task document and summary unchanged.
- **Contract tests:** Verify the health status and JSON contract, static entry point and asset serving, and not-found handling for missing assets.
- **End-to-end tests:** Run all approved acceptance checks on desktop Chromium and iOS Simulator Safari. Include invalid sign-in, same-tab refresh, tab closure and fresh sign-in, sign-out and Back navigation, task persistence across browser restart, isolation across browser profiles, all task operations, and readable empty, no-results, completed, and overdue states.
- **Security tests:** Verify loopback-only binding, the public demo warning, signed-out UI gating, and that credentials and task content do not appear in server requests or operational logs.
- **Performance tests, where applicable:** Verify ARD-OPS-003 with browser network and navigation inspection in both target browsers.

Minimum quality expectations:

- **Coverage Threshold:** Enforced by BuildIQ's build checks
- **Blocking Security Severity:** Enforced by BuildIQ's build checks
- **Required Build/Lint Checks:** Enforced by BuildIQ's build checks

## 15. Architecture Constraints

- ARC-CON-001 — The implementation must follow the mandated technology stack in Section 5: React for the frontend and FastAPI for the backend.
- ARC-CON-002 — Deliver one specification and one feature, FEAT-001, for one developer using public demo credentials and sample data only. No production authentication, real business data, additional users, or collaboration.
- ARC-CON-003 — Host locally on loopback HTTP only. Do not rely on hosted infrastructure, external integrations, or monitoring services.
- ARC-CON-004 — Task persistence is limited to intact site storage in the same browser profile and origin. Support one active editing tab at a time; cross-device sync and simultaneous editing are outside scope.
- ARC-CON-005 — Verify the approved desktop and mobile workflows in current desktop Chromium and current iOS Simulator Safari; viewport emulation is not a substitute for Safari verification.

## 16. Risks and Trade-offs

| ID | Risk/Trade-off | Impact | Mitigation |
|---|---|---|---|
| ARC-RISK-001 | Public credentials may be mistaken for real authentication. | A user could enter data the app is not designed to protect. | Label the demo and sample-only restriction on login, keep the host on loopback, and do not describe the gate as protecting sensitive data. |
| ARC-RISK-002 | Clearing site storage, changing origin, or changing browser profiles makes existing tasks unavailable to the app. | The developer could mistake a new sample list for lost or overwritten tasks. | Document the browser and origin boundary, reuse a stable local origin, and preserve unreadable state rather than replacing it. |
| ARC-RISK-003 | Concurrent editing can overwrite changes because task storage is shared by tabs but sessions are tab-scoped. | Changes may be lost if the supported editing model is ignored. | Show the one-tab editing guidance and instruct the developer to refresh before resuming from another tab. Do not imply concurrent-write protection. |
| ARC-RISK-004 | Browser restore, duplication, or opener behavior can restore or copy session storage. | A new or restored tab might display the dashboard without a fresh sign-in. | Avoid app-opened dashboard tabs that inherit an opener. Verify ordinary close and independent reopen in both target browsers; record restored or duplicated tab behavior separately and resolve any required session check that fails before release. |
| ARC-RISK-005 | Mobile verification depends on the simulator reaching the local host. | Mobile release evidence cannot be completed without a working Simulator setup. | Smoke-test loopback access from Simulator Safari before running the full mobile workflow; do not widen the server bind as a workaround. |

## 17. Open Architecture Questions

| ID | Question | Owner | Status | Decision/Due Date |
|---|---|---|---|---|
| ARC-OQ-001 | If a target browser retains the demo marker when restoring or duplicating a tab, can the implementation prevent that without breaking same-tab refresh? | Developer | Open — verify in the target browsers | TBD — before accepting the session workflow. (assumption) Use `sessionStorage` as the baseline and treat ordinary closure followed by independent reopening as the required closure test; explicitly record restoration and duplication behavior. |

## 18. Feature Mapping

| Feature | Relevant Components | Decision IDs | Interface IDs | Security IDs |
|---|---|---|---|---|
| FEAT-001 | COMP-001, COMP-002, COMP-003, COMP-004 | ARD-DEC-001, ARD-DEC-002, ARD-DEC-003, ARD-DEC-004 | ARD-API-001, ARD-API-002 | ARD-SEC-001 |