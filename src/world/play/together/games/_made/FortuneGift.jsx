import { SWATCHES } from "../../../games/luck/fortune/colours.js";
import { Painted, usePicture } from "../../../games/_solo/paint.jsx";
import { night } from "../_tables/parts.jsx";
import { BreakArt, CrumbArt, CrumbsArt, DishArt, HalfArt, ShadeArt, SlipEndArt, cookie } from "./cookie.jsx";

// A fortune cookie on a little plate: one folded shell with a crack through its middle. Opening
// breaks it in two, a few crumbs jump, and the slip rolls out with the words. The same parts close
// it again, so whoever writes it sees their words go in. What's drawn is in cookie.jsx: painted pictures, so that only they move.
const CRUMBS = [[150, 150, -46, -40, 5], [186, 146, 42, -52, 4], [160, 190, -70, 6, 6], [182, 204, 66, -8, 5], [168, 170, 8, -70, 4], [172, 226, -20, 40, 5]];
const share = (n, of) => `${((n / of) * 100).toFixed(3)}%`;

/** A picture at its place in the box all gifts are drawn in, 340 by 400 from -30. */
function Part({ id, box, className, style, now = true, children }) {
  const [x, y, w] = box;
  return <Painted now={now} id={`cookie:${id}`} box={box} width={Math.round(w * 1.25)} className={`ftg__part ${className ?? ""}`} style={{ left: share(x, 340), top: share(y + 30, 400), width: share(w, 340), height: "auto", ...style }}>{children}</Painted>;
}

export default function FortuneGift({ fortune, open, children }) {
  const long = (fortune?.text ?? "").length, dark = night();
  const end = usePicture(`cookie:end:${dark}`, <SlipEndArt dark={dark} />, [0, 0, 20, 120], 20);
  // (What isn't seen yet is painted after what is.)
  return (
    <span className="ftg" data-open={open || undefined}>
      <span className="ftg__things" aria-hidden="true">
        <Part id={`dish:${dark}`} box={[8, 262, 332, 126]}><DishArt dark={dark} /></Part>
        <Part now={false} id="crumbs" box={[116, 290, 110, 40]} className="ftg__left"><CrumbsArt /></Part>
        {["l", "r"].map((side) => <Part now={false} key={side} id={`shade:${side}`} box={[side === "l" ? 40 : 172, 272, 130, 38]} className={`ftg__shade ftg__shade--${side}`}><g transform={`translate(${side === "l" ? 40 : 172} 272) scale(1.300 1.260)`}><ShadeArt /></g></Part>)}
        {["l", "r"].map((side) => (
          <span key={side} className={`ftg__half ftg__half--${side}`}>
            <Part now={Boolean(open)} id={`half:${side}`} box={[side === "l" ? 38 : 158, 106, 144, 192]}><HalfArt side={side} /></Part>
            <Part now={Boolean(open)} id={`break:${side}`} box={[side === "l" ? 142 : 158, 112, 40, 130]} className="ftg__break"><BreakArt side={side} /></Part>
          </span>
        ))}
        <Part now={!open} id="whole" box={[38, 106, 264, 204]} className="ftg__whole">{cookie}</Part>
        {CRUMBS.map(([x, y, dx, dy, r], i) => (
          <Part key={i} id={`crumb:${i % 3}`} box={[0, 0, 16, 16]} className="ftg__crumb" style={{ left: share(x - r * 1.3, 340), top: share(y - r * 1.3 + 30, 400), width: share(r * 2.6, 340), "--dx": dx, "--dy": dy }}><CrumbArt kind={i} /></Part>
        ))}
      </span>
      <span className="ftg__slip" data-long={long > 90 || undefined} style={end ? { "--slip-end": `url("${end}")`, "--slip-wait": "none" } : undefined}>
        {children ?? (
          <>
            <span className="ftg__words">{fortune?.text}</span>
            {fortune?.colour && (
              <span className="ftg__lucky">
                <i style={{ background: SWATCHES[fortune.colour] ?? "#c9a8f5" }} />
                {fortune.colour}
                {fortune.thing ? `, and ${fortune.thing}` : ""}
              </span>
            )}
          </>
        )}
      </span>
    </span>
  );
}
