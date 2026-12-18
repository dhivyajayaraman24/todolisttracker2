@FEAT-001
Feature: FEAT-001 Demo To-Do List Tracker
  The demo to-do list tracker lets a visitor sign in with public demo credentials,
  manage tasks in browser storage, recover from storage failures, and serve the
  built app through the preview host.

  Background:
    Given the local calendar day is 2025-04-10

  @FEAT-001 @FAC-001
  Scenario: Public credentials explain how to enter the demo
    Given the visitor is on the sign-in screen
    Then the screen shows the public demo email and password
    When the visitor signs in with an email and password that are not the displayed pair
    Then a clear sign-in error is shown
    And no dashboard task data is shown
    When the visitor signs in with the displayed email and password
    Then the dashboard opens

  @FEAT-001 @FAC-002
  Scenario: A refreshed signed-in tab stays on the dashboard
    Given the visitor is signed in with a saved dashboard task
    When the signed-in tab is refreshed
    Then the dashboard is still shown
    And the saved dashboard task is still visible

  @FEAT-001 @FAC-002
  Scenario: Fresh entry after ordinary closure requires sign-in
    Given the visitor was signed in with a saved dashboard task
    When that browser tab is ordinarily closed
    And the app is opened in an independent fresh tab
    Then the sign-in screen is shown
    And the saved dashboard task is not revealed before sign-in

  @FEAT-001 @FAC-002
  Scenario: Signed-out navigation cannot reveal task data
    Given the visitor is signed in with a saved dashboard task
    When the visitor signs out
    Then the sign-in screen is shown
    When the visitor uses Back navigation
    Then the dashboard task data is not shown
    When the visitor directly opens the dashboard address
    Then the sign-in screen is shown
    And the saved dashboard task is not revealed before sign-in

  @FEAT-001 @FAC-003
  Scenario: First clean sign-in creates the demo sample list
    Given the browser has no saved task document
    When the visitor signs in with the displayed credentials
    Then the dashboard shows pending sample tasks
    And the dashboard shows completed sample tasks
    And the dashboard shows an overdue sample task

  @FEAT-001 @FAC-003
  Scenario: Task changes persist through refresh, re-entry, and same-profile restart
    Given the visitor is signed in with saved tasks
    When the visitor adds a new packing task
    And the visitor edits an invoice task title
    And the visitor marks the packing task Completed
    And the visitor deletes one saved task
    Then those task changes are shown on the dashboard
    When the tab is refreshed
    Then those task changes are still shown
    When the visitor signs out and signs in again
    Then those task changes are still shown
    When the same browser profile is restarted and the visitor signs in again
    Then those task changes are still shown

  @FEAT-001 @FAC-003
  Scenario: A deliberately empty saved list stays empty after sign-in
    Given the browser has a saved empty task list
    When the visitor signs in with the displayed credentials
    Then the dashboard shows no tasks yet
    And sample tasks are not created

  @FEAT-001 @FAC-004
  Scenario: A title-only task saves with default fields
    Given the visitor is signed in with no saved tasks
    When the visitor adds a task with only the title "Sweep entryway"
    Then the new task is saved as Medium priority
    And the new task is Pending
    And the new task has no description
    And the new task has no due date

  @FEAT-001 @FAC-004
  Scenario: Title and due date corrections block invalid saves
    Given the visitor is signed in with no saved tasks
    When the visitor tries to save a task with a blank title
    Then the task is not saved
    And a title correction is shown
    When the visitor tries to save a task with an impossible due date
    Then the task is not saved
    And a due date correction is shown

  @FEAT-001 @FAC-004
  Scenario: Editing opens saved values and can clear optional fields
    Given the visitor is signed in with a saved weekend planning task
    When the visitor edits the weekend planning task
    Then the edit form opens with its saved title, description, due date, priority, and status
    When the visitor clears the description and due date and saves
    Then the weekend planning task remains in the list
    And the task has no description
    And the task has no due date
    And no additional task is created

  @FEAT-001 @FAC-005
  Scenario: Canceling a named delete keeps the list unchanged
    Given the visitor is signed in with a flyer task and a display card task
    When the visitor asks to delete the flyer task
    Then the confirmation names the flyer task
    When the visitor cancels the delete
    Then both tasks remain visible
    And the summary counts are unchanged

  @FEAT-001 @FAC-005
  Scenario: Confirming a named delete removes only the selected task
    Given the visitor is signed in with a flyer task and a display card task
    When the visitor confirms deletion of the flyer task
    Then the flyer task is removed
    And the display card task remains visible
    And the summary counts are updated

  @FEAT-001 @FAC-006
  Scenario: The unfiltered board shows each saved task and its details
    Given the visitor is signed in with an overdue report task and a completed basket task
    When the visitor views all tasks
    Then both tasks are visible
    And each visible task shows its title, description, due date, priority, and status
    And the overdue pending task is marked overdue

  @FEAT-001 @FAC-006
  Scenario: Task status can be completed and returned to pending
    Given the visitor is signed in with an overdue report task
    When the visitor marks the overdue report task Completed
    Then the task status changes to Completed
    And the overdue indicator is removed
    When the visitor marks the same task Pending
    Then the task status changes to Pending
    And the overdue indicator is shown again

  @FEAT-001 @FAC-006
  Scenario: Zero saved tasks show an empty board message
    Given the browser has a saved empty task list
    When the visitor signs in with the displayed credentials
    Then the board says "No tasks yet"

  @FEAT-001 @FAC-007
  Scenario: Status filters show only their matching tasks
    Given the visitor is signed in with mixed pending and completed tasks
    When the visitor views all tasks
    Then pending and completed tasks are shown
    When the visitor filters to Pending
    Then only pending tasks are shown
    When the visitor filters to Completed
    Then only completed tasks are shown

  @FEAT-001 @FAC-007
  Scenario: Mixed-case title search is limited to the chosen filter
    Given the visitor is signed in with mixed pending and completed Alpha tasks
    When the visitor filters to Pending
    And the visitor searches for "ALpHa"
    Then only the pending task with Alpha in the title is shown
    When the visitor filters to Completed without changing the search
    Then only the completed task with Alpha in the title is shown

  @FEAT-001 @FAC-007
  Scenario: Description-only text does not match search
    Given the visitor is signed in with a task whose description contains "inside-description-only"
    When the visitor searches for "inside-description-only"
    Then no matching tasks are shown

  @FEAT-001 @FAC-007
  Scenario: Clearing search restores results for the same filter
    Given the visitor is signed in with mixed pending and completed tasks
    When the visitor filters to Pending
    And the visitor searches for "no matching errands"
    Then no matching tasks are shown
    When the visitor clears the search
    Then the pending tasks are shown again
    And no task has been edited

  @FEAT-001 @FAC-008
  Scenario: Controlled summary counts and overdue state are correct
    Given the visitor is signed in with the controlled four-task summary list
    Then the summary says Total 4, Pending 3, Completed 1, and Overdue 1
    And only the pending task due yesterday is marked overdue
    And the pending task due today is not overdue
    And the pending task with no due date is not overdue
    And the completed task due yesterday is not overdue

  @FEAT-001 @FAC-008
  Scenario: Toggling the overdue task reverses and restores summary state
    Given the visitor is signed in with the controlled four-task summary list
    When the visitor marks the pending task due yesterday Completed
    Then the overdue label is removed from that task
    And the summary says Total 4, Pending 2, Completed 2, and Overdue 0
    When the visitor returns the same task to Pending
    Then the overdue label is shown again
    And the summary says Total 4, Pending 3, Completed 1, and Overdue 1

  @FEAT-001 @FAC-008
  Scenario: Search and filters do not change summary totals
    Given the visitor is signed in with the controlled four-task summary list
    When the visitor filters to Completed
    And the visitor searches for "summary"
    Then the summary still says Total 4, Pending 3, Completed 1, and Overdue 1

  @FEAT-001 @FAC-008
  Scenario: The next local day makes the former due-today task overdue
    Given the visitor is signed in with the controlled four-task summary list
    When the local calendar day becomes 2025-04-11
    Then the pending task that was due today is marked overdue
    And the summary says Total 4, Pending 3, Completed 1, and Overdue 2

  @FEAT-001 @FAC-009
  Scenario: Unavailable saved tasks show an actionable error without reseeding
    Given the visitor has saved tasks from an earlier successful session
    And saved tasks cannot be read
    When the visitor signs in with the displayed credentials
    Then an actionable storage error is shown
    And sample tasks are not created
    And the saved task list is not overwritten

  @FEAT-001 @FAC-009
  Scenario: Unreadable saved tasks show an actionable error without overwrite
    Given the browser has an unreadable saved task document
    When the visitor signs in with the displayed credentials
    Then an actionable storage error is shown
    And sample tasks are not created
    And the unreadable document is not overwritten

  @FEAT-001 @FAC-009
  Scenario: Rejected task changes leave the last committed state intact
    Given the visitor is signed in with committed saved tasks
    And browser storage will reject the next change
    When the visitor tries to add another task
    Then a save failure is shown instead of success
    And the saved list and summary counts stay unchanged
    And further unsavable task changes are blocked
    When storage is restored and the app is reopened
    Then the last committed task list is shown
    And the summary counts match the last committed state

  @FEAT-001 @FAC-010
  Scenario: The preview root serves the built app shell and assets
    When an HTTP client requests GET /
    Then the response is successful
    And the response body is the built app shell
    And each recorded asset URL from the shell loads successfully

  @FEAT-001 @FAC-010
  Scenario: Missing assets and health endpoints follow the host contract
    When an HTTP client requests a missing asset
    Then the response status is 404
    When an HTTP client requests GET /health
    Then the response status is 200
    And the response body is JSON with status ok
    When an HTTP client requests GET /api/health
    Then the response status is 200
    And the response body is JSON with status ok
