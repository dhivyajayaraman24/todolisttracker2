const icons = {
  brand: (
    <>
      <rect x="3.5" y="4" width="17" height="16" rx="3" />
      <path d="M8 9.5l1.8 1.8L14 7.1" />
      <path d="M8 15h8" />
    </>
  ),
  moon: (
    <path d="M17.7 14.7A7.2 7.2 0 019.3 6.3 7.4 7.4 0 1017.7 14.7z" />
  ),
  signOut: (
    <>
      <path d="M10 5H5.5A1.5 1.5 0 004 6.5v11A1.5 1.5 0 005.5 19H10" />
      <path d="M14 8l4 4-4 4" />
      <path d="M8 12h10" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 2.8v2" />
      <path d="M12 19.2v2" />
      <path d="M4.2 4.2l1.4 1.4" />
      <path d="M18.4 18.4l1.4 1.4" />
      <path d="M2.8 12h2" />
      <path d="M19.2 12h2" />
      <path d="M4.2 19.8l1.4-1.4" />
      <path d="M18.4 5.6l1.4-1.4" />
    </>
  ),
};

export default function Icon({ name, title }) {
  return (
    <svg
      aria-hidden={title === undefined ? 'true' : undefined}
      aria-label={title}
      className="icon"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {icons[name]}
    </svg>
  );
}
