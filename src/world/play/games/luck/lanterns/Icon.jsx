// Three wishing lanterns over the hills at dusk.
export default function Icon({ size = 48 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="15" fill="#c9c8f5" />
      <path d="M2 36h60v11a15 15 0 0 1-15 15H17A15 15 0 0 1 2 47Z" fill="#f7d3d6" />
      <path d="M2 50C14 42 26 52 38 46s18-2 24 0v1a15 15 0 0 1-15 15H17A15 15 0 0 1 2 48Z" fill="#9d8fd0" />
      <g transform="translate(34 27) scale(1.05)">
        <path d="M0-19v4M0 14v6" stroke="#a3541f" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-11-6C-11-11-7-13 0-13S11-11 11-6V5C11 10 7 12 0 12S-11 10-11 5Z" fill="#f7a85a" stroke="#a3541f" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="5" ry="8" fill="#ffe7ad" />
        <path d="M-6-14H6M-6 13H6" stroke="#a3541f" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <g transform="translate(14 20) scale(0.62)">
        <path d="M0-19v4M0 14v6" stroke="#a3324a" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-11-6C-11-11-7-13 0-13S11-11 11-6V5C11 10 7 12 0 12S-11 10-11 5Z" fill="#f28a9b" stroke="#a3324a" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="5" ry="8" fill="#ffdbd6" />
        <path d="M-6-14H6M-6 13H6" stroke="#a3324a" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <g transform="translate(53 40) scale(0.6)">
        <path d="M0-19v4M0 14v6" stroke="#5f48a6" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-11-6C-11-11-7-13 0-13S11-11 11-6V5C11 10 7 12 0 12S-11 10-11 5Z" fill="#a992e6" stroke="#5f48a6" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="5" ry="8" fill="#ece2ff" />
        <path d="M-6-14H6M-6 13H6" stroke="#5f48a6" strokeWidth="3.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
