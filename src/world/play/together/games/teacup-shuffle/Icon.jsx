// Three teacups on a tray, and the star one of them hides from the other.
const Cup = (props) => (
  <g strokeLinejoin="round" strokeLinecap="round" {...props}>
    <path d="M17 11c6-3 9 3 6 7-2 2-4 2-5 1" fill="none" stroke="#33508f" strokeWidth="1.6" />
    <path d="M1 22C1 13 4 8 7 6h8c3 2 5 7 5 16 0 2-19 2-19 0Z" fill="#fffdf8" stroke="#33508f" strokeWidth="1.6" />
    <path d="M2 19c5 2 12 2 17 0" fill="none" stroke="#7d97cf" strokeWidth="2.4" />
    <path d="M7 6c0-2 1-3 2-3h4c1 0 2 1 2 3Z" fill="#dfe8f8" stroke="#33508f" strokeWidth="1.5" />
    <circle cx="10.5" cy="13" r="2.4" fill="#7d97cf" />
  </g>
);
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M5 44c-5-1-5 9 0 8M59 44c5-1 5 9 0 8" fill="none" stroke="#8a5a2b" strokeWidth="2.4" />
      <ellipse cx="32" cy="50" rx="28" ry="9" fill="#8a5a2b" />
      <ellipse cx="32" cy="47" rx="28" ry="9" fill="#e4b885" stroke="#8a5a2b" strokeWidth="1.8" />
      <Cup transform="translate(6 24)" />
      <Cup transform="translate(36 24)" />
      <path d="M0-11c.9 0 1.5.7 2 1.7l2.2 4.8 5.3.7c2.2.3 2.9 2 1.3 3.5L7 3.5l1 5.2c.4 2.1-1.1 3.2-3 2.1L0 8.2l-5 2.6c-1.9 1.1-3.4 0-3-2.1l1-5.2-3.8-3.8c-1.6-1.5-.9-3.2 1.3-3.5l5.3-.7L-2-9.3c.5-1 1.1-1.7 2-1.7z" transform="translate(32 44) scale(.72)" fill="#ffd25e" stroke="#a8761f" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 17C20 4 42 4 51 16M51 16l1-6M51 16l-6-1" fill="none" stroke="#c8284a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
