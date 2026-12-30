import { feel } from "../../../games/_solo/feel.js";
import Soft from "./Heart.jsx";
import "./live.css";

const NUDGE_AGAIN_MS = 10 * 60_000;

const CUP = "M8 14h40c.8 12-1.200 22.500-6 29-2.800 3.800-7.200 5.500-14 5.500S16.800 46.800 14 43C9.200 36.500 7.200 26 8 14Z";
const HANDLE = "M46.500 19.500c8.500-2.500 13.500 2 12 8.500-1.500 6.200-8 9.500-15.500 8.200";
/** One of the two cups: its owner's colour and mark. */
const Cup = ({ x, flip = false, owner, children }) => (
  <g transform={`translate(${x} 58)`}>
    <g className="bo-cup" data-owner={owner} transform={flip ? "translate(56 0) scale(-1 1)" : undefined}>
      <path className="bo-cup__line" d={HANDLE} strokeWidth="8.500" />
      <path className="bo-cup__grip" d={HANDLE} />
      <path className="bo-cup__body" d={CUP} />
      <path className="bo-cup__shade" d="M40 16c1 14-1 24-6.500 31 4.800-.9 7.500-2.600 8.800-4.600 4.400-6.400 6.200-16 5.700-27Z" />
      <path className="bo-cup__shine" d="M14.500 22c.3 7 1.600 12.500 4 17" />
      <path className="bo-cup__tea" d="M9 14.200c10 3.600 28 3.600 38 0-2-3.400-36-3.400-38 0Z" />
    </g>
    {children}
  </g>
);
const HEART = "M0 6.500C-6.500 2.200-8.500-.8-8.500-4.200-8.500-7-6.400-9-3.900-9-2.200-9-.8-8.100 0-6.600.8-8.100 2.200-9 3.900-9c2.500 0 4.600 2 4.600 4.800C8.500-.8 6.500 2.200 0 6.500Z";
const STAR = "M0-9.500 2.700-3.300 9.300-2.600 4.300 1.800 5.700 8.300 0 5 -5.700 8.300-4.300 1.800-9.300-2.600-2.700-3.300Z";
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
  const nudgedRecently = match?.nudgedAt && Date.now() - Date.parse(match.nudgedAt) < NUDGE_AGAIN_MS;
  // (When it isn't this person's move, the bottom strip already offers the nudge.)
  const canNudge = !here && duo.active && duo.theirTurn && duo.myTurn;
  return (
    <div className="live-wait" data-overlay={overlay || undefined} role="status" aria-live="polite">
      <div className="live-wait__card">
        <svg className="bo-tea" viewBox="0 0 220 136" data-here={here || undefined} aria-hidden="true">
          <ellipse className="bo-tray bo-tray--under" cx="110" cy="112" rx="104" ry="20" />
          <ellipse className="bo-tray" cx="110" cy="106" rx="104" ry="20" />
          <ellipse className="bo-tray bo-tray--in" cx="110" cy="105.500" rx="91" ry="14.500" />
          <Cup x={26} owner={me}>
            <path className="bo-cup__mark" data-owner={me} transform="translate(26 32)" d={me === "a" ? HEART : STAR} />
            <Steam />
          </Cup>
          <Cup x={138} flip owner={them}>
            <path className="bo-cup__mark" data-owner={them} transform="translate(30 32)" d={them === "a" ? HEART : STAR} />
            <Steam />
            <g className="bo-lid" data-owner={them}>
              <path className="bo-lid__dish" d="M1 11.500C6 5.500 16 3 28 3s22 2.500 27 8.500c1.400 1.700.4 3.500-2 3.500H3C.6 15-.4 13.200 1 11.500Z" />
              <path className="bo-lid__foot" d="M19 3.200c0-3.600 18-3.600 18 0" />
              <path className="bo-cup__shine" d="M9 9.800c3-2 7-3.300 11-3.900" />
            </g>
          </Cup>
          <path className="bo-tea__thread" d="M80 90C92 108 98 92 108 101 118 110 128 96 140 90" />
          <path className="bo-tea__knot" transform="translate(110 100)" d={HEART} />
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
