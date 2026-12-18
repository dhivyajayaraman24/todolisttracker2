# Product Requirements Document (PRD)

## Document Metadata

- **Product/Application:** To-Do List Tracker
- **Version:** 1.0

---

## 1. Executive Summary

The To-Do List Tracker is a lightweight, responsive web application for a small-business learning and demonstration project. It delivers one feature in one specification: a task dashboard where the developer can sign in with openly displayed demo credentials, manage sample tasks, and see what is pending, completed, or overdue.

## 2. Problem Statement

The developer needs a working example of a daily task tracker to learn from and demonstrate. The app is not replacing an existing business process, so release readiness will be measured by workflow checks rather than improvements to an existing process.

## 3. Product Vision

The developer can open the app on desktop or mobile, sign in without setup, and immediately see representative tasks. From one dashboard, they can manage those tasks and return to the same list later in the same browser.

## 4. Goals and Success Measures

### 4.1 Goals

- Make the full daily task workflow easy to learn and demonstrate.
- Show task status, priority, and overdue work at a glance.
- Preserve tasks in the same browser without requiring private accounts or cross-device sync.

### 4.2 Success Measures

| ID | Measure | Baseline | Target | Measurement Method |
|---|---|---|---|---|
| KPI-001 | Required workflow check pass rate | Not applicable — new demo | All required checks pass on both desktop and mobile | Run the acceptance checks on both layouts and record pass or fail for each check. |

## 5. Scope

### 5.1 In Scope

- One specification and one feature, FEAT-001, covering demo sign-in, sign-out, and task management.
- Create, view, edit, delete, and change task status; search by title, filter by status, and view dashboard totals.
- Responsive login and dashboard screens, first-sign-in sample tasks, and same-browser persistence.

### 5.2 Out of Scope

- Real business data, production authentication, additional accounts or roles, and staff collaboration.
- Task synchronization across browsers or devices.

## 6. Personas and Users

### PERSONA-001 — Developer

- **Description:** The sole user of the demo account in this small-business learning project.
- **Primary Need:** Run and demonstrate the complete task-tracking workflow on desktop and mobile.
- **Key Pain Point:** Needs a readily usable example without setting up private accounts or entering real business data.

## 7. Assumptions and Dependencies

### Assumptions

- ASM-001 — (assumption) New tasks start as Pending.
- ASM-002 — (assumption) Title search is a case-insensitive partial match and can be combined with a status filter.
- ASM-003 — (assumption) Summary counts reflect the full task list, regardless of the current search or status filter.

### Dependencies

- DEP-001 — The browser permits site storage for persisted tasks, the sample initialization marker, and the tab-scoped demo session.
- DEP-002 — Overdue classification uses the browser’s local calendar date.

## 8. Functional Requirements

### PRD-FR-001 — Demo Sign-In and Sign-Out

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall display one working demo email and password openly on the login page, route the developer to the task dashboard after successful sign-in, and provide a Sign Out button. The sign-in shall survive refresh in the same tab but end when that tab is closed.

**Business Rationale**

The developer can start the demonstration without setup and show the sign-in and sign-out flow without implying production security.

**Acceptance Criteria**

1. A signed-out visitor sees the demo email and password on the login page without needing to submit the form.
2. Entering the displayed credentials opens the dashboard. Incorrect credentials show a clear error, keep the user on the login page, and do not display task data.
3. Refreshing the signed-in tab keeps the dashboard available. Closing the tab and opening the app in a new tab requires sign-in again.
4. Selecting Sign Out returns the developer to the login page. Back navigation or direct access to the dashboard while signed out does not reveal task data in the app UI.

---

### PRD-FR-002 — Sample Tasks and Persistence

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall load representative sample tasks once per browser on the first successful sign-in and retain subsequent task changes across refresh, sign-out, and browser restart in that same browser.

**Acceptance Criteria**

1. On the first successful sign-in in a browser with no app data, the dashboard shows sample tasks that demonstrate completed, pending, and overdue states.
2. After adding a task, editing another, changing a status, and deleting a sample task, the developer sees those changes after refresh, after signing out and back in, and after restarting the browser and signing in again.
3. After deleting every task and signing back in with app storage intact, the dashboard shows an empty list rather than restoring sample tasks.

### PRD-FR-003 — Create and Edit Tasks

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall let the developer create and edit tasks with a required title, optional description and due date, and a Low, Medium, or High priority. Priority defaults to Medium on creation. New tasks start as Pending (assumption).

**Acceptance Criteria**

1. Saving with only a nonblank title creates a Pending task with Medium priority and no description or due date.
2. Leaving the title empty or entering only whitespace prevents saving and shows a clear validation message. An invalid due date, if entered, also prevents saving and prompts correction.
3. Editing a task opens its saved details. Saving updates that task without creating a duplicate and allows existing optional values to be cleared.

### PRD-FR-004 — Delete Tasks

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall ask for confirmation before deleting a task.

**Acceptance Criteria**

1. Choosing Delete for a task opens a confirmation that identifies the task before it is removed.
2. Canceling leaves the task and summary unchanged. Confirming removes only the selected task and updates the applicable counts.

### PRD-FR-005 — View Tasks and Change Status

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall display all tasks in the dashboard and let the developer change any task between Pending and Completed. The dashboard shall visually distinguish completed and overdue tasks.

**Acceptance Criteria**

1. With no search and All Tasks selected, every saved task is displayed and the developer can see its title, priority, status, and due date if present, and access its description if present.
2. Marking a Pending task as Completed updates its visible status. Returning it to Pending reverses the status and updates any applicable overdue indicator.
3. Completed and overdue tasks have readable labels or equivalent indicators that do not rely on color alone. An empty task list shows a clear empty state.

### PRD-FR-006 — Search and Filter Tasks

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall provide All Tasks, Pending Tasks, and Completed Tasks filters and a title search. Search shall match part of the title without regard to case and apply within the selected filter (assumption).

**Acceptance Criteria**

1. With search clear, All Tasks shows both statuses, Pending Tasks shows only Pending tasks, and Completed Tasks shows only Completed tasks.
2. Searching for part of a title in a different letter case returns matching tasks within the selected filter. A match appearing only in a description does not qualify.
3. A search or filter with no matches shows a no-results message. Clearing search restores the tasks for the current filter without changing any saved tasks.

### PRD-FR-007 — Dashboard Summary and Overdue Rules

- **Priority:** Must
- **Feature:** FEAT-001
- **Persona:** PERSONA-001

**Requirement**

The system shall show Total Tasks, Pending Tasks, Completed Tasks, and Overdue Tasks. A task shall count as overdue only when it is Pending and its due date is earlier than today in the browser’s local calendar. Summary counts shall reflect all saved tasks regardless of search or filter (assumption).

**Acceptance Criteria**

1. With a Pending task due yesterday, a Pending task due today, a Pending task without a due date, and a Completed task due yesterday, the summary shows Total 4, Pending 3, Completed 1, and Overdue 1. Only the Pending task due yesterday shows the overdue indicator.
2. Completing the overdue task removes its overdue indicator and reduces the overdue count. Returning it to Pending restores both if the due date remains in the past.
3. A Pending task due today is not overdue today and is overdue when the dashboard is opened on the next local calendar day. Search and status filters do not change the summary counts.

## 9. Non-Functional Requirements

### PRD-NFR-001 — Responsive, Readable Interface

- **Category:** Accessibility
- **Priority:** Must

**Requirement**

The system shall provide a clean, professional login page and dashboard with readable text, clearly labeled controls, and simple navigation on desktop and mobile.

**Acceptance Criteria**

1. On both desktop and mobile layouts, the developer can read the login form, summary, tasks, and feedback messages and reach every required control without clipped content or horizontal page scrolling.
2. On both layouts, controls clearly indicate their purpose, and completed and overdue states remain distinguishable without color.

### PRD-NFR-002 — Demo Data Boundary

- **Category:** Security
- **Priority:** Must

**Requirement**

The system shall identify the credentials as public demo credentials and make clear that the app is for sample data only. Demo sign-in is a navigation gate, not production authentication.

**Acceptance Criteria**

1. The login page identifies the displayed credentials as demo credentials and tells the developer not to enter real business data.
2. Signing in with the same credentials in another browser does not show tasks created in the first browser; the other browser starts with its own sample data if it has no existing app data.

## 10. User Journeys

### JOURNEY-001 — Sign In and Explore

1. Open the login page and enter the displayed demo credentials.
2. Arrive at the dashboard with representative sample tasks on first sign-in.
3. Review the summary and identify completed and overdue tasks.

**Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-005, PRD-FR-007, PRD-NFR-001, PRD-NFR-002

### JOURNEY-002 — Manage and Revisit Tasks

1. Add a task, find it by title or status, and edit its details.
2. Mark it Completed and verify that the status and summary update. Delete an unwanted task after confirming.
3. Sign out, then sign back in using the same browser. Verify that saved changes remain and deleted tasks do not return.

**Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-007, PRD-NFR-001

## 11. Feature Breakdown

### FEAT-001 — Demo To-Do List Tracker

- **Summary:** One integrated workflow for demo sign-in, task management, dashboard review, and sign-out.
- **Priority:** Must
- **Related Requirements:** PRD-FR-001, PRD-FR-002, PRD-FR-003, PRD-FR-004, PRD-FR-005, PRD-FR-006, PRD-FR-007, PRD-NFR-001, PRD-NFR-002

## 12. Constraints

- CON-001 — Deliver one specification and one feature. Keep the application lightweight and beginner-friendly.
- CON-002 — Support one developer demo account and sample data only. The credentials are intentionally public.
- CON-003 — Task persistence is limited to the same browser with site storage intact. No fixed deadline, budget, or mandated technology applies.

## 13. Risks

| ID | Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|---|
| RISK-001 | The public demo login is mistaken for protection suitable for real work. | High | Medium | Label the login as a demo and explicitly prohibit real business data. |
| RISK-002 | Clearing browser site data removes saved tasks and the sample initialization marker. | Medium | Medium | Document that storage is browser-local and that clearing it resets the demo. |

## 14. Open Questions

No open questions block the release. Proposed defaults for initial status, search, and summary behavior are marked as assumptions in Section 7.

## 15. Release and Rollout Considerations

- **Target Release:** Version 1.0 developer demo; no fixed release date.
- **Rollout Approach:** Release directly to the sole developer after the desktop and mobile workflow checks pass.
- **Migration Considerations:** No migration from an existing process. First successful sign-in initializes sample tasks in that browser.
- **Training/Support Considerations:** Use the displayed credentials and seeded tasks for a self-guided walkthrough. Explain that clearing site data resets the demo.

## 16. Definition of Product Success

The product is successful when:

- The developer can sign in, create, view, edit, delete, search, filter, and update tasks; verify the dashboard counts; and sign out on both desktop and mobile.
- Same-browser persistence, one-time sample loading, and overdue behavior pass their acceptance checks.
- All Must-priority requirements are accepted.
- Required quality, security, and compliance outcomes are evidenced for the demo scope.