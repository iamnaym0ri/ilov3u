// Four in a row's tile: the lilac board with partner A's hearts and partner B's stars, one more heart dropping in.
const HEART = "M12 19.5C7.2 16.2 4.5 13.5 4.5 10.3 4.5 8.2 6.1 6.5 8.2 6.5c1.5 0 2.8.8 3.8 2.1 1-1.3 2.3-2.1 3.8-2.1 2.1 0 3.7 1.7 3.7 3.8 0 3.2-2.7 5.9-7.5 9.2z";
const STAR = "M12 4.6l2.1 4.6 5 .5-3.8 3.4 1.1 5-4.4-2.6-4.4 2.6 1.1-5L4.9 9.7l5-.5z";
const PIECES = {
  // col,row → owner
  "0,2": "k",
  "1,2": "k",
  "2,2": "a",
  "3,2": "k",
  "1,1": "a",
  "2,1": "k",
  "3,1": "a",
  "2,0": "a",
};

export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="6" y="16" width="52" height="42" rx="10" fill="#b9a3e3" />
      <rect x="6" y="52" width="52" height="6" rx="3" fill="#a48dd3" />
      {[0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) => {
          const cx = 15 + col * 11.4;
          const cy = 25.5 + row * 11.5;
          const owner = PIECES[`${col},${row}`];
          return (
            <g key={`${col}-${row}`}>
              <circle cx={cx} cy={cy} r="4.7" fill={owner === "k" ? "#ec5f95" : owner === "a" ? "#6f74d8" : "#f6f0fb"} />
              {owner && <path d={owner === "k" ? HEART : STAR} fill="#fff" transform={`translate(${cx - 3.1} ${cy - 3.1}) scale(0.26)`} />}
            </g>
          );
        }),
      )}
      <circle cx="15" cy="8.5" r="5" fill="#ec5f95" />
      <path d={HEART} fill="#fff" transform="translate(11.7 5.2) scale(0.28)" />
    </svg>
  );
}
