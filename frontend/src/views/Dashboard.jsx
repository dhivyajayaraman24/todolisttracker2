const taskStatusLabel = (task) => `${task.priority} priority, ${task.status}`;

export default function Dashboard({
  headingRef,
  notice,
  onCommit,
  tasks,
}) {
  const completedCount = tasks.filter((task) => task.status === 'Completed').length;
  const pendingCount = tasks.length - completedCount;

  const handleRefreshCommit = () => {
    onCommit(tasks);
  };

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1 id="dashboard-title" ref={headingRef} tabIndex={-1}>
            Tasks
          </h1>
        </div>
        <button className="secondary-button" onClick={handleRefreshCommit} type="button">
          Save current list
        </button>
      </div>
      {notice === null ? null : (
        <div className="inline-alert warning" role="status">
          {notice.message}
        </div>
      )}
      <div className="summary-grid" aria-label="Task summary">
        <div>
          <span>{tasks.length}</span>
          <p>Total</p>
        </div>
        <div>
          <span>{pendingCount}</span>
          <p>Pending</p>
        </div>
        <div>
          <span>{completedCount}</span>
          <p>Completed</p>
        </div>
      </div>
      <div className="task-list" aria-label="Committed task list">
        {tasks.length === 0 ? (
          <p className="empty-state">No committed tasks are stored for this demo tab.</p>
        ) : (
          tasks.map((task) => (
            <article className="task-card" key={task.id}>
              <div>
                <h2>{task.title}</h2>
                <p>{task.description || 'No description'}</p>
              </div>
              <div className="task-meta">
                <span>{taskStatusLabel(task)}</span>
                <time dateTime={task.due || undefined}>{task.due || 'No due date'}</time>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
