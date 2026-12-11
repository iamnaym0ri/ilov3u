export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="sb-icon-face" x1="0" x2="1">
          <stop offset="0" stopColor="#bfe0ff" />
          <stop offset="1" stopColor="#ffc6d9" />
        </linearGradient>
      </defs>
      <path d="M4 48a28 28 0 0 1 56 0z" fill="#fff9fd" />
      <path d="M8 48a24 24 0 0 1 48 0z" fill="url(#sb-icon-face)" />
      <path d="M32 48L45.6 28.3A24 24 0 0 1 51.8 36.5z" fill="#ffe5a0" />
      <path d="M32 48L47.8 30.9A24 24 0 0 1 50.4 34.4z" fill="#ff8fb4" />
      <path d="M30.6 48L39.8 27.4L42.4 28.7L33.4 49z" fill="#785383" />
      <circle cx="32" cy="48" r="5" fill="#785383" stroke="#fff" strokeWidth="2" />
      <path d="M32 50.2c-1.7-1.1-2.6-2-2.6-3.1 0-.8.6-1.3 1.3-1.3.5 0 1 .3 1.3.7.3-.4.8-.7 1.3-.7.7 0 1.3.5 1.3 1.3 0 1.1-.9 2-2.6 3.1z" fill="#fff" />
      <rect x="6" y="52" width="16" height="6" rx="3" fill="#bfe0ff" />
      <rect x="42" y="52" width="16" height="6" rx="3" fill="#ffc6d9" />
      <path d="M44 9l1.6 3.4 3.4 1.6-3.4 1.6L44 19l-1.6-3.4L39 14l3.4-1.6z" fill="#ff8fb4" />
    </svg>
  );
}
