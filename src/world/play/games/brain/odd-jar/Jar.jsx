// One jar, drawn from its details: glass, what's in it, a cork, a label, and the little things on it.
const LIQUID = { lilac: ["#b79be0", "#9474c6"], pink: ["#f092b0", "#d56488"], mint: ["#8ccfae", "#5aa684"], honey: ["#f4c55c", "#d99a33"] };
const GLASS = "#5b4a7d";

const PICTURE = {
  leaf: (
    <g fill="none" stroke="#3f7a55" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M31 71.500C29 60 35 50.500 51 49.500 51.500 64 44 72.500 31 71.500Z" fill="#8fc795" />
      <path d="M28 75.500C34 68 38.500 63 44.500 57" />
      <path d="M36.500 65.500v-6M36.500 65.500l6.200.3" strokeWidth="1.700" />
    </g>
  ),
  flower: (
    <g stroke="#a83e63" strokeWidth="2" strokeLinejoin="round">
      <path
        d="M40 59.500C35.500 55.500 36 49.500 40 48.500S44.500 55.500 40 59.500ZM41 60.300C43 54.600 49 53.300 51.200 56.800S46.800 62.600 41 60.300ZM40.700 61.800C46.700 61.900 49.800 67 47.200 70.200S40.200 67.600 40.700 61.800ZM39.300 61.800C39.800 67.600 35.400 73.400 32.800 70.200S33.300 61.900 39.300 61.800ZM39 60.300C33.200 62.600 26.600 60.300 28.800 56.800S37 54.600 39 60.300Z"
        fill="#f6a3bd"
      />
      <circle cx="40" cy="60.600" r="3.700" fill="#f7cf6b" stroke="#b07a25" strokeWidth="1.700" />
    </g>
  ),
  mushroom: (
    <g strokeLinejoin="round" strokeWidth="2.200">
      <path d="M36.500 60.500c.4 5-.6 8.500-2.200 11.500 3.400 2.200 8 2.200 11.400 0-1.600-3-2.600-6.500-2.200-11.500Z" fill="#fbeeda" stroke="#8a6146" />
      <path d="M27.500 61.500C27.500 41.500 52.500 41.500 52.500 61.500 45 64 35 64 27.500 61.500Z" fill="#dd4a5f" stroke="#8c1f38" />
      <path d="M34 56.200a2.300 2.300 0 1 0 .1 0ZM44.500 53.200a2.700 2.700 0 1 0 .1 0Z" fill="#fff3ea" />
    </g>
  ),
  heart: <path d="M40 72.500C31.500 67 27.500 62.300 27.500 57 27.500 49.500 37 47.500 40 54 43 47.500 52.500 49.500 52.500 57 52.500 62.300 48.500 67 40 72.500Z" fill="#ef7f9c" stroke="#a5294d" strokeWidth="2.200" strokeLinejoin="round" />,
};

export default function Jar({ d }) {
  const [light, deep] = LIQUID[d.liquid];
  return (
    <svg viewBox="0 0 80 104" className="oj-jar" aria-hidden="true">
      {/* the glass, then what stands in it */}
      <path d="M27 20h26v9c0 3.500 2 5.500 6 7.500 7.500 4 12 9.500 12 18.500v33c0 8-4.500 12-12 12H21c-7.500 0-12-4-12-12V55c0-9 4.500-14.500 12-18.500 4-2 6-4 6-7.500Z" fill="#f4f1ff" />
      <path d="M11 47.500C20 44 29 51 40 47.500S61 44 69 47.500C70.300 50 71 52.500 71 55v33c0 8-4.500 12-12 12H21c-7.500 0-12-4-12-12V55c0-2.700.6-5.200 2-7.500Z" fill={light} />
      <path d="M71 78v10c0 8-4.500 12-12 12H21c-7.500 0-12-4-12-12v-4c12 7 48 7 62-6Z" fill={deep} opacity=".75" />
      <path d="M27 20h26v9c0 3.500 2 5.500 6 7.500 7.500 4 12 9.500 12 18.500v33c0 8-4.500 12-12 12H21c-7.500 0-12-4-12-12V55c0-9 4.500-14.500 12-18.500 4-2 6-4 6-7.500Z" fill="none" stroke={GLASS} strokeWidth="3" strokeLinejoin="round" />
      <path d="M15.500 58c0-6 2.500-10 7-13" fill="none" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" opacity=".9" />
      {/* the cork: it pops out when the jar is found */}
      <g className="oj-cork">
        <path d="M26 5.500h28l-2 16.500H28Z" fill="#d9a873" stroke="#7d5439" strokeWidth="2.800" strokeLinejoin="round" />
        <path d="M30.500 11h19" stroke="#8f623f" strokeWidth="2.200" strokeLinecap="round" />
        {d.cork === 2 && <path d="M31.500 16.300h17" stroke="#8f623f" strokeWidth="2.200" strokeLinecap="round" />}
      </g>
      {/* the neck: a ribbon, a wax seal */}
      {d.ribbon === "bow" && (
        <g fill="#d9304f" stroke="#7f1231" strokeWidth="2" strokeLinejoin="round">
          <path d="M25.500 24.500h29v6h-29Z" />
          <path d="M55 27.500C59 20.500 67.500 19.500 68.500 24S61 30 55 27.500ZM55 27.500c6.500 1.500 10.500 6 9 10.500-5-.6-9-5-9-10.500Z" />
          <circle cx="55" cy="27.500" r="2.800" />
        </g>
      )}
      {d.seal === "round" && <circle cx="40" cy="37.500" r="5" fill="#8d6bc0" stroke="#4d3480" strokeWidth="1.900" />}
      {d.seal === "diamond" && <path d="m40 31.300 6 6.200-6 6.200-6-6.200Z" fill="#8d6bc0" stroke="#4d3480" strokeWidth="1.900" strokeLinejoin="round" />}
      {/* the label */}
      <path d="M22 45.500c0-1.200.8-2 2-2h32c1.200 0 2 .8 2 2V76c0 1.200-.8 2-2 2H24c-1.200 0-2-.8-2-2Z" fill="#fffaf0" stroke="#c9ae8e" strokeWidth="1.600" />
      <g transform={d.flip ? "translate(80 0) scale(-1 1)" : undefined}>{PICTURE[d.label]}</g>
      {Array.from({ length: d.dots }, (_, i) => (
        <circle key={i} cx={40 + (i - (d.dots - 1) / 2) * 11} cy="88.500" r="3.200" fill="#fff" stroke={GLASS} strokeWidth="1.900" />
      ))}
    </svg>
  );
}
