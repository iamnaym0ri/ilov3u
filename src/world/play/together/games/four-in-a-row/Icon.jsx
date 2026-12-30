// Four in a row's tile: the board from the fair with partner A's hearts and partner B's stars, one more heart dropping in.
const HEART = "M0 2.700C-2 1.400-3 .400-3-.900A1.550 1.550 0 0 1 0-1.500 1.550 1.550 0 0 1 3-.900C3 .400 2 1.400 0 2.700Z";
const STAR = "M0-3 .900-1 3-.800 1.400.600 1.900 2.700 0 1.600-1.900 2.700-1.400.600-3-.800-.900-1Z";
// col,row → owner
const PIECES = { "0,2": "a", "1,2": "a", "2,2": "b", "3,2": "a", "1,1": "b", "2,1": "a", "3,1": "b", "2,0": "b" };
const Piece = ({ x, y, owner }) => (
  <g transform={`translate(${x} ${y})`} stroke={owner === "a" ? "#7c1733" : "#4d3585"}>
    <circle r="4.700" fill={owner === "a" ? "#e0475f" : "#9d7bd8"} strokeWidth="1.500" />
    <path d={owner === "a" ? HEART : STAR} fill="#fff6ef" stroke="none" />
  </g>
);

export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round">
      <path d="M13 56h9v5.500h-9ZM42 56h9v5.500h-9Z" fill="#46917b" stroke="#24594b" strokeWidth="2" />
      <rect x="5" y="17" width="54" height="42" rx="8" fill="#46917b" stroke="#24594b" strokeWidth="2.200" />
      <rect x="5" y="17" width="54" height="38" rx="8" fill="#7fc6af" stroke="#24594b" strokeWidth="2.200" />
      <path d="M12 19.700h40" stroke="#c4ebdd" strokeWidth="1.800" strokeLinecap="round" />
      {[0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) => {
          const [x, y, owner] = [14 + col * 12, 26.500 + row * 10.800, PIECES[`${col},${row}`]];
          return (
            <g key={`${col}-${row}`}>
              <circle cx={x} cy={y} r="4.900" fill="#2f7463" stroke="#24594b" strokeWidth="1.400" />
              {owner && <Piece x={x} y={y} owner={owner} />}
            </g>
          );
        }),
      )}
      <g transform="translate(14 8.500) scale(1.150) translate(-14 -8.500)">
        <Piece x={14} y={8.500} owner="a" />
      </g>
    </svg>
  );
}
