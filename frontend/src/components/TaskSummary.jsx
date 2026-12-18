import { parseLocalDate } from '../domain/localDay.js';
import { summarizeTasks } from '../domain/tasks.js';

const formatLocalDate = (dateValue) => {
  const parsedDate = parseLocalDate(dateValue);
  if (!parsedDate.ok) {
    return dateValue;
  }

  const { year, month, day } = parsedDate.parts;
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const summaryItems = (summary) => [
  {
    key: 'total',
    icon: (
      <>
        <path d="M6 7h12" />
        <path d="M6 12h12" />
        <path d="M6 17h8" />
      </>
    ),
    label: 'Total tasks',
    value: summary.total,
  },
  {
    key: 'pending',
    icon: (
      <>
        <circle cx="12" cy="12" r="7" />
        <path d="M12 8v4l3 2" />
      </>
    ),
    label: 'Pending tasks',
    value: summary.pending,
  },
  {
    key: 'completed',
    icon: (
      <>
        <circle cx="12" cy="12" r="7" />
        <path d="M8.5 12.2l2.2 2.2 4.8-5" />
      </>
    ),
    label: 'Completed tasks',
    value: summary.completed,
  },
  {
    key: 'overdue',
    icon: (
      <>
        <path d="M12 4l8 14H4z" />
        <path d="M12 9v4" />
        <path d="M12 16h.01" />
      </>
    ),
    label: 'Overdue tasks',
    value: summary.overdue,
  },
];

function SummaryIcon({ children }) {
  return (
    <svg
      aria-hidden="true"
      className="summary-icon"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {children}
    </svg>
  );
}

export default function TaskSummary({ tasks, today }) {
  const summaryResult = summarizeTasks(tasks, today);
  const summary = summaryResult.ok
    ? summaryResult.summary
    : {
      total: tasks.length,
      pending: 0,
      completed: 0,
      overdue: 0,
    };

  return (
    <section className="task-summary" aria-labelledby="task-summary-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Task summary</p>
          <h2 id="task-summary-title">Today, {formatLocalDate(today)}</h2>
        </div>
      </div>
      <div className="summary-grid" aria-label="Task summary counts">
        {summaryItems(summary).map((item) => (
          <article className="summary-card" key={item.key}>
            <SummaryIcon>{item.icon}</SummaryIcon>
            <div>
              <span>{item.value}</span>
              <p>{item.label}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
