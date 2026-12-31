import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { INKS, checkDrawing, joinMarks } from "../../../../../../shared/duo/drawing.js";
import { LIMITS, NAME_MAX, PANEL, PARTS, STRIP, cleanName, foldStrip } from "../../../../../../shared/duo/folded-monsters.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { strokesOf as openedStrokes, textOf, useSealedParts } from "../../sealedParts.js";
import { api } from "../../../../../lib/api.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, clear, deal, hop, land, spring, stillness, stop } from "../../../games/_solo/motion.js";
import { Swap, useShow } from "../../../games/_solo/show.jsx";
import { Card, Go, Quiet, Tool, useLeaving } from "../../../games/_solo/Solo.jsx";
import { Mark } from "../../Players.jsx";
import Sketch, { paintThumb } from "../_draw/Sketch.jsx";
import Studio from "../_draw/Studio.jsx";
import { Pen, inkTones } from "../_draw/Pens.jsx";
import { dropDraft, loadDraft } from "../_draw/draft.js";
import { sealDrawing } from "../_draw/sealed.js";
import { line } from "../_draw/strokes.js";
import { comesOver, goesBack, triedFirst, turn } from "./folding.js";
import { BookIcon, Cord, Die, Layers, Parts, Seal, usePapers } from "./Paper.jsx";
import "./fold.css";
import { pointOut } from "../../../../../shared/missing/missing.js";

// folded monsters: a tall paper folded in three, on a table they've scribbled on with wax crayons. Draw your part seeing only the strip
// of the last part that peeks past the fold (marks show where its lines reach the edge), fold it back and pass it on. When the legs
// are done the paper unfolds, you both name the creature (the names show together, on two tags), and it goes into the monster book.

export const historyKey = ["me", "duo", "folded-monsters", "history"];
/** Monsters this phone has already watched unfold (reopening the game doesn't unfold it again). */
const opened = new Set();
/** The part drawn here a moment ago: it's still seen being folded back. */
const fresh = { key: null, strokes: null, wide: 0 };
const FOLD_AT = ((PANEL - STRIP) / PANEL) * 100;

// ---------- sealed parts (phase 7a; ENCRYPTION.md decision 11) ----------
// Each part, the strip past each fold and each name is a sealed `play` item; the board holds their
// ids (together/sealedParts.js opens them), shown as before.

/** A board (or a finished match's view and result) with its sealed ids opened: strokes and names. */
function useOpenedView(view, result) {
  const body = useSealedParts([view?.strip, ...(view?.parts ?? []), view?.myName, ...Object.values(view?.names ?? {}), ...Object.values(result?.names ?? {})]);
  const strokesOf = (id) => openedStrokes(body(id));
  const nameOf = (id) => cleanName(textOf(body(id)) ?? "") || "…";
  const openNames = (given) => (given ? Object.fromEntries(Object.entries(given).map(([seat, id]) => [seat, id ? nameOf(id) : id])) : given);
  if (!view) return { view, result };
  return {
    view: {
      ...view,
      strip: view.strip ? (strokesOf(view.strip) ?? []) : view.strip,
      parts: view.parts ? view.parts.map((id) => strokesOf(id) ?? []) : view.parts,
      myName: view.myName ? nameOf(view.myName) : view.myName,
      names: openNames(view.names),
    },
    result: result ? { ...result, names: openNames(result.names) } : result,
  };
}

export default function Game({ duo: sealed }) {
  const look = usePapers();
  const opened = useOpenedView(sealed.view, sealed.result);
  const duo = { ...sealed, view: opened.view, result: opened.result };
  const { view, me, names, match, done } = duo;
  const [book, setBook] = useState(false);
  const said = useAnnouncements(duo);
  const queryClient = useQueryClient();
  useEffect(() => {
    if (done) queryClient.invalidateQueries({ queryKey: historyKey });
  }, [done, queryClient]);
  // Parts already on the paper: anything this phone still kept for them (a reply lost on the way) goes.
  const drawnParts = done ? PARTS.length : (view?.part ?? 0);
  useEffect(() => {
    for (let part = 0; part < drawnParts; part += 1) dropDraft(`fold:${match.id}:${part}`);
  }, [match.id, drawnParts]);
  if (!view || !me) return null;
  const openBook = () => {
    feel("slide");
    setBook(true);
  };
  const drawing = view.phase === "draw" && !done;
  let at;
  let body;
  if (drawing && view.order[view.part] === me) [at, body] = ["draw", <DrawPart key="draw" duo={duo} />];
  else if (drawing) [at, body] = ["wait", <Folded key="wait" duo={duo} onBook={openBook} />];
  else if (view.parts?.length === PARTS.length) [at, body] = ["open", <Reveal key="open" duo={duo} onBook={openBook} booked={book} />];
  else [at, body] = ["shut", <Unfinished key="shut" duo={duo} onBook={openBook} />];
  return (
    <div className="fold" style={look} data-owner={me} data-at={at}>
      {drawing && <Parts order={view.order} part={view.part} who={(role) => whoLabel(role, me, names)} />}
      <Swap className="fold-steps" at={`${match.id}-${at}-${drawing ? view.part : ""}`} way={at === "wait" ? "fold" : "fade"}>
        {body}
      </Swap>
      <Book duo={duo} open={book} onClose={() => setBook(false)} />
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** What VoiceOver says as the paper moves on (the board itself changes silently). */
function useAnnouncements({ view, me, names, them, done }) {
  const [said, setSaid] = useState("");
  const seen = useRef(null);
  const stamp = view ? `${view.part}:${view.phase}:${view.myName ?? ""}:${done}` : "";
  useEffect(() => {
    if (!view || !me) return;
    const first = seen.current === null;
    seen.current = stamp;
    if (first) return;
    const name = names[them];
    let line = "";
    if (done) {
      const given = view.names ?? {};
      line = `${name} calls it ${given[them] ?? "nothing yet"}, you call it ${given[me] ?? "nothing yet"}. it’s in the monster book`;
    } else if (view.phase === "name") {
      line = view.myName ? `you named it ${view.myName}. waiting for ${name}’s name` : "the paper unfolded: head, body and legs together. give it a name";
    } else if (view.order[view.part] === me) {
      line = `your turn: draw the ${PARTS[view.part]}${view.part ? `. the strip at the top is the bottom of the ${PARTS[view.part - 1]}` : ""}`;
    } else line = `folded. ${name} draws the ${PARTS[view.part]} next`;
    setSaid(line);
  }, [stamp]); // eslint-disable-line react-hooks/exhaustive-deps
  return said;
}

const whoLabel = (role, me, names) => (role === me ? "you" : names[role]);
/** Something laid over the whole game (a card), from inside a step. */
const Over = ({ at, children }) => (at.current ? createPortal(children, at.current.closest(".fold")) : null);

// ---------- drawing a part ----------

const HINTS = [
  (them) => `anything goes! let the neck cross the dotted line, so ${them} can join on`,
  (them, empty) => (empty ? "start anywhere: a tummy, arms, wings… ♡" : "the strip on top is the end of the head: join its lines at the marks"),
  (them, empty) => (empty ? "start anywhere: legs, feet, tails, wheels… ♡" : "join the lines at the marks: legs, feet, tails, wheels… ♡"),
];

/** The end of the last part, past its fold, with a mark where each of its lines reaches the edge. */
function Strip({ part, strokes, marks = [] }) {
  return (
    <div className="fold__strip" aria-label={`the bottom of the ${PARTS[part - 1]}, peeking past the fold`}>
      <Sketch className="fold__strip-page" strokes={strokes} height={STRIP} label={`the bottom edge of the ${PARTS[part - 1]}`} />
      {!strokes.length && <span className="fold__strip-empty">nothing peeks through ♡</span>}
      {marks.map((mark) => (
        <svg key={mark.x} className="fold__tick" viewBox="0 0 16 14" style={{ left: `${mark.x / 10}%`, "--ink": INKS[mark.ink] }} aria-hidden="true">
          <path d="M2.500 2.500H13.500L8 11.500Z" />
        </svg>
      ))}
    </div>
  );
}

function DrawPart({ duo }) {
  const { view, match, names, them, pending } = duo;
  const part = view.part;
  const strip = part > 0 ? (view.strip ?? []) : null;
  const marks = useMemo(() => (strip ? joinMarks(strip, STRIP) : []), [strip]);
  const last = part === PARTS.length - 1;
  const draftKey = `fold:${match.id}:${part}`;
  const [empty, setEmpty] = useState(() => !loadDraft(draftKey, { height: PANEL, limits: LIMITS })?.strokes?.length);
  const root = useRef(null);
  // The paper is passed over the table (from their side, once they've had it), the crayons come up from below.
  useLayoutEffect(() => {
    const node = root.current;
    spring(node.querySelector(".studio__paper"), { y: part ? -90 : 40, rotate: part ? -5 : 2, opacity: 0 }, {}, { kind: "set" });
    spring(node.querySelector(".ink-kit"), { y: 60, opacity: 0 }, {}, { kind: "set", delay: 70 });
    if (part) feel("slide");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const onSend = async (strokes) => {
    // Checked here (the server can't see it); the part and the strip past its fold go sealed.
    try {
      checkDrawing(strokes, { height: PANEL, limits: LIMITS });
    } catch {
      return false;
    }
    const item = await sealDrawing("folded-monsters", strokes).catch(() => null);
    const strip = last ? null : await sealDrawing("folded-monsters", foldStrip(strokes), { part: "strip" }).catch(() => null);
    if (!item || (!last && !strip)) return false;
    Object.assign(fresh, { key: `${match.id}:${part}`, strokes, wide: root.current?.querySelector(".studio__paper")?.offsetWidth ?? 0 });
    const next = await duo.move({ type: "draw", part, item, ...(strip ? { strip } : {}) });
    if (!next) fresh.key = null;
    return Boolean(next);
  };
  return (
    <div ref={root} className="fold__draw">
      <Studio
        kind="wax"
        className={`fold__studio${part === 0 ? " fold__studio--first" : ""}${last ? "" : " fold__studio--band"}`}
        draftKey={draftKey}
        height={PANEL}
        limits={LIMITS}
        label={`paper for the ${PARTS[part]}`}
        top={<Layers part={part} />}
        above={strip && <Strip part={part} strokes={strip} marks={marks} />}
        overlay={
          <>
            {!last && (
              <span className="fold__line" style={{ top: `${FOLD_AT}%` }} aria-hidden="true">
                <span>{names[them]} sees below here</span>
              </span>
            )}
            <span className="fold__hint" data-gone={!empty || undefined}>
              {HINTS[part](names[them], strip ? !strip.length : false)}
            </span>
          </>
        }
        onStrokes={(before, after) => setEmpty(!after.length)}
        sendLabel={last ? "unfold it ✨" : "fold & pass"}
        sending={pending}
        onSend={onSend}
        fullNote={`out of ink ♡ undo a little, or ${last ? "unfold it" : "fold it over"}`}
      />
    </div>
  );
}

// ---------- waiting while they draw ----------

const loops = (y, from, to, high, turns) => Array.from({ length: 41 }, (_, i) => [from + ((to - from) * i) / 40 + high * 0.7 * Math.cos((i / 40) * Math.PI * 2 * turns), y + high * Math.sin((i / 40) * Math.PI * 2 * turns)]);
/** What the crayon does on their paper: loops, nothing of the real part (it's a surprise). */
const SCRIBBLES = [line(5, loops(220, 200, 790, 60, 6), 1700, 500), line(3, loops(420, 230, 700, 44, 5), 1500, 700), line(9, loops(570, 330, 800, 34, 5), 1300, 700)];

/** The paper on their side of the table. The part drawn here a moment ago is folded back first, then the next one opens under it. */
function Folded({ duo, onBook }) {
  const { view, match, here } = duo;
  const part = view.part;
  const [mine] = useState(() => (fresh.key === `${match.id}:${part - 1}` ? fresh.strokes : null));
  const strip = useMemo(() => (mine ? foldStrip(mine) : (view.strip ?? null)), [mine, view.strip]);
  const [folding, setFolding] = useState(() => Boolean(mine) && !stillness());
  const [play, setPlay] = useState(1);
  const again = useRef(0);
  useEffect(() => () => clearTimeout(again.current), []);
  const lying = useRef(null);
  const flap = useRef(null);
  const next = useRef(null);
  const show = useShow();
  useLayoutEffect(() => {
    const paper = lying.current;
    if (!folding) {
      spring(paper, { y: 30, opacity: 0 }, {}, { kind: "set" });
      return undefined;
    }
    fresh.key = null;
    const w = paper.offsetWidth;
    const ends = [];
    // It lies as it was drawn: the fold is where the strip begins, so far down.
    const scale = fresh.wide ? fresh.wide / w : 1;
    const drawn = { y: w * 0.66 * scale, scale };
    spring(paper, drawn, drawn, { hold: true });
    next.current.style.visibility = "hidden";
    show(async (rest) => {
      await rest(150);
      feel("slide");
      ends.push(turn({ hinge: flap.current, shade: flap.current.lastElementChild }, goesBack, 330));
      await rest(320);
      flap.current.style.visibility = "hidden";
      feel("set");
      next.current.style.visibility = "";
      ends.push(turn({ hinge: next.current, shade: next.current.lastElementChild }, (t) => comesOver(0.44 + 0.56 * t), 420));
      spring(paper, null, {}, { kind: "soft" });
      await rest(430);
      setFolding(false);
    });
    return () => ends.forEach((end) => end());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const busy = here && !folding;
  return (
    <div className="fold__wait">
      <div className="fold__their">
        <div ref={lying} className="fold__lying" data-folding={folding || undefined} aria-label="the folded paper">
          {!folding && <Layers part={part} />}
          <div className="fold__sheet">
            {strip && <Strip part={part} strokes={strip} />}
            <div ref={next} className="fold__next" aria-hidden="true">
              <Sketch kind="wax" strokes={SCRIBBLES} height={PANEL} mode={!busy ? "blank" : stillness() ? "still" : "replay"} playKey={play} onEnd={() => (again.current = setTimeout(() => setPlay((n) => n + 1), 1800))} />
              <i className="fold-shade" />
            </div>
          </div>
          {folding && (
            <div ref={flap} className="fold__flap" aria-hidden="true">
              <Sketch strokes={mine} height={PANEL} />
              <i className="fold-shade" />
            </div>
          )}
          {!here && !folding && (
            <span className="fold__rest" style={inkTones(2)} aria-hidden="true">
              <Pen kind="wax" />
            </span>
          )}
        </div>
      </div>
      <div className="fold__under" data-late={mine ? "" : undefined}>
        <p className="fold__wait-sub">it unfolds when all three are done ♡</p>
        <BookButton onClick={onBook} />
      </div>
    </div>
  );
}

const BookButton = ({ onClick }) => (
  <Tool icon={<BookIcon />} label="monster book" className="fold__book-button" onClick={onClick}>
    monster book
  </Tool>
);

/** A match stopped before the legs: there's no monster to show. */
function Unfinished({ duo, onBook }) {
  const reveal = duo.reveal;
  const packet = useRef(null);
  useEffect(() => {
    if (duo.revealed === false) reveal?.();
  }, [duo.revealed, reveal]);
  useLayoutEffect(() => void land(packet.current, { high: 50, lean: -6 }), []);
  return (
    <div className="fold__shut">
      <span ref={packet} className="fold__packet" aria-hidden="true">
        <Layers part={1} />
        <span className="unfold__back" />
        <Seal />
      </span>
      <p className="fold__wait-sub">start a new monster with “again”</p>
      <BookButton onClick={onBook} />
    </div>
  );
}

// ---------- the unfold ----------

const nothing = () => {};
/** The three parts, folded up, unfolding one fold at a time (or flat, when `play` is false). A tap opens it at once. `quiet`: a show without a sound. */
export function Unfold({ parts, play, playKey = 0, onDone, onSettled, quiet = false, className = "" }) {
  const root = useRef(null);
  const all = useRef(null);
  const said = useRef({});
  said.current = { onDone, onSettled };
  const ends = useRef([]);
  const show = useShow();
  const over = useRef(true);
  const hear = quiet ? nothing : feel;
  const finish = useCallback(() => {
    if (over.current) return;
    over.current = true;
    const node = root.current;
    delete node.dataset.folded;
    ends.current.splice(0).forEach((end) => end());
    stop(all.current);
    hear("right", 3);
    hop(all.current, { high: 14, lean: 2.5 });
    burst(node, node.offsetWidth / 2, node.offsetHeight * 0.42, { count: 16, kinds: ["heart", "star"], far: node.offsetWidth * 0.8, size: 19 });
    said.current.onDone?.();
    show(async (rest) => {
      await rest(700);
      said.current.onSettled?.();
    });
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!play) return undefined;
    const node = root.current;
    const sheet = all.current;
    const [one, two] = ["1", "2"].map((n) => {
      const hinge = node.querySelector(`.unfold__hinge--${n}`);
      return { hinge, front: hinge.querySelector(":scope > .unfold__face"), back: hinge.querySelector(":scope > .unfold__back"), shade: hinge.querySelector(":scope > .fold-shade") };
    });
    const seal = node.querySelector(".fold-seal");
    const panel = node.offsetWidth * (PANEL / 1000);
    over.current = false;
    node.dataset.folded = "";
    const shut = (sides, ms) => turn(sides, () => 180, ms); // (folded over, until it's its turn)
    const waits = [shut(one, 9000), shut(two, 9000)];
    ends.current = [...waits];
    spring(sheet, { y: panel }, { y: panel }, { hold: true });
    land(node, { high: 46, lean: -5, hit: () => hear("set") });
    show(async (rest) => {
      await rest(420);
      waits[0]();
      ends.current.push(turn(one, triedFirst, 860));
      clear([seal], { to: { y: -26, scale: 1.4, rotate: 18, opacity: 0 }, step: 0, ms: 220, delay: 200 });
      hear("lift");
      await rest(250);
      spring(sheet, null, { y: panel / 2 }, { kind: "soft", hold: true });
      await rest(860 * triedFirst.hit - 250);
      hear("set");
      await rest(330);
      waits[1]();
      ends.current.push(turn(two, comesOver, 640));
      spring(sheet, null, {}, { kind: "soft", hold: true });
      hear("lift");
      await rest(640 * comesOver.hit);
      hear("set");
      await rest(180);
      finish();
    });
    return () => {
      over.current = true;
      ends.current.splice(0).forEach((end) => end());
      stop(sheet);
      delete node.dataset.folded;
    };
  }, [play, playKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => {
    if (!over.current) finish();
    else {
      hear("tap");
      hop(all.current, { high: 12, lean: Math.random() < 0.5 ? 3 : -3 });
    }
  };
  return (
    <div ref={root} className={`unfold ${className}`.trim()} onClick={quiet ? undefined : tap}>
      <div ref={all} className="unfold__all">
        <div className="unfold__flat">
          <Sketch strokes={parts[0]} height={PANEL} label="the head" />
        </div>
        <div className="unfold__hinge unfold__hinge--1">
          <div className="unfold__face">
            <Sketch strokes={parts[1]} height={PANEL} label="the body" />
          </div>
          <div className="unfold__back" aria-hidden="true">
            <Seal />
          </div>
          <i className="fold-shade" />
          <div className="unfold__hinge unfold__hinge--2">
            <div className="unfold__face">
              <Sketch strokes={parts[2]} height={PANEL} label="the legs" />
            </div>
            <div className="unfold__back" aria-hidden="true" />
            <i className="fold-shade" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- its names ----------

/** Both names on two tags, tied to the paper (or one, when you both picked the same). `onChange`: yours can still be another. */
function Tags({ given, me, them, names, onChange }) {
  const row = useRef(null);
  const [mine, theirs] = [given[me], given[them]];
  const same = Boolean(mine && theirs && mine.toLowerCase() === theirs.toLowerCase());
  const was = useRef(null);
  // They come down on their threads, and a name that arrives lands on its tag.
  useLayoutEffect(() => {
    const tags = [...row.current.children];
    if (!was.current) deal(tags, { from: (i) => ({ y: -34, rotate: i % 2 ? 12 : -12, opacity: 0 }), step: 90, kind: "lively" });
    else if (was.current !== `${mine}|${theirs}`) (land(tags.at(-1), { high: 30, lean: 6 }), feel("right", 2));
    was.current = `${mine}|${theirs}`;
  }, [mine, theirs]);
  return (
    <div ref={row} className="fold-tags" data-same={same || undefined}>
      {same ? (
        <p className="fold-tag fold-tag--same">
          <Cord />
          <span>you both called it</span>
          <strong>“{mine}” ♡</strong>
        </p>
      ) : (
        [me, them].map((role) => (
          <span key={role} className="fold-tag" data-owner={role} data-open={!given[role] || undefined}>
            <Cord />
            <span>
              <Mark owner={role} />
              {role === me ? "you" : names[role]}
            </span>
            <strong>{given[role] ? `“${given[role]}”` : "…"}</strong>
            {role === me && onChange && <Tool icon="pencil" label="change my name for it" className="fold-tag__change" onClick={onChange} />}
          </span>
        ))
      )}
    </div>
  );
}

/** Pressing a button beside the name field doesn't take the focus (the layout stays put until the click lands). */
const keepTyping = (event) => event.preventDefault();

const FIRST = ["sir", "lady", "little", "big", "captain", "princess", "baby", "count", "lord", "auntie"];
const SECOND = ["wobbles", "noodle", "mochi", "beans", "fluff", "sprout", "pudding", "squish", "puff", "nugget", "dumpling", "jellybean", "biscuit", "toes", "boop"];
const randomName = () => `${FIRST[Math.floor(Math.random() * FIRST.length)]} ${SECOND[Math.floor(Math.random() * SECOND.length)]}`;

/** Who drew which part, written beside it. */
function By({ order, me, names, shown }) {
  const row = useRef(null);
  useLayoutEffect(() => {
    if (shown) deal(row.current.children, { from: (i) => ({ x: i % 2 ? 26 : -26, opacity: 0 }), step: 90, delay: 160 });
  }, [shown]);
  return (
    <div ref={row} className="fold__by" data-shown={shown || undefined}>
      {PARTS.map((part, index) => (
        <span key={part} data-owner={order[index]}>
          {part} by <b>{whoLabel(order[index], me, names)}</b>
        </span>
      ))}
    </div>
  );
}

function Reveal({ duo, onBook, booked }) {
  const { view, me, them, names, done, pending, match } = duo;
  const [play, setPlay] = useState(() => !opened.has(match.id) && !stillness());
  const [playKey, setPlayKey] = useState(0);
  const [ready, setReady] = useState(() => !play);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [pips, setPips] = useState(5);
  const root = useRef(null);
  const die = useRef(null);
  const form = useRef(null);
  const namesRef = useRef(null);
  const reveal = duo.reveal;
  // While the paper opens, the frame's headline says so (then "give it a name ♡" takes over).
  const say = duo.say;
  const unfolding = play && !ready;
  useEffect(() => {
    if (!unfolding) return undefined;
    say?.("unfolding… ✨");
    return () => say?.(null);
  }, [unfolding, say]);
  // Both names are in: let them land, then the frame celebrates from there.
  useEffect(() => {
    if (!done || duo.revealed !== false || !ready) return undefined;
    const timer = setTimeout(() => {
      const box = namesRef.current?.getBoundingClientRect();
      reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
      // The page goes into the book.
      hop(root.current?.querySelector(".fold__book-button"), { high: 12, lean: -5, delay: 300 });
    }, stillness() ? 0 : 420);
    return () => clearTimeout(timer);
  }, [done, duo.revealed, ready, reveal]);

  // The headline once it's over: the creature by name (yours first). Only this board can open the names.
  const creature = done && duo.revealed !== false ? (view.names?.[me] ?? view.names?.[them] ?? duo.result?.names?.[me] ?? null) : null;
  useEffect(() => {
    if (!creature || creature === "…") return undefined;
    say?.(`meet “${creature}” ♡`);
    return () => say?.(null);
  }, [creature, say]);

  // It can't stand quite still: a little hop, with long rests between.
  const idle = ready && !booked;
  useEffect(() => {
    if (!idle) return undefined;
    const timer = setInterval(() => {
      const sheet = root.current?.querySelector(".unfold__all");
      if (sheet && document.visibilityState === "visible") hop(sheet, { high: 7, lean: Math.random() < 0.5 ? 1.6 : -1.6 });
    }, 7500);
    return () => clearInterval(timer);
  }, [idle]);

  const naming = !done && (!view.myName || editing);
  useLayoutEffect(() => {
    if (naming && ready) spring(form.current, { y: 40, opacity: 0 }, {}, { kind: "set", delay: 60 });
  }, [naming, ready]);
  const submit = async (event) => {
    event.preventDefault();
    const value = cleanName(name);
    if (pending || pointOut([!value && { at: () => document.getElementById("fold-name"), say: "a name" }], { so: "it’s called that" })) return;
    document.activeElement?.blur?.();
    feel("tap");
    const item = await sealPart("folded-monsters", "name", { text: value }).catch(() => null);
    if (!item) return;
    const next = await duo.move({ type: "name", item });
    if (next) {
      feel("right", 1);
      setEditing(false);
    }
  };

  let below;
  if (!naming) {
    below = (
      <div ref={namesRef}>
        <Tags
          given={done ? (view.names ?? duo.result?.names ?? {}) : { [me]: view.myName }}
          me={me}
          them={them}
          names={names}
          onChange={
            done
              ? undefined
              : () => {
                  setName(view.myName);
                  setEditing(true);
                }
          }
        />
        {!done && <p className="sr-only">you’ll see {names[them]}’s name for it once it’s in</p>}
      </div>
    );
  } else {
    below = (
      <form ref={form} className="fold__name" onSubmit={submit}>
        {/* With the keyboard up there's no room for the tall paper: a little one sits beside the name. */}
        <span className="fold__name-thumb" aria-hidden="true">
          <MonsterThumb parts={view.parts} />
        </span>
        <label htmlFor="fold-name" className="sr-only">
          what’s its name?
        </label>
        <div className="fold__name-row">
          <input
            id="fold-name"
            value={name}
            maxLength={NAME_MAX}
            placeholder="sir wobbles?"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            enterKeyHint="done"
            spellCheck={false}
            onChange={(event) => setName(event.target.value)}
          />
          <Tool
            icon={
              <span ref={die} className="fold__die">
                <Die n={pips} />
              </span>
            }
            className="fold__dice"
            label="a random name"
            onPointerDown={keepTyping}
            onClick={() => {
              setName(randomName());
              setPips((n) => ((n + Math.floor(Math.random() * 5)) % 6) + 1);
              spring(die.current, { rotate: -200, scale: 0.7, y: -6 }, {}, { kind: "set" });
              feel("set");
            }}
          />
          <Go type="submit" className="fold__name-it" disabled={pending} onPointerDown={keepTyping}>
            name it
          </Go>
        </div>
      </form>
    );
  }

  return (
    <div ref={root} className="fold__reveal" data-done={done || undefined}>
      <div className="fold__paper-wrap">
        <Unfold
          parts={view.parts}
          play={play}
          playKey={playKey}
          onDone={() => {
            opened.add(match.id);
            setReady(true);
          }}
          onSettled={() => setPlay(false)}
        />
        <By order={view.order} me={me} names={names} shown={ready} />
        <div className="fold__side" data-shown={ready || undefined}>
          {!stillness() && (
            <Tool
              icon="again"
              className="fold__refold"
              label="fold it up and unfold it again"
              disabled={play}
              onClick={() => {
                setPlay(true);
                setPlayKey((n) => n + 1);
              }}
            />
          )}
          <Tool icon={<BookIcon size={24} />} className="fold__book-button" label="monster book" onClick={onBook} />
        </div>
      </div>
      <div className="fold__below" data-ready={ready || undefined}>
        {ready && below}
      </div>
    </div>
  );
}

// ---------- the monster book ----------

/** A whole monster painted once (three parts stacked), for the book. */
function MonsterThumb({ parts }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  useLayoutEffect(() => {
    const node = wrap.current;
    const paint = () => {
      const width = parseFloat(getComputedStyle(node).width);
      if (width && canvas.current) paintThumb(canvas.current, width, parts, PANEL);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(node);
    return () => observer.disconnect();
  }, [parts]);
  return (
    <div ref={wrap} className="ink-page fold__thumb-paper" style={{ aspectRatio: `1000 / ${PANEL * PARTS.length}` }}>
      <canvas ref={canvas} className="ink-page__canvas" aria-hidden="true" />
    </div>
  );
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

/** The album: it comes up from the table's edge and its cover opens to the left. */
function Book({ duo, open, onClose }) {
  const [shown, leaving] = useLeaving(open);
  if (!shown) return null;
  return <OpenBook duo={duo} leaving={leaving} onClose={onClose} />;
}

function OpenBook({ duo, leaving, onClose }) {
  const { me, names } = duo;
  // Unfinished monsters (stopped before the legs) aren't in the book, so ask for more and keep 20.
  const history = useQuery({ queryKey: historyKey, queryFn: () => api("/me/duo/games/folded-monsters/history?limit=50"), staleTime: 30_000 });
  const monsters = (history.data?.matches ?? []).filter((match) => match.view?.parts?.length === PARTS.length).slice(0, 20);
  const [page, setPage] = useState(null);
  const root = useRef(null);
  const cover = useRef(null);
  useEffect(() => {
    // (An open page is a card and hears Escape first.)
    const onKey = (event) => event.key === "Escape" && page == null && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [page, onClose]);
  useLayoutEffect(() => {
    if (stillness()) return;
    const node = root.current;
    spring(node, { y: node.offsetHeight * 0.7, rotate: 3, opacity: 0 }, {}, { kind: "set" });
    cover.current.animate([{ transform: "perspective(1300px) rotateY(0deg)", opacity: 1 }, { transform: "perspective(1300px) rotateY(-88deg)", opacity: 1, offset: 0.98 }, { transform: "perspective(1300px) rotateY(-90deg)", opacity: 0 }], { duration: 320, delay: 230, fill: "backwards", easing: "cubic-bezier(0.5, 0, 0.9, 0.7)" });
    setTimeout(() => feel("set"), 230);
  }, []);
  useLayoutEffect(() => {
    if (leaving && !stillness()) clear([root.current], { to: { y: root.current.offsetHeight * 0.5, opacity: 0 }, step: 0, ms: 170 });
  }, [leaving]);
  const picked = page != null ? monsters.find((match) => match.id === page) : null;
  let inside;
  if (history.isPending) inside = <p className="fold-book__note">opening the book…</p>;
  else if (history.isError) inside = <p className="fold-book__note">couldn’t open the book ♡ try again in a moment</p>;
  else if (!monsters.length) {
    inside = (
      <div className="fold-book__none">
        <span aria-hidden="true">
          <i>?</i>
        </span>
        <p className="fold-book__note">no monsters yet ♡ your first one goes on this page</p>
      </div>
    );
  } else {
    inside = (
      <ul className="fold-book__grid">
        {monsters.map((match, index) => (
          <BookCard key={match.id} match={match} index={index} me={me} them={duo.them} onOpen={() => (feel("lift"), setPage(match.id))} />
        ))}
        {/* The first pages have room for the next ones. */}
        {Array.from({ length: Math.max(0, 6 - monsters.length) }, (_, i) => (
          <li key={`free-${i}`} className="fold-book__free" aria-hidden="true" />
        ))}
      </ul>
    );
  }
  return (
    <div className="fold-book" role="dialog" aria-modal="true" aria-label="monster book">
      <div ref={root} className="fold-book__book">
        <div className="fold-book__page">
          <header className="fold-book__head">
            <h3>monster book</h3>
            <span>{monsters.length ? `${monsters.length} ${monsters.length === 1 ? "creature" : "creatures"}` : ""}</span>
            <Quiet onClick={onClose}>done</Quiet>
          </header>
          {inside}
        </div>
        <div ref={cover} className="fold-book__cover" aria-hidden="true">
          <span>
            monster
            <br />
            book
          </span>
        </div>
      </div>
      <Over at={root}>
        <Card open={Boolean(picked)} label="a monster" onClose={() => setPage(null)} className="fold__monster">
          {picked && <BookPage key={picked.id} match={picked} me={me} them={duo.them} names={names} onClose={() => setPage(null)} />}
        </Card>
      </Over>
    </div>
  );
}

function BookCard({ match: sealed, index, me, them, onOpen }) {
  const opened = useOpenedView(sealed.view, sealed.result);
  const given = opened.view.names ?? opened.result?.names ?? {};
  const title = given[me] || given[them] || "no name yet";
  return (
    <li style={{ "--i": Math.min(index, 9) }}>
      <button type="button" className="fold-book__card" onClick={onOpen}>
        <MonsterThumb parts={opened.view.parts} />
        <strong>{title}</strong>
        <span>{sealed.finishedAt ? day.format(new Date(sealed.finishedAt)) : ""}</span>
      </button>
    </li>
  );
}

function BookPage({ match: sealed, me, them, names, onClose }) {
  const opened = useOpenedView(sealed.view, sealed.result);
  const match = { ...sealed, view: opened.view, result: opened.result };
  const [playKey, setPlayKey] = useState(0);
  const [play, setPlay] = useState(() => !stillness());
  const [ready, setReady] = useState(() => !play);
  const given = match.view.names ?? match.result?.names ?? {};
  return (
    <>
      <div className="fold__paper-wrap">
        <Unfold parts={match.view.parts} play={play} playKey={playKey} onDone={() => setReady(true)} onSettled={() => setPlay(false)} />
        <By order={match.view.order ?? []} me={me} names={names} shown={ready} />
        {!stillness() && (
          <div className="fold__side" data-shown={ready || undefined}>
            <Tool
              icon="again"
              className="fold__refold"
              label="unfold it again"
              disabled={play}
              onClick={() => {
                setPlay(true);
                setPlayKey((n) => n + 1);
              }}
            />
          </div>
        )}
      </div>
      <Tags given={given} me={me} them={them} names={names} />
      {match.finishedAt && <p className="fold__when">{day.format(new Date(match.finishedAt))}</p>}
      <Go onClick={onClose}>close</Go>
    </>
  );
}
