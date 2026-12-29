import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { INKS, checkDrawing, joinMarks } from "../../../../../../shared/duo/drawing.js";
import { LIMITS, NAME_MAX, PANEL, PARTS, STRIP, cleanName, foldStrip } from "../../../../../../shared/duo/folded-monsters.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { strokesOf as openedStrokes, textOf, useSealedParts } from "../../sealedParts.js";
import { api } from "../../../../../lib/api.js";
import { Face, Mark, useFaces } from "../../Players.jsx";
import { haptic } from "../../../../../lib/native.js";
import Sketch, { paintThumb } from "../_draw/Sketch.jsx";
import Studio from "../_draw/Studio.jsx";
import { dropDraft } from "../_draw/draft.js";
import { sealDrawing } from "../_draw/sealed.js";
import { reducedMotion } from "../_draw/ink.js";
import "./fold.css";

// folded monsters: a tall paper folded in three. Draw your part seeing
// only the strip of the last part that peeks past the fold (ticks show where its lines reach the
// edge), fold it and pass it on. When the legs are done the paper unfolds, you both name the
// creature (the names show together), and it goes into the monster book.

export const historyKey = ["me", "duo", "folded-monsters", "history"];
/** Monsters this phone has already watched unfold (reopening the game doesn't unfold it again). */
const opened = new Set();
const FOLD_AT = ((PANEL - STRIP) / PANEL) * 100;
const UNFOLD_MS = 2600;
const SETTLED_MS = 3600;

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
  const opened = useOpenedView(sealed.view, sealed.result);
  const duo = { ...sealed, view: opened.view, result: opened.result };
  const { view, me, match, done } = duo;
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
  let body;
  if (view.phase === "draw" && !done) {
    body = view.order[view.part] === me ? <DrawPart key={`${match.id}-${view.part}`} duo={duo} /> : <Folded duo={duo} onBook={() => setBook(true)} />;
  } else if (view.parts?.length === PARTS.length) body = <Reveal key={match.id} duo={duo} onBook={() => setBook(true)} />;
  else body = <Unfinished duo={duo} onBook={() => setBook(true)} />;
  return (
    <div className="fold" data-owner={me}>
      {body}
      {book && <Book duo={duo} onClose={() => setBook(false)} />}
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

/** Both names, side by side in their colours (or one line when you both picked the same). */
function Names({ given, me, them, names }) {
  const mine = given[me];
  const theirs = given[them];
  if (mine && theirs && mine.toLowerCase() === theirs.toLowerCase()) {
    return (
      <p className="fold__same">
        you both called it <strong>“{mine}”</strong> ♡
      </p>
    );
  }
  return (
    <div className="fold__names">
      {[me, them].map((role) => (
        <span key={role} className="fold__tag" data-owner={role}>
          <span>
            <Mark owner={role} />
            {role === me ? "you" : names[role]}
          </span>
          <strong>{given[role] ? `“${given[role]}”` : "…"}</strong>
        </span>
      ))}
    </div>
  );
}

// ---------- drawing a part ----------

const HINTS = [
  (them) => `anything goes! let the neck cross the dotted line so ${them} can join on`,
  (them, empty) => (empty ? "start anywhere: a tummy, arms, wings… ♡" : "the strip on top is the end of the head, join its lines at the ticks"),
  (them, empty) => (empty ? "start anywhere: legs, feet, tails, wheels… ♡" : "join the lines at the ticks: legs, feet, tails, wheels… ♡"),
];

function DrawPart({ duo }) {
  const { view, match, names, them, pending } = duo;
  const part = view.part;
  const strip = part > 0 ? (view.strip ?? []) : null;
  const marks = useMemo(() => (strip ? joinMarks(strip, STRIP) : []), [strip]);
  const last = part === PARTS.length - 1;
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
    const next = await duo.move({ type: "draw", part, item, ...(strip ? { strip } : {}) });
    if (next) haptic(last ? "success" : "medium");
    return Boolean(next);
  };
  return (
    <Studio
      className={`fold__studio${part === 0 ? " fold__studio--first" : ""}${last ? "" : " fold__studio--band"}`}
      draftKey={`fold:${match.id}:${part}`}
      height={PANEL}
      limits={LIMITS}
      label={`paper for the ${PARTS[part]}`}
      header={
        <div className="fold__head">
          <Parts duo={duo} />
          <p>{HINTS[part](names[them], strip ? !strip.length : false)}</p>
        </div>
      }
      above={
        strip && (
          <div className="fold__strip" aria-label={`the bottom of the ${PARTS[part - 1]}, peeking past the fold`}>
            <Sketch className="fold__strip-page" strokes={strip} height={STRIP} label={`the bottom edge of the ${PARTS[part - 1]}`} />
            {!strip.length && <span className="fold__strip-empty">nothing peeks through ♡</span>}
            {marks.map((mark) => (
              <span key={mark.x} className="fold__tick" style={{ left: `${mark.x / 10}%`, "--ink": INKS[mark.ink] }} aria-hidden="true" />
            ))}
          </div>
        )
      }
      overlay={
        !last && (
          <span className="fold__line" style={{ top: `${FOLD_AT}%` }} aria-hidden="true">
            <span>{names[them]} sees below here ✂︎</span>
          </span>
        )
      }
      sendLabel={last ? "unfold ✨" : "fold & pass ✂︎"}
      sending={pending}
      onSend={onSend}
      fullNote={`out of ink ♡ undo a little, or ${last ? "unfold it" : "fold it over"}`}
    />
  );
}

/** The paper from above: three parts, who draws which, and where we are. */
function Parts({ duo }) {
  const { view, me, names } = duo;
  return (
    <span className="fold__parts" aria-hidden="true">
      {PARTS.map((name, index) => (
        <span key={name} data-owner={view.order[index]} data-state={index < view.part ? "done" : index === view.part ? "now" : "later"}>
          {name}
          <i>
            <Mark owner={view.order[index]} />
            {whoLabel(view.order[index], me, names)}
          </i>
        </span>
      ))}
    </span>
  );
}

// ---------- waiting while they draw ----------

function Folded({ duo, onBook }) {
  const { view, me, names, here } = duo;
  const faces = useFaces();
  const part = view.part;
  return (
    <div className="fold__wait">
      <div className="fold__stack" aria-label="the folded paper">
        {PARTS.map((name, index) => {
          const state = index < part ? "done" : index === part ? "now" : "later";
          const who = whoLabel(view.order[index], me, names);
          return (
            <div key={name} className="fold__slot" data-state={state} data-owner={view.order[index]}>
              <Face owner={view.order[index]} picture={view.order[index] === me ? faces.mine : faces.theirs} />
              <span className="fold__slot-part">{name}</span>
              <span className="fold__slot-who">
                {state === "done" ? `${who} · folded ✓` : state === "now" ? (here ? `${who} is drawing…` : `${who} draws it next`) : who}
              </span>
              {state === "now" && here && <span className="fold__slot-pencil" aria-hidden="true" />}
            </div>
          );
        })}
      </div>
      <p className="fold__wait-sub">it unfolds when all three are done ♡</p>
      <button type="button" className="fold__book-button" onClick={onBook}>
        monster book <span aria-hidden="true">♡</span>
      </button>
    </div>
  );
}

/** A match stopped before the legs: there's no monster to show. */
function Unfinished({ duo, onBook }) {
  const reveal = duo.reveal;
  useEffect(() => {
    if (duo.revealed === false) reveal?.();
  }, [duo.revealed, reveal]);
  return (
    <div className="fold__wait">
      <p className="fold__wait-line">this one stayed folded ♡</p>
      <p className="fold__wait-sub">start a new monster with “again”</p>
      <button type="button" className="fold__book-button" onClick={onBook}>
        monster book <span aria-hidden="true">♡</span>
      </button>
    </div>
  );
}

// ---------- the unfold ----------

/** The three parts, folded up, unfolding one fold at a time (or flat, when `play` is false). */
export function Unfold({ parts, play, playKey = 0, onDone, onSettled, className = "" }) {
  const done = useRef(onDone);
  done.current = onDone;
  const settled = useRef(onSettled);
  settled.current = onSettled;
  // onDone: the paper lies open (names can come). onSettled: the sparkles are over too, so the
  // paper can stop "playing" (otherwise WebKit replays it all when it's shown again after typing).
  useEffect(() => {
    if (!play) return undefined;
    const open = setTimeout(() => done.current?.(), UNFOLD_MS);
    const still = setTimeout(() => settled.current?.(), SETTLED_MS);
    return () => {
      clearTimeout(open);
      clearTimeout(still);
    };
  }, [play, playKey]);
  return (
    <div className={`unfold ${className}`.trim()} data-play={play || undefined} key={playKey}>
      <div className="unfold__flat">
        <Sketch strokes={parts[0]} height={PANEL} label="the head" />
      </div>
      <div className="unfold__hinge unfold__hinge--1">
        <div className="unfold__face">
          <Sketch strokes={parts[1]} height={PANEL} label="the body" />
        </div>
        <div className="unfold__back" aria-hidden="true" />
        <div className="unfold__hinge unfold__hinge--2">
          <div className="unfold__face">
            <Sketch strokes={parts[2]} height={PANEL} label="the legs" />
          </div>
          <div className="unfold__back" aria-hidden="true" />
        </div>
      </div>
      {play && (
        <span className="unfold__sparkles" aria-hidden="true">
          {["✦", "♡", "✧", "⋆", "♡", "✦", "✧", "♡"].map((glyph, index) => (
            <span key={index} style={{ "--i": index }}>
              {glyph}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/** Pressing a button beside the name field doesn't take the focus (the layout stays put until the click lands). */
const keepTyping = (event) => event.preventDefault();

const FIRST = ["sir", "lady", "little", "big", "captain", "princess", "baby", "count", "lord", "auntie"];
const SECOND = ["wobbles", "noodle", "mochi", "beans", "fluff", "sprout", "pudding", "squish", "puff", "nugget", "dumpling", "jellybean", "biscuit", "toes", "boop"];
const randomName = () => `${FIRST[Math.floor(Math.random() * FIRST.length)]} ${SECOND[Math.floor(Math.random() * SECOND.length)]}`;

function Reveal({ duo, onBook }) {
  const { view, me, them, names, done, pending, match } = duo;
  const [play, setPlay] = useState(() => !opened.has(match.id) && !reducedMotion());
  const [playKey, setPlayKey] = useState(0);
  const [ready, setReady] = useState(() => !play);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const parts = view.order;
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
    }, reducedMotion() ? 0 : 420);
    return () => clearTimeout(timer);
  }, [done, duo.revealed, ready, reveal]);

  // The headline once it's over: the creature by name (yours first). Only this board can open the names.
  const creature = done && duo.revealed !== false ? (view.names?.[me] ?? view.names?.[them] ?? duo.result?.names?.[me] ?? null) : null;
  useEffect(() => {
    if (!creature || creature === "…") return undefined;
    say?.(`meet “${creature}” ♡`);
    return () => say?.(null);
  }, [creature, say]);

  const submit = async (event) => {
    event.preventDefault();
    const value = cleanName(name);
    if (!value || pending) return;
    document.activeElement?.blur?.();
    const item = await sealPart("folded-monsters", "name", { text: value }).catch(() => null);
    if (!item) return;
    const next = await duo.move({ type: "name", item });
    if (next) {
      haptic("success");
      setEditing(false);
    }
  };

  let below;
  if (done) {
    below = (
      <>
        <div ref={namesRef}>
          <Names given={view.names ?? duo.result?.names ?? {}} me={me} them={them} names={names} />
        </div>
        <p className="fold__credits">
          {PARTS.map((part, index) => `${part} by ${whoLabel(parts[index], me, names)}`).join(" · ")}
        </p>
        <button type="button" className="fold__book-button" onClick={onBook}>
          monster book <span aria-hidden="true">♡</span>
        </button>
      </>
    );
  } else if (view.myName && !editing) {
    below = (
      <>
        <p className="fold__named">
          you call it <strong>“{view.myName}”</strong>
        </p>
        <p className="fold__wait-sub">you’ll see {names[them]}’s name for it once it’s in ♡</p>
        <button
          type="button"
          className="fold__link"
          onClick={() => {
            setName(view.myName);
            setEditing(true);
          }}
        >
          change my name for it
        </button>
      </>
    );
  } else {
    below = (
      <form className="fold__name" onSubmit={submit}>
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
          <button
            type="button"
            className="fold__dice"
            onPointerDown={keepTyping}
            aria-label="a random name"
            onClick={() => {
              setName(randomName());
              haptic("light");
            }}
          >
            {/* A little die (a text symbol, never emoji), so it isn't mistaken for "unfold again" ↻. */}
            {"\u2684\uFE0E"}
          </button>
          <button type="submit" className="ink-send" disabled={!name.trim() || pending} onPointerDown={keepTyping}>
            name it ♡
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="fold__reveal" data-done={done || undefined}>
      <div className="fold__paper-wrap">
        <Unfold
          parts={view.parts}
          play={play}
          playKey={playKey}
          onDone={() => {
            opened.add(match.id);
            setReady(true);
            haptic("success");
          }}
          onSettled={() => setPlay(false)}
        />
        {(!play || ready) && !reducedMotion() ? (
          <button
            type="button"
            className="fold__refold"
            aria-label="fold it up and unfold it again"
            onClick={() => {
              if (reducedMotion()) return;
              setPlay(true);
              setPlayKey((n) => n + 1);
            }}
          >
            ↻
          </button>
        ) : null}
      </div>
      <div className="fold__below" data-ready={ready || undefined}>
        {below}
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
      const width = node.getBoundingClientRect().width;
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

function Book({ duo, onClose }) {
  const { me, names } = duo;
  // Unfinished monsters (stopped before the legs) aren't in the book, so ask for more and keep 20.
  const history = useQuery({ queryKey: historyKey, queryFn: () => api("/me/duo/games/folded-monsters/history?limit=50"), staleTime: 30_000 });
  const monsters = (history.data?.matches ?? []).filter((match) => match.view?.parts?.length === PARTS.length).slice(0, 20);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && (open != null ? setOpen(null) : onClose());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const shown = open != null ? monsters.find((match) => match.id === open) : null;
  return (
    <div className="fold__book" role="dialog" aria-modal="true" aria-label="monster book">
      <header className="fold__book-head">
        <h3>monster book</h3>
        <span>{monsters.length ? `${monsters.length} ${monsters.length === 1 ? "creature" : "creatures"}` : ""}</span>
        <button type="button" className="fold__book-close" onClick={onClose}>
          done
        </button>
      </header>
      {history.isPending ? (
        <p className="fold__book-note">opening the book…</p>
      ) : history.isError ? (
        <p className="fold__book-note">couldn’t open the book ♡ try again in a moment</p>
      ) : !monsters.length ? (
        <p className="fold__book-note">no monsters yet ♡ your first one goes on this page</p>
      ) : (
        <ul className="fold__book-grid">
          {monsters.map((match, index) => (
            <BookCard key={match.id} match={match} index={index} me={me} them={duo.them} onOpen={() => setOpen(match.id)} />
          ))}
        </ul>
      )}
      {shown && <BookPage match={shown} me={me} them={duo.them} names={names} onClose={() => setOpen(null)} />}
    </div>
  );
}

function BookCard({ match: sealed, index, me, them, onOpen }) {
  const opened = useOpenedView(sealed.view, sealed.result);
  const given = opened.view.names ?? opened.result?.names ?? {};
  const title = given[me] || given[them] || "no name yet";
  return (
    <li style={{ "--i": Math.min(index, 12) }}>
      <button type="button" className="fold__book-card" onClick={onOpen}>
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
  const [play, setPlay] = useState(() => !reducedMotion());
  const given = match.view.names ?? match.result?.names ?? {};
  const order = match.view.order ?? [];
  return (
    <div className="fold__page" role="dialog" aria-modal="true" aria-label="a monster" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="fold__page-card">
        <div className="fold__paper-wrap">
          <Unfold parts={match.view.parts} play={play} playKey={playKey} onSettled={() => setPlay(false)} />
          {!play && !reducedMotion() && (
            <button
              type="button"
              className="fold__refold"
              aria-label="unfold it again"
              onClick={() => {
                setPlay(true);
                setPlayKey((n) => n + 1);
              }}
            >
              ↻
            </button>
          )}
        </div>
        <Names given={given} me={me} them={them} names={names} />
        <p className="fold__credits">
          {PARTS.map((part, index) => `${part} by ${whoLabel(order[index], me, names)}`).join(" · ")}
          {match.finishedAt ? ` · ${day.format(new Date(match.finishedAt))}` : ""}
        </p>
        <button type="button" className="duo-button fold__close" onClick={onClose}>
          close
        </button>
      </div>
    </div>
  );
}
