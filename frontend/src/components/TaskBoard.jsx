import { useRef, useState } from 'react';
import { filterTasks } from '../domain/tasks.js';
import TaskRow from './TaskRow.jsx';

const STATUS_OPTIONS = Object.freeze([
  {
    label: 'All Tasks',
    value: 'All',
  },
  {
    label: 'Pending Tasks',
    value: 'Pending',
  },
  {
    label: 'Completed Tasks',
    value: 'Completed',
  },
]);

export default function TaskBoard({
  addButtonRef,
  filterRef,
  mutationBlocked,
  onAddTask,
  onDeleteTask,
  onEditTask,
  onToggleTask,
  tasks,
  today,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const searchInputRef = useRef(null);
  const filteredTasks = filterTasks(tasks, {
    status: statusFilter,
    title: searchQuery,
  });
  const hasTasks = tasks.length > 0;
  const hasSearch = searchQuery.trim() !== '';

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  return (
    <section className="task-board" aria-labelledby="task-board-title">
      <div className="section-heading task-board-heading">
        <div>
          <p className="eyebrow">Your tasks</p>
          <h2 id="task-board-title">Your tasks</h2>
        </div>
        <p aria-live="polite" className="showing-count">
          Showing {filteredTasks.length} of {tasks.length} tasks
        </p>
      </div>
      <div className="task-board-controls">
        <div className="search-control">
          <label htmlFor="task-search">Search tasks</label>
          <div className="search-input-row">
            <input
              id="task-search"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by title"
              ref={searchInputRef}
              type="search"
              value={searchQuery}
            />
            {hasSearch ? (
              <button
                className="secondary-button clear-search"
                onClick={handleClearSearch}
                type="button"
              >
                Clear search
              </button>
            ) : null}
          </div>
        </div>
        <div className="filter-control">
          <label htmlFor="task-status-filter">Filter by status</label>
          <select
            id="task-status-filter"
            onChange={(event) => setStatusFilter(event.target.value)}
            ref={filterRef}
            value={statusFilter}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {hasTasks ? null : (
        <div className="empty-state task-empty-state">
          <h3>No tasks yet</h3>
          <p>Add a task to start tracking your local list in this browser.</p>
          <button
            className="primary-button empty-add-button"
            disabled={mutationBlocked}
            onClick={onAddTask}
            ref={addButtonRef}
            type="button"
          >
            Add task
          </button>
        </div>
      )}
      {hasTasks && filteredTasks.length === 0 ? (
        <div className="empty-state task-empty-state">
          <h3>No matching tasks</h3>
          <p>
            Try a different title search or choose another status filter. Summary counts
            still reflect all saved tasks.
          </p>
        </div>
      ) : null}
      {filteredTasks.length > 0 ? (
        <div className="task-row-list" aria-label="Saved tasks">
          {filteredTasks.map((task) => (
            <TaskRow
              key={task.id}
              mutationBlocked={mutationBlocked}
              onDeleteTask={onDeleteTask}
              onEditTask={onEditTask}
              onToggleTask={onToggleTask}
              statusFilter={statusFilter}
              task={task}
              today={today}
              visibleTaskCount={filteredTasks.length}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
