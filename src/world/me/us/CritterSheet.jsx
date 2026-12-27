// "who are you?" (round 4): the little one who stands for this person, picked from three small worlds they live in: a
// meadow, the hills of the old stories, and a kitchen shelf. A tap is the choice: it's kept in this person's own sealed card
// and their partner sees it at once. On the little stage at the top the chosen one comes walking in and tries out its moves,
// then waits the way this person likes ("sit" or "stand", `stance` in the same card): that's how it waits in the picture of
// the two of them as well. Two of a kind may go together.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { namesKey, readCard, saveCard, shareCardInSpace } from "../../../lib/account.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import Sheet from "../../chat/theme/Sheet.jsx";
import { CRITTER_SHELVES, Critter, critterOf, goneFriend, isCritter, stanceOf, stepTime } from "./critters.jsx";
import "./critters.css";
import "./critterSheet.css";

/** Where the five who left in round 4 went: said once, before a new one is picked. */
const WENT = {
  sheep: "your sheep went home to its meadow.",
  pup: "your pup found a garden to dig in.",
  koala: "your koala fell asleep in its favourite tree.",
  frog: "your frog found a pond of its own.",
  hedgehog: "your hedgehog curled up under the leaves.",
};
const ASKED = "new-friend-asked";
/** Whoever had one of the five is asked once who comes along now: `open` opens the sheet, a moment after the page is there. */
export function useNewFriend(card, open) {
  const gone = goneFriend(card);
  useEffect(() => {
    if (!gone || localStore.getItem(ASKED) === gone) return undefined;
    const timer = setTimeout(() => {
      localStore.setItem(ASKED, gone);
      open();
    }, 1400);
    return () => clearTimeout(timer);
  }, [gone]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** What the chosen one shows when it has just come: [what it does, for how long]. Then it waits. */
const MOVES = [["walk", 1500], ["wave", 1700], ["happy", 1700]];
const does = (what) => ({ walking: what === "walk", wave: what === "wave", sit: what === "sit", mood: what === "happy" ? "happy" : "awake" });

/** The one who was picked, on its way in from the left; `stance` is how it waits. */
function Mine({ name, stance, size, greet }) {
  const [step, setStep] = useState(() => (greet && !still() ? 0 : MOVES.length));
  const way = useRef(null);
  const speed = size * 0.44; // points a second: a stroll
  useEffect(() => {
    if (step >= MOVES.length) return undefined;
    const timer = setTimeout(() => setStep((n) => n + 1), MOVES[step][1]);
    return () => clearTimeout(timer);
  }, [step]);
  useLayoutEffect(() => {
    if (step !== 0) return undefined;
    // The ground goes by at the speed of its steps, so no foot slides.
    const ms = MOVES[0][1];
    const run = way.current.animate([{ transform: `translateX(${(-speed * ms) / 1000}px)` }, { transform: "none" }], { duration: ms });
    const seen = way.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    return () => (run.cancel(), seen.cancel());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className="crit-stage__me" tabIndex={-1} onClick={() => (haptic("light"), setStep(MOVES.length - 1))}>
      <span ref={way}>
        <Critter name={name} size={size} {...does(MOVES[step]?.[0] ?? stance)} step={stepTime(name, size, speed)} />
      </span>
    </button>
  );
}

/** The switch: two words, and a thumb that goes to the one that's true. */
function Stance({ value, onChange }) {
  return (
    <div className="crit-stance" role="radiogroup" aria-label="how your little one waits in the picture of you two">
      <span className="crit-stance__thumb" data-at={value} aria-hidden="true" />
      {["sit", "stand"].map((one) => (
        <button key={one} type="button" role="radio" aria-checked={value === one} onClick={() => onChange(one)}>
          {one}
        </button>
      ))}
    </div>
  );
}

const EACH = 94; // how much room each has on its shelf (there's always one half in sight at the edge: more to come)
const TALL = 134;
const INK = "#46152a";
/** The small world of a shelf, as wide as all who live in it. */
function Land({ kind, wide }) {
  const tops = (from, by, high) => {
    let d = `M0 ${from}`;
    for (let x = 0; x < wide; x += by * 2) d += `q${by / 2} ${-high} ${by} 0t${by} 0`;
    return `${d}V${TALL}H0Z`;
  };
  const every = (n, off, draw) => Array.from({ length: Math.ceil(wide / n) + 1 }, (_, i) => <g key={i} transform={`translate(${off + i * n} 0)`}>{draw(i)}</g>);
  return (
    <svg className="crit-land" width={wide} height={TALL} viewBox={`0 0 ${wide} ${TALL}`} aria-hidden="true">
      {kind === "animals" && (
        <>
          <path d={tops(70, 92, 22)} fill="var(--c-back)" />
          {every(236, 150, () => <path d="M0 42a8 8 0 0 1 1-16A11 11 0 0 1 22 23a9 9 0 0 1 12 10 5 5 0 0 1-1 9Z" fill="#fff" opacity=".75" />)}
          <path d={tops(93, 74, 7)} fill="var(--c-ground)" />
          {every(104, 0, (i) => (
            <g fill="none" stroke="var(--c-deep)" strokeWidth="2" strokeLinecap="round">
              <path d={i % 2 ? "M-2 100l-2-5M2 100l1-6M6 100l3-4" : "M-3 103l-2-4M1 103l1-5"} />
              {i % 3 === 1 && <path d="M8 110v-7" />}
              {i % 3 === 1 && <path d="M8 97.600h.01M4.900 99.900h.01M11.100 99.900h.01M6.100 103.500h.01M9.900 103.500h.01" stroke="#fffaf0" strokeWidth="3.600" />}
              {i % 3 === 1 && <path d="M8 100.800h.01" stroke="#f6b93e" strokeWidth="3" />}
            </g>
          ))}
        </>
      )}
      {kind === "tales" && (
        <>
          {every(150, 40, (i) => <path d={i % 2 ? "M0 16l1.1 2.7 2.9.2-2.2 1.9.7 2.8L0 22l-2.5 1.6.7-2.8L-4 18.9l2.9-.2Z" : "M0 30h.01M64 20h.01M30 11h.01"} fill="#fff4cf" stroke="#fff4cf" strokeWidth={i % 2 ? 0 : 2.6} strokeLinecap="round" />)}
          <path d={tops(72, 110, 20)} fill="var(--c-back)" />
          {/* a small castle, far away; the firs in front of it */}
          <path transform="translate(334 22)" d="M0 40V14l-3-3V4h4v3h4V4h4v3h4V4h4v7l-3 3v8h9V10l-2.500-2.500V2L30-7l9.500 9v5.500L37 10v12h9v-8l-3-3V4h4v3h4V4h4v3h4V4h4v7l-3 3v26Z" fill="var(--c-far)" />
          <path transform="translate(334 22)" d="M27 40v-7a3 3 0 0 1 6 0v7M29 14h2M7 21h2M52 21h2" fill="none" stroke="#ffe39a" strokeWidth="2.400" strokeLinecap="round" />
          {every(188, 98, () => <path d="M0 46l9 14h-5l8 13h-6l7 12H-13l7-12h-6l8-13h-5Z" fill="var(--c-far)" />)}
          <path d={tops(93, 88, 7)} fill="var(--c-ground)" />
          {every(208, 104, () => (
            <g stroke={INK} strokeWidth="1.500" strokeLinejoin="round">
              <path d="M-1.600 101h3.200v-6h-3.200Z" fill="#fff1da" />
              <path d="M-6 96c0-4 2.600-6.500 6-6.500S6 92 6 96Z" fill="#d6304f" />
            </g>
          ))}
        </>
      )}
      {kind === "novel" && (
        <>
          {every(52, 26, (i) => <path d={i % 2 ? "M0 24l5 5-5 5-5-5Z" : "M0 58l5 5-5 5-5-5Z"} fill="var(--c-back)" />)}
          {every(208, 0, () => (
            <g fill="var(--c-far)">
              <path d="M-15 94c-4-3-5-9-4-15 1-7 6-11 12-11h8c5 0 10 4 11 10l9-6c1 5-2 11-8 14 0 4-1 6-3 8Z" />
              <path d="M-12 66c1-4 5-6 9-6s8 2 9 6ZM-3 59a2.600 2.600 0 1 1 .01 0Z" />
            </g>
          ))}
          <path d={`M0 94H${wide}V112H0Z`} fill="var(--c-ground)" />
          <path d={`M0 94H${wide}M0 112H${wide}`} stroke="var(--c-deep)" strokeWidth="2" />
          <path d={`M0 112H${wide}V${TALL}H0Z`} fill="var(--c-foot)" />
          {every(26, 0, () => <path d="M0 113c0 11 26 11 26 0Z" fill="var(--c-lace)" />)}
        </>
      )}
    </svg>
  );
}

function Shelf({ shelf, chosen, theirs, partnerName, onChoose }) {
  const row = useRef(null);
  // It opens with the chosen one in sight (once the sheet has a width: a frame later, still on its way up); from then on
  // it stays where the finger left it.
  useEffect(() => {
    const at = shelf.kinds.findIndex((c) => c.key === chosen);
    const frame = requestAnimationFrame(() => {
      const node = row.current;
      if (at > 0 && node) node.scrollLeft = at * EACH - (node.clientWidth - EACH) / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="crit-shelf" data-shelf={shelf.key} aria-label={shelf.label}>
      <h3>{shelf.label}</h3>
      <div ref={row} className="crit-shelf__row">
        <div className="crit-shelf__in" style={{ width: shelf.kinds.length * EACH + 16 }}>
          <Land kind={shelf.key} wide={Math.max(560, shelf.kinds.length * EACH + 16)} />
          {shelf.kinds.map((c) => {
            const on = c.key === chosen;
            const taken = c.key === theirs;
            return (
              <button key={c.key} type="button" role="radio" aria-checked={on} aria-label={`${c.label}${taken ? `, ${partnerName} has this one` : ""}`} onClick={() => onChoose(c.key)}>
                <span className="crit-shelf__glow" aria-hidden="true" />
                <Critter name={c.key} size={86} still={!on} />
                <span className="crit-shelf__name">{taken ? partnerName : c.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default function CritterSheet({ open, onClose, card, partner, partnerName }) {
  const queryClient = useQueryClient();
  const [mine, setMine] = useState(() => critterOf(card, partner));
  const [stance, setStance] = useState(() => stanceOf(card));
  const [gone, setGone] = useState(null);
  const [round, setRound] = useState(0);
  useLayoutEffect(() => {
    if (!open) return;
    const now = readCard();
    setMine(critterOf(now, partner));
    setStance(stanceOf(now));
    setGone(goneFriend(now));
    setRound(0);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  const theirs = critterOf(partner, card, "bunny", "cat");
  const save = (patch) => {
    haptic("light");
    const now = readCard() ?? {};
    saveCard({ ...now, ...patch, skipName: !now.name });
    // Shown here at once; it goes to them behind (again with the next catch-up, when offline).
    shareCardInSpace()
      .catch(() => {})
      .finally(() => queryClient.invalidateQueries({ queryKey: namesKey }));
  };
  const choose = (key) => {
    setRound((n) => n + 1); // (the one that's already chosen shows its moves again)
    if (key === mine && isCritter(readCard()?.critter)) return;
    setMine(key);
    setGone(null);
    save({ critter: key });
  };
  const stand = (next) => {
    if (next === stance) return;
    setStance(next);
    save({ stance: next });
  };
  const stage = (
    <div className="crit-top">
      <div className="crit-stage">
        <svg className="crit-stage__land" viewBox="0 0 382 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle cx="322" cy="42" r="17" fill="#ffd873" />
          <path d="M52 52a9 9 0 0 1 1-18A13 13 0 0 1 78 30a11 11 0 0 1 14 12 6 6 0 0 1-1 10Z" fill="#fff" opacity=".85" />
          <path d="M-60 128C10 84 96 88 160 118S330 84 460 128V190H-60Z" fill="#b6d8a2" />
          <path d="M-60 152C40 128 130 134 210 140S360 132 460 148V190H-60Z" fill="#8fc07c" />
          <path d="M28 158l-3-7M33 158l1-9M38 158l4-6M352 160l-3-7M357 160l2-8M196 170l-2-5M201 170l2-6" fill="none" stroke="#6ba35d" strokeWidth="2.600" strokeLinecap="round" />
        </svg>
        <Mine key={`${mine}-${round}`} name={mine} stance={stance} size={122} greet />
        <span className="crit-stage__them" aria-hidden="true">
          <Critter name={theirs} size={92} flip sit={stanceOf(partner) === "sit"} />
        </span>
      </div>
      <div className="crit-wait">
        <p>
          <b>while you wait</b>
          <span>in the picture of you two</span>
        </p>
        <Stance value={stance} onChange={stand} />
      </div>
    </div>
  );
  return (
    <Sheet title="who are you?" onClose={onClose} className="crit-sheet" header={stage}>
      {gone && (
        <p className="crit-gone" role="status">
          {WENT[gone]} who comes along with you now?
        </p>
      )}
      <div role="radiogroup" aria-label="who you are">
        {CRITTER_SHELVES.map((shelf) => (
          <Shelf key={shelf.key} shelf={shelf} chosen={gone ? null : mine} theirs={theirs} partnerName={partnerName} onChoose={choose} />
        ))}
      </div>
    </Sheet>
  );
}
