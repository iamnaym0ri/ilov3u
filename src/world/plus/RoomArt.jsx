// Two photos, one half over the other: the room for photos, on the paywall and in its list.
const line = { stroke: "var(--pl-line)", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };

export default function RoomArt({ size = 32 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <g transform="rotate(-9 12 17)">
        <path d="M4 7.5h15.5v19H4Z" fill="#fffaf3" {...line} />
        <path d="M6 9.5h11.5v11H6Z" fill="#bfe0ee" />
        <path d="M6 17.5c3-3 5.5-2.6 11.5 1v2H6Z" fill="#7fb28c" />
      </g>
      <g transform="rotate(7 21 16)">
        <path d="M12.5 6H28v19H12.5Z" fill="#fffaf3" {...line} />
        <path d="M14.5 8H26v11H14.5Z" fill="#fbd3a2" />
        <path d="M20.3 17.2s-3.9-2.3-3.9-4.8a2 2 0 0 1 3.9-.7 2 2 0 0 1 3.9.7c0 2.5-3.9 4.8-3.9 4.8Z" fill="var(--accent-red)" />
      </g>
    </svg>
  );
}
