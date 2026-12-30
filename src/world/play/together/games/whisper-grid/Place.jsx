import "./whisper.css";

// Where one whispers: a lavender field early in the morning, the sun just up behind the hills, dew everywhere.
const ROWS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
const STEMS = [[16, 0, 0.92], [40, -5, 1], [66, 5, 0.8]];

/** Three stems of lavender for a corner; they nod a little. */
function Lavender({ side }) {
  return (
    <svg className="wg-dawn__stems" data-side={side} viewBox="0 0 84 190">
      {STEMS.map(([x, lean, tall], i) => (
        <g key={x} className="wg-dawn__stem" style={{ "--late": `${-i * 1.3}s` }}>
          <g transform={`translate(${x} 192) rotate(${lean}) scale(${tall})`}>
            <path className="wg-dawn__green" d="M0 0C-2-40 1-80 0-128M0-34c-9-4-15-14-16-26M0-22c8-4 14-13 16-24" />
            {[0, 1, 2, 3, 4].map((n) => (
              <path key={n} className="wg-dawn__bud" d={`M0 ${-104 - n * 14}c-11 1-${13 - n * 1.6}-7-${11 - n * 1.5}-13 6-1 ${10 - n} 3 ${11 - n * 1.5} 9 1-6 5-10 ${11 - n * 1.5}-9 2 6 0 14-${11 - n * 1.5} 13Z`} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

/** (The stems bend aside when it's the other one's turn: the row at the foot needs the room.) */
export default function Place({ duo, state }) {
  return (
    <div className="wg-dawn" data-mine={(state === "play" && duo?.myTurn) || undefined}>
      <svg className="wg-dawn__land" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice">
        <circle className="wg-dawn__ring" cx="207" cy="126" r="86" />
        <circle className="wg-dawn__sun" cx="207" cy="126" r="54" />
        <path className="wg-dawn__cloud" d="M84 50c2-9 14-11 18-4 5-8 19-6 20 3 8-1 11 9 3 11H87c-8 0-9-9-3-10ZM318 96c2-8 12-10 16-3 5-7 17-5 18 3 7-1 10 8 3 10h-34c-7 0-8-8-3-10Z" />
        <path className="wg-dawn__far" d="M-10 196V142c38-22 84-26 128-8 34-24 88-24 122 2 46-24 116-20 184 6v56Z" />
        <path className="wg-dawn__near" d="M-10 214v-30c60-22 128-20 190 0 74-20 156-20 244 2v28Z" />
        <path className="wg-dawn__wood" d="M34 190c-7 0-9-7-5-11-4-7 7-12 10-6 5-3 11 3 7 8 4 5-1 9-6 9ZM376 190c-7 0-9-7-5-11-4-7 7-12 10-6 5-3 11 3 7 8 4 5-1 9-6 9Z" />
        <path className="wg-dawn__field" d="M-10 200c140-12 290-12 434 0v700H-10Z" />
        {ROWS.map((n) => (
          <path key={n} className="wg-dawn__row" d={`M${207 + n * 19 - 3} 196L${207 + n * 118 - 30} 900H${207 + n * 118 + 30}L${207 + n * 19 + 3} 196Z`} />
        ))}
      </svg>
      <Lavender side="left" />
      <Lavender side="right" />
    </div>
  );
}
