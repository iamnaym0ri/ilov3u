import "./four.css";

// Where they play: at a stall of the summer fair. Flags hang from the beam, a big wheel turns behind it; the board stands on the
// stall's counter, and what's said is on its front.
const FLAGS = [["#e0475f", 0], ["#ffd98a", 1], ["#9d7bd8", 2], ["#86c9b1", 3]];
/** One length of string with its flags, from (x0, 0) to (x1, 0). */
function Flags({ x0, x1, low, n, from = 0 }) {
  const at = (t) => [x0 + (x1 - x0) * t, 4 * low * t * (1 - t)];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const [[ax, ay], [bx, by]] = [at((i + 0.14) / n), at((i + 0.86) / n)];
        const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
        return <path key={i} d={`M${ax} ${ay}L${bx} ${by}L${mx + (by - ay) * -0.9} ${my + 23}Z`} data-c={FLAGS[(i + from) % 4][1]} />;
      })}
      <path className="four-fair__string" d={`M${x0} 0Q${(x0 + x1) / 2} ${low * 2} ${x1} 0`} />
    </>
  );
}
const WHEEL = Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * 6.2832), Math.sin((i / 10) * 6.2832)]);

export default function Place({ state }) {
  return (
    <div className="four-fair" data-open={state === "play" || state === "done" || undefined}>
      <i className="four-fair__lawn" />
      <svg className="four-fair__wheel" viewBox="-130 -130 260 260">
        <circle r="100" />
        <circle r="86" />
        <path d={WHEEL.map(([x, y]) => `M0 0L${x * 100} ${y * 100}`).join("")} />
        {WHEEL.map(([x, y], i) => (
          <circle key={i} className="four-fair__car" cx={x * 106} cy={y * 106} r="14" data-c={i % 4} />
        ))}
        <circle className="four-fair__hub" r="13" />
      </svg>
      <svg className="four-fair__tents" viewBox="0 0 414 260" preserveAspectRatio="xMidYMax slice">
        <g>
          <path className="four-fair__cloth" d="M92 40C84 78 50 104-6 116V260H190V116C134 104 100 78 92 40Z" />
          <path className="four-fair__stripe" d="M92 40C88 80 74 104 48 112V260H18V115C62 104 86 80 92 40ZM92 40C94 80 102 104 122 112V260H92ZM92 40C100 78 134 104 190 116V260H160V111C120 100 100 78 92 40Z" />
          <path className="four-fair__line" d="M92 40C84 78 50 104-6 116M92 40C100 78 134 104 190 116M92 40V18" />
          <path data-c="0" className="four-fair__flag" d="M92 18c10-5 16 4 27 0v14c-11 4-17-5-27 0Z" />
        </g>
        <g>
          <path className="four-fair__cloth" d="M366 96C360 124 334 142 300 150V260H432V150C398 142 372 124 366 96Z" />
          <path className="four-fair__stripe" d="M366 96C363 126 352 142 338 147V260H316V147C344 138 360 122 366 96ZM366 96C368 126 376 142 388 147V260H366ZM366 96C372 124 398 142 432 150V260H410V143C388 134 372 122 366 96Z" />
          <path className="four-fair__line" d="M366 96C360 124 334 142 300 150M366 96C372 124 398 142 432 150M366 96V80" />
          <path data-c="2" className="four-fair__flag" d="M366 80c8-4 12 3 20 0v11c-8 3-12-4-20 0Z" />
        </g>
      </svg>
      <svg className="four-fair__flags" viewBox="0 0 414 70" preserveAspectRatio="none">
        <Flags x0={-14} x1={208} low={21} n={8} />
        <Flags x0={208} x1={428} low={25} n={8} from={2} />
      </svg>
      <i className="four-fair__counter" />
    </div>
  );
}
