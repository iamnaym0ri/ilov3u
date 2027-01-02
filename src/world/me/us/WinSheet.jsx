// One little victory, or those of one stand by the road (round 15): what it was and when, and whether they'd like to celebrate it with the
// other one. That sends one quiet thing, a flag for their road, and their phone makes a small party of it; nothing is written into the
// chat, and nothing goes unless somebody taps here.
import { useEffect, useRef, useState } from "react";
import { EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { party } from "../../../shared/party.js";
import { haptic } from "../../../lib/native.js";
import { usePartnerCard } from "../../../lib/account.js";
import { useSession } from "../../../lib/session.js";
import { Burst } from "./celebrate.jsx";
import { nice } from "./DaysCard.jsx";
import { Trophy } from "./trophies.jsx";
import { useCelebrate } from "./useWins.js";

const Heart = () => (
  <svg viewBox="0 0 24 23" aria-hidden="true" focusable="false">
    <path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" fill="currentColor" />
  </svg>
);

function One({ flag, them, paired, act, alone }) {
  const [again, setAgain] = useState(0);
  const [going, setGoing] = useState(false);
  const [wrong, setWrong] = useState(null);
  const cup = useRef(null);
  const { cheer } = flag;
  const send = async () => {
    if (going) return;
    setGoing(true);
    setWrong(null);
    haptic("success");
    party({ from: cup.current, size: "small" });
    setAgain((n) => n + 1);
    try {
      await act.celebrate(flag);
    } catch {
      setWrong("that didn’t go out. try again in a moment");
    }
    setGoing(false);
  };
  return (
    <li className="fs-win__one">
      <button ref={cup} type="button" className="fs-win__cup" data-again={again || undefined} onClick={() => (haptic("light"), setAgain((n) => n + 1))} aria-label={`${flag.words}. touch it for a small surprise`}>
        <span key={again}><Trophy icon={flag.icon} level={flag.level} n={flag.n.toLocaleString("en-GB")} /></span>
        <Burst kind="stars" n={again} many={9} wide={0.9} />
      </button>
      <span className="fs-win__says">
      <b>{flag.words}</b>
      {flag.on && <small>{nice(flag.on, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</small>}
      </span>
      <span className="fs-win__act" data-wrong={wrong ? "" : undefined}>
      {cheer ? (
        <>
          <span className="fs-win__sent"><Heart /><span>{cheer.mine ? `sent to ${them}${alone ? ", with a little party" : ""}` : `${them} celebrated this with you`}</span></span>
          {cheer.mine && <button type="button" className="fs-win__back" onClick={() => (haptic("light"), act.back(cheer.id).catch(() => setWrong("that didn’t work. try again in a moment")))}>take it back</button>}
        </>
      ) : (
        paired && (
          <>
            <button type="button" className="fs-win__go" onClick={send}><Heart />celebrate with {them}</button>
            {alone && <p className="fs-win__note">a little party on {them}’s phone, and a heart on this flag for both of you</p>}
          </>
        )
      )}
      {wrong && <p className="fs-win__note" role="status">{wrong}</p>}
      </span>
    </li>
  );
}

/** `won`: null (shut), or the flags of one stand, each as wins.js flagsOf gives them. */
export default function WinSheet({ won, onClose }) {
  const last = useRef(won);
  useEffect(() => void (won && (last.current = won)), [won]);
  const shown = won ?? last.current ?? [];
  const session = useSession().data;
  const them = usePartnerCard().data?.name?.trim() || "your person";
  const act = useCelebrate();
  return (
    <EditSheet open={Boolean(won)} title={shown.length > 1 ? "little victories" : "a little victory"} onClose={onClose} doneOnly>
      <ul className={`fs-win${shown.length > 1 ? " fs-win--many" : ""}`}>
        {[...shown].reverse().map((flag) => <One key={flag.name} flag={flag} them={them} paired={Boolean(session?.partner)} act={act} alone={shown.length === 1} />)}
      </ul>
    </EditSheet>
  );
}
