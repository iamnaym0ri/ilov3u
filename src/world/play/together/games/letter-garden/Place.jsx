import "./garden.css";

// Where the garden is: a box of earth on a small terrace, seen from above. A path of wide slabs runs down the middle
// (nothing crosses the words that stand on it); at the sides smaller stones, grass between them, a can and a pair of pots.
const SLABS = [[-14, 152], [158, 296], [302, 440], [446, 596], [602, 758], [764, 912]];
const SIDES = [[-14, 66], [72, 196], [202, 262], [268, 400], [406, 520], [526, 640], [646, 716], [722, 838], [844, 912]];
const TUFTS = [[24, 200], [392, 226], [30, 266], [396, 669], [18, 644], [388, 745], [34, 720]];
const slab = (x, w, [y0, y1]) => ({ x, y: y0, width: w, height: y1 - y0, rx: 9 });

/** The can and the pots stand there while it's your round; otherwise the row at the foot needs the room, and they're moved aside. */
export default function Place({ duo, state }) {
  return (
    <div className="garden-yard" data-tools={(state === "play" && duo?.myTurn) || undefined}>
      <svg viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice">
        {SLABS.map((at, i) => (
          <rect key={i} {...slab(64, 286, at)} className="garden-yard__stone" data-n={i % 2 || undefined} />
        ))}
        {SIDES.map((at, i) => (
          <g key={i} data-side="">
            <rect {...slab(-14, 72, at)} className="garden-yard__stone" data-n={i % 2 ? undefined : ""} />
            <rect {...slab(356, 72, [at[0] + (i ? 26 : 0), at[1] + 26])} className="garden-yard__stone" data-n={i % 3 ? undefined : ""} />
          </g>
        ))}
        <path className="garden-yard__crack" d="M12 236l12-9 3-12M398 318l-10 14 7 13M10 560l15 7 8 15M392 690l-13 10" />
        {TUFTS.map(([x, y], i) => (
          <g key={x + y} transform={`translate(${x} ${y})`}>
            <path className="garden-yard__tuft" d="M-7 5C-8 0-10-3-13-5M-3 5C-3-2-4-6-6-9M2 5C2-1 4-6 7-8M6 5c1-3 4-6 7-6" />
            {i % 3 === 1 && <circle className="garden-yard__dot" r="3.200" cx="-6" cy="-10" />}
            {i % 3 === 2 && <circle className="garden-yard__dot" data-c="" r="3.200" cx="7" cy="-9" />}
          </g>
        ))}
      </svg>
      {/* A can, from above: the rose on its long neck, the round belly, the bow of the handle. */}
      <svg className="garden-yard__can" viewBox="0 0 96 132">
        <path className="garden-yard__shade" d="M55 48c24 2 40 20 40 42 0 24-19 41-42 41-22 0-38-14-41-33Z" />
        <path className="garden-yard__belly" d="M42 54 45 22h8l3 32Z" />
        <path className="garden-yard__belly" d="M33 12c0-3 2-5 5-5h22c3 0 5 2 5 5 0 8-7 13-16 13s-16-5-16-13Z" />
        <path className="garden-yard__holes" d="M42 13h.1M49 16h.1M56 13h.1" />
        <circle className="garden-yard__belly" cx="49" cy="84" r="36" />
        <circle className="garden-yard__rim" cx="49" cy="84" r="27" />
        <path className="garden-yard__water" d="M24 77a26 26 0 0 1 50 0c-9 5-17 1-25 1s-16 4-25-1Z" />
        <path className="garden-yard__bow" d="M49 57v66" />
        <path className="garden-yard__bow" data-in="" d="M49 57v66" />
        <path className="garden-yard__light" d="M18 90a32 32 0 0 1 5-25" />
      </svg>
      <svg className="garden-yard__pots" viewBox="0 0 120 80">
        <ellipse className="garden-yard__shade" cx="44" cy="46" rx="33" ry="30" />
        <circle className="garden-yard__pot" cx="38" cy="38" r="29" />
        <circle className="garden-yard__earth" cx="38" cy="38" r="21" />
        <path className="garden-yard__leaf" d="M38 38C24 36 18 26 20 14 32 16 40 26 38 38ZM38 38C38 24 46 15 59 15 60 28 51 38 38 38ZM38 38c13-1 21 6 23 18-13 3-22-5-23-18ZM38 38c1 13-6 21-18 23-3-12 5-22 18-23Z" />
        <ellipse className="garden-yard__shade" cx="93" cy="62" rx="19" ry="17" />
        <circle className="garden-yard__pot" cx="89" cy="57" r="17" />
        <circle className="garden-yard__earth" cx="89" cy="57" r="11.500" />
      </svg>
    </div>
  );
}
