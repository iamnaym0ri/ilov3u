// The capsule machine: a glass full of them, and the crank.
export default function Icon({ size = 48 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <circle cx="32" cy="22" r="19" fill="#f4eefe" stroke="#5f48a6" strokeWidth="2" />
      <g stroke="#5f48a6" strokeWidth="1.4">
        <circle cx="22" cy="31" r="5.5" fill="#ee7f93" />
        <circle cx="33" cy="33" r="5.5" fill="#8fd3b4" />
        <circle cx="43" cy="29" r="5.5" fill="#f7cb5c" />
        <circle cx="28" cy="22" r="5.5" fill="#b9a5ec" />
        <circle cx="38" cy="20" r="5.5" fill="#ee7f93" />
      </g>
      <path d="M18 16c1-4 4-7 8-8" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M15 39h34l3 21H12Z" fill="#c4b2ee" stroke="#5f48a6" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="32" cy="49" r="7" fill="#fffaf2" stroke="#5f48a6" strokeWidth="1.8" />
      <path d="M26 47.5l12 3" stroke="#d6304f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z" transform="translate(32 4) scale(.4)" fill="#dc3d5a" />
    </svg>
  );
}
