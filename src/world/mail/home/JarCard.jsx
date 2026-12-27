import { useEffect, useRef, useState } from "react";
import { FeelingFace, feelVars } from "../../me/us/Feeling.jsx";
import { olderFeeling, todayOf, usFeelingByKey } from "../../../../shared/feelings.js";
import { useDailyStyle } from "../../../shared/DailyStyle.jsx";
import { haptic } from "../../../lib/native.js";
import { useSoft } from "../soft.jsx";
import Jar from "../Jar.jsx";
import { rectOf } from "../Reveal.jsx";

// The note jar on the page. It's just there, whenever they need one (the owner, 26 Dec): it never says that something
// was added, it only knows how many are inside. A tap on it pulls a note out, straight into the middle of the screen.
// Each thing that happens to it is one `act` (jar.css); `act` from above is what the open note asks for.

const ACT_MS = { pull: 920, back: 680, arrive: 1560, no: 640 };
const DAY = 86_400_000;

/** When something in the core's words happened, in ms: seconds, ms, a date's text, or `{ at }` with one of those. */
const momentOf = (value) => {
  const at = value && typeof value === "object" ? value.at : value;
  if (at == null) return null;
  const n = typeof at === "number" ? (at < 1e12 ? at * 1000 : at) : Date.parse(at);
  return Number.isFinite(n) ? n : null;
};
/** Whether nobody has looked in for more than a day while notes wait. `since`: how long the oldest has. */
export function longSince({ total = 0, last = null } = {}, since = null, now = Date.now()) {
  const from = momentOf(last) ?? momentOf(since);
  return total > 0 && from !== null && now - from > DAY;
}

export default function JarCard({ jar, since, act, onPull }) {
  const { current, open: openFeeling } = useDailyStyle();
  const card = useRef(null);
  const art = useRef(null);
  const [playing, setPlaying] = useState(null);
  const timer = useRef(0);
  const data = jar.data;
  const total = data?.total ?? 0;
  const empty = jar.isSuccess && !total;
  const play = (name) => {
    clearTimeout(timer.current);
    setPlaying(null);
    requestAnimationFrame(() => setPlaying(name));
    timer.current = setTimeout(() => setPlaying(null), ACT_MS[name] + 30);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!act) return undefined;
    const wait = setTimeout(() => play(act.name), act.name === "no" ? 420 : 0);
    return () => clearTimeout(wait);
  }, [act]);
  // A note joined while they were looking: it drops in through the lid, and that's all.
  const had = useRef(null);
  useEffect(() => {
    if (!jar.isSuccess) return;
    if (had.current != null && total > had.current) play("arrive");
    had.current = total;
  }, [jar.isSuccess, total]);

  const pull = () => {
    if (empty) {
      haptic("light");
      play("no");
      return;
    }
    play("pull");
    onPull(rectOf(art.current?.querySelector(".jar"), { x: 0.32, y: 0.14, w: 0.36, h: 0.12 }));
  };

  const inside = `${total} little ${total === 1 ? "note" : "notes"} inside`;
  const line = jar.isPending ? "a little love is waiting…" : empty ? "nothing in it right now. it fills up by itself, a note at a time." : `${inside}, for whenever you need one.`;
  const gentle = longSince(data, since);
  // Today's, as the Us tab has it: any of the sixteen. (Notes are written for eight of them; on the other days any may come.)
  const picked = usFeelingByKey[todayOf(current).feeling];
  const words = !picked ? "a note for your mood" : olderFeeling(picked.key) ? "picked for your mood" : `you’re feeling ${picked.label}`;
  useSoft(card);
  return (
    <section ref={card} className="app-card mail-jar" id="note-jar" aria-labelledby="mail-jar-title" data-soft="jar" data-motion-region="" data-empty={empty || undefined}>
      <button type="button" ref={art} className="mail-jar__jar" onClick={pull} aria-label={empty ? "the note jar, empty right now" : `the note jar: pull a note. ${inside}`}>
        {/* (The two on top wear their heart for good looks; nothing here says what's new.) */}
        <Jar total={total} fresh={Math.min(2, total)} act={playing} />
      </button>
      <div className="mail-jar__words">
        <h2 id="mail-jar-title" className="mail-jar__title">
          a little jar, just for u
        </h2>
        <p className="mail-jar__line">{line}</p>
        {!empty && (
          <button type="button" className="mail-jar__pull" onClick={pull}>
            pull a note
          </button>
        )}
      </div>
      {gentle && (
        <p className="mail-jar__gentle" data-soft="gentle">
          it’s been a little while. one of them might be just right for today ♡
        </p>
      )}
      <button type="button" className="mail-jar__mood" data-soft="mood" style={feelVars(picked?.key)} onClick={openFeeling}>
        {picked ? <FeelingFace feeling={picked.key} size={24} /> : <MoodFace />}
        {words}
        <Chevron />
      </button>
    </section>
  );
}
const MoodFace = () => (
  <svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
    <circle cx="8" cy="8" r="6" />
    <path d="M6 6.6v.5M10 6.6v.5M5.6 9.6q2.4 2 4.8 0" />
  </svg>
);
export const Chevron = () => (
  <svg className="mail-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 2.5 8 6 4.5 9.5" />
  </svg>
);
