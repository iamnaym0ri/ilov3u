import { Face, Mark, useFaces } from "../../Players.jsx";
import Soft from "./Heart.jsx";
import "./live.css";

const NUDGE_AGAIN_MS = 10 * 60_000;

/**
 * "waiting for partner B to come in…": your two faces with a heart travelling between,
 * a line, and a nudge while they're away. `overlay` lays it over a paused board.
 */
export default function Waiting({ duo, title, line, overlay = false, children }) {
  const { me, them, names, here, match } = duo;
  const faces = useFaces();
  const nudgedRecently = match?.nudgedAt && Date.now() - Date.parse(match.nudgedAt) < NUDGE_AGAIN_MS;
  // (When it isn't this person's move, the bottom strip already offers the nudge.)
  const canNudge = !here && duo.active && duo.theirTurn && duo.myTurn;
  return (
    <div className="live-wait" data-overlay={overlay || undefined} role="status" aria-live="polite">
      <div className="live-wait__card">
        <div className="live-wait__pair" aria-hidden="true" data-here={here || undefined}>
          <Face owner={me} picture={faces.mine} />
          <span className="live-wait__path">
            <i /><i /><i /><i /><i />
            <span className="live-wait__heart" data-owner={me}>
              <Mark owner="a" />
            </span>
          </span>
          <Face owner={them} picture={faces.theirs} away={!here} />
        </div>
        <p className="live-wait__title">
          <Soft>{title}</Soft>
        </p>
        {line && <p className="live-wait__line">{line}</p>}
        {children}
        {canNudge && (
          <button type="button" className="duo-button duo-button--soft live-wait__nudge" disabled={nudgedRecently} onClick={duo.nudge}>
            {nudgedRecently ? "nudged ♡" : `nudge ${names[them] ?? "them"} ♡`}
          </button>
        )}
      </div>
    </div>
  );
}
