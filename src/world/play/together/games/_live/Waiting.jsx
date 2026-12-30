import { feel } from "../../../games/_solo/feel.js";
import { PaintedIn } from "../../../games/_solo/paint.jsx";
import { TrayArt } from "../../../games/luck/cups/porcelain.jsx";
import Soft from "./Heart.jsx";
import { CupArt, KnotArt, SaucerArt } from "./tea.jsx";
import "./live.css";

const NUDGE_AGAIN_MS = 10 * 60_000;
const THREAD = "M80 88C92 108 98 93 108 102 118 111 128 97 140 88";

/** One of the two cups, in its owner's colour (tea.jsx). */
const Cup = ({ x, flip = false, owner, children }) => (
  <g transform={`translate(${x} 58)`}>
    <PaintedIn id={`wait:cup:${owner}:${flip}`} box={[-10, 0, 76, 52]} scale={1.2}><CupArt owner={owner} flip={flip} /></PaintedIn>
    {children}
  </g>
);
const Steam = () => (
  <g className="bo-steam">
    <path d="M20 4c-4-5 3.500-8 0-14" />
    <path d="M33 3c-4-5 3.500-8 0-14" />
  </g>
);

/**
 * "waiting for them to come in…": a tray with two cups, a red thread from handle to handle. Yours steams; theirs is kept warm under
 * its saucer until they're here. A line, and a nudge while they're away. `overlay` lays it over a paused board.
 */
export default function Waiting({ duo, title, line, overlay = false, children }) {
  const { me, them, names, here, match } = duo;
  const dark = document.documentElement.dataset.scheme === "dark";
  const nudgedRecently = match?.nudgedAt && Date.now() - Date.parse(match.nudgedAt) < NUDGE_AGAIN_MS;
  // (When it isn't this person's move, the bottom strip already offers the nudge.)
  const canNudge = !here && duo.active && duo.theirTurn && duo.myTurn;
  return (
    <div className="live-wait" data-overlay={overlay || undefined} role="status" aria-live="polite">
      <div className="live-wait__card">
        <svg className="bo-tea" viewBox="0 0 220 136" data-here={here || undefined} aria-hidden="true">
          <PaintedIn id={`wait:tray:${dark}`} box={[-20, 0, 440, 130]} scale={0.62} x={-1} y={80} width={222} height={66}><TrayArt dark={dark} /></PaintedIn>
          <ellipse className="bo-tea__shade" cx="58" cy="105.500" rx="19" ry="3.600" />
          <ellipse className="bo-tea__shade" cx="170" cy="105.500" rx="19" ry="3.600" />
          <Cup x={26} owner={me}>
            <Steam />
          </Cup>
          <Cup x={138} flip owner={them}>
            <Steam />
            <g className="bo-lid">
              <PaintedIn id={`wait:saucer:${them}`} box={[0, 0, 60, 18]} scale={1.2} x={-2} y={-1}><SaucerArt owner={them} /></PaintedIn>
            </g>
          </Cup>
          <path className="bo-tea__thread bo-tea__thread--under" d={THREAD} />
          <path className="bo-tea__thread" d={THREAD} />
          <path className="bo-tea__thread bo-tea__thread--lit" d={THREAD} />
          <PaintedIn id="wait:knot" box={[0, 0, 24, 24]} scale={1.2} x={98} y={90}><KnotArt /></PaintedIn>
        </svg>
        <p className="live-wait__title">
          <Soft>{title}</Soft>
        </p>
        {line && (
          <p className="live-wait__line">
            <Soft>{line}</Soft>
          </p>
        )}
        {children}
        {canNudge && (
          <button type="button" className="duo-button duo-button--soft live-wait__nudge" disabled={nudgedRecently} onClick={() => (feel("tap"), duo.nudge())}>
            {nudgedRecently ? "nudged" : `nudge ${names[them] ?? "them"}`}
          </button>
        )}
      </div>
    </div>
  );
}
