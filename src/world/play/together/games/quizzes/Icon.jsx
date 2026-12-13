// A little card with a question mark and two tick boxes.
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="8" width="40" height="48" rx="6" fill="#fffaf3" stroke="#4a2f57" strokeWidth="2" />
      <path d="M26 20a6 6 0 1 1 9 5c-2 1.2-3 2.4-3 4.5" fill="none" stroke="#c46b9e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="34" r="1.8" fill="#c46b9e" />
      <rect x="19" y="40" width="7" height="7" rx="2" fill="#ffb8d5" stroke="#4a2f57" strokeWidth="1.6" />
      <path d="M29 43.5h15" stroke="#4a2f57" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="19" y="49" width="7" height="4" rx="1.5" fill="#c9a8f5" stroke="#4a2f57" strokeWidth="1.4" />
    </svg>
  );
}
