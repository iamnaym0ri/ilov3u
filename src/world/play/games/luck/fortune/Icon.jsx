// The green tin at the stall, and the slip that comes out of it.
export default function Icon({ size = 48 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <g transform="rotate(7 34 14)">
        <path d="M27 3h14v24H27Z" fill="#fffbf2" stroke="#a08355" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M31 9h6M31 13h4" stroke="#c9a77a" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <path d="M13 26C13 33 51 33 51 26L54 55c0 3-3 5-6 5H16c-3 0-6-2-6-5Z" fill="#9dd0ab" stroke="#3f7d5c" strokeWidth="2" strokeLinejoin="round" />
      <path d="M13 26c0-7 38-7 38 0" fill="#4f7c66" stroke="#3f7d5c" strokeWidth="2" />
      <path d="M13 26c0 7 38 7 38 0l-10-2-13 0Z" fill="#9dd0ab" />
      <path d="M13 26C13 33 51 33 51 26" fill="none" stroke="#3f7d5c" strokeWidth="2" />
      <rect x="22" y="36" width="20" height="18" rx="2" fill="#fffbf2" stroke="#3f7d5c" strokeWidth="1.6" />
      <path d="M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z" transform="translate(32 45.5) scale(.65)" fill="#dc3d5a" stroke="#8c1c36" strokeWidth="1.5" />
    </svg>
  );
}
