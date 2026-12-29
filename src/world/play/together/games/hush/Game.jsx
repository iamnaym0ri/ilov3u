import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { HEARTS, LEVELS } from "../../../../../../shared/duo/hush.js";
import { haptic } from "../../../../../lib/native.js";
import { Mark as Avatar } from "../../DuoStage.jsx";
import { useDuoSignal } from "../../useDuo.js";
import Soft from "../_live/Heart.jsx";
import Waiting from "../_live/Waiting.jsx";
import { reducedMotion, useQuickPoll, useReached, useToLocal } from "../_live/live.js";
import "./hush.css";

// hush: live, together, without a word. Before each level you both press
// and hold the round "ready" stone; then lay your numbers down lowest first, tapping your own lowest
// card when it feels right. A card that was played too early isn't anyone's fault: the lower card
// floats up gently, a heart drifts away, and you keep going. Rules: shared/duo/hush.js.

const HOLD_MS = 1500;
const MISS_MS = 2800;
const CLEAR_MS = 2400;
const SHH_MS = 1500;
/** The last moment before the frame pops the result (it waits about 2.5 s at most). */
const FINAL_MS = 2100;

export default function Game({ duo }) {
  const { view, me, them, names, here } = duo;
  const move = duo.move;
  const toLocal = useToLocal(duo);
  const themName = names[them] ?? "them";
  // Without the live connection, look more often while you're both at the table.
  useQuickPoll(duo, duo.active && here, 800);

  // ---------- moments (one after another): shh, a card too early, a level cleared ----------
  // (A queue in state, changed only by pure updates: the first one is on screen.)
  const [moments, setMoments] = useState([]);
  const moment = moments[0] ?? null;
  // Final moments still to play (a ref: set before this commit's other effects read it).
  const finals = useRef(0);
  const push = useCallback((item) => {
    if (item.final) finals.current += 1;
    setMoments((now) => {
      // The end of the game goes straight on (nothing older in front of it); a card landing (a miss,
      // a level cleared) ends a "shh" that's still showing.
      if (item.final) return [...now.filter((m) => m.final), item];
      if (item.kind !== "shh") return [...now.filter((m) => m.kind !== "shh"), item];
      return [...now, item];
    });
  }, []);
  const dropShh = useCallback(() => setMoments((now) => (now.some((m) => m.kind === "shh") ? now.filter((m) => m.kind !== "shh") : now)), []);
  useEffect(() => {
    if (!moment) return undefined;
    const timer = setTimeout(
      () => {
        if (moment.final) finals.current = Math.max(0, finals.current - 1);
        setMoments((now) => (now[0]?.key === moment.key ? now.slice(1) : now));
      },
      reducedMotion() ? Math.min(moment.ms, 1800) : moment.ms,
    );
    return () => clearTimeout(timer);
  }, [moment]);

  // VoiceOver hears what the other one does (and each moment), in words.
  const [said, setSaid] = useState("");
  // What changed since the last look (each change bumps `event`; a slow refresh may skip some).
  const seen = useRef(view.event);
  const before = useRef(view);
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = view;
    if (view.event <= seen.current) return;
    seen.current = view.event;
    const last = view.last;
    const fresh = last && last.event === view.event;
    if (fresh && last.type === "begin") {
      push({ kind: "shh", ms: SHH_MS, key: view.event });
      haptic("success");
      setSaid(`level ${view.level} begins. shh. your cards: ${view.mine.join(", ")}`);
      return;
    }
    if (fresh && (last.type === "play" || last.type === "miss")) {
      dropShh();
      if (last.by !== me) haptic("light");
      const who = last.by === me ? "you" : themName;
      setSaid(
        `${who} played ${last.card}.` +
          (last.type === "miss" ? ` ${last.lower.join(" and ")} ${last.lower.length === 1 ? "was" : "were"} still waiting, a heart floats away.` : "") +
          (last.cleared ? ` level ${last.cleared} cleared${last.bonus ? ", and a heart came back" : ""}.` : ""),
      );
      const final = duo.done;
      // (Both at the very end, a heart lost on level 8's last card: share the time the frame waits.)
      if (last.type === "miss") {
        // Shown for the breath the server set (both phones unlock together), not from when this one heard.
        const breath = view.lockUntil ? toLocal(view.lockUntil) - Date.now() : MISS_MS;
        push({ kind: "miss", ms: final ? (last.cleared ? 1200 : FINAL_MS) : Math.max(900, Math.min(MISS_MS, breath)), final, key: `m${view.event}`, level: last.level, card: last.card, by: last.by, lower: last.lower, holder: last.by === me ? them : me, hearts: final ? 0 : last.cleared && last.bonus ? view.hearts - 1 : view.hearts });
        haptic("medium");
      }
      if (last.cleared) push({ kind: "clear", ms: final ? (last.type === "miss" ? 1100 : FINAL_MS) : CLEAR_MS, final, key: `c${view.event}`, level: last.cleared, bonus: last.bonus, pile: last.pile ?? view.pile ?? [] });
      return;
    }
    // Skipped past a miss (a slow refresh): still say so, gently.
    if (prev && view.level === prev.level && view.hearts < prev.hearts && view.missed.length > prev.missed.length) {
      const fresh = view.missed.slice(prev.missed.length);
      push({ kind: "miss", ms: MISS_MS, key: `s${view.event}`, level: view.level, card: fresh[0].under, lower: fresh.map((m) => m.card), holder: fresh[0].by, hearts: view.hearts });
    }
    if (prev && !prev.ready?.[them] && view.ready?.[them] && view.phase === "ready") {
      haptic("light");
      setSaid(`${themName} is ready`);
    }
  }, [view.event]); // eslint-disable-line react-hooks/exhaustive-deps

  // The headline follows the moment on the board (never runs ahead of it).
  const { say } = duo;
  useEffect(() => {
    if (!say) return undefined;
    if (!moment) {
      say(null);
      return undefined;
    }
    // The feeling up there; the board below says what happened.
    const text =
      moment.kind === "shh"
        ? "together… ♡"
        : moment.kind === "miss"
          ? moment.hearts > 0
            ? "oops, together ♡"
            : "oh… so close ♡"
          : moment.final
            ? "every last card ✨"
            : PRAISE[(moment.level - 1) % PRAISE.length];
    say(text);
    return undefined;
  }, [moment?.key, say]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => say?.(null), [say]);

  // The finish: the frame holds the result (holdsReveal) until the last moment has played.
  useEffect(() => {
    if (!duo.done || duo.revealed !== false || finals.current > 0) return;
    duo.reveal?.(null);
  }, [duo.done, duo.revealed, moments.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const [landed, setLanded] = useState(null);
  const lastBonus = useRef(null);
  useEffect(() => {
    if (moment?.kind === "clear" && moment.bonus) lastBonus.current = moment.key;
    else if (lastBonus.current && !moment) {
      setLanded(lastBonus.current);
      lastBonus.current = null;
      const timer = setTimeout(() => setLanded(null), 900);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [moment?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- their live touches (only over the live connection; purely for feel) ----------
  const [theirHold, setTheirHold] = useState(false);
  const [theirReach, setTheirReach] = useState(false);
  useDuoSignal(duo, "hold", (value) => setTheirHold(Boolean(value?.on)));
  useDuoSignal(duo, "reach", (value) => setTheirReach(Boolean(value?.on)));
  useEffect(() => {
    if (!theirReach) return undefined;
    const timer = setTimeout(() => setTheirReach(false), 1600);
    return () => clearTimeout(timer);
  }, [theirReach]);
  useEffect(() => {
    setTheirHold(false);
    setTheirReach(false);
  }, [view.level, view.phase]);

  // ---------- playing a card ----------
  const [pending, setPending] = useState(null);
  const mine = (view.mine ?? []).filter((card) => card !== pending);
  const pausedForThem = !here && duo.active;
  const quiet = moment && moment.kind !== "shh" ? true : false;
  // The breath after a card too early ends at the server's stamp, the same moment on both phones.
  const breathed = useReached(view.lockUntil ? toLocal(view.lockUntil) : null);
  const canPlay = duo.active && view.phase === "play" && mine.length > 0 && pending == null && !pausedForThem && !quiet && breathed;
  const play = async () => {
    if (!canPlay) return;
    const card = mine[0];
    setPending(card);
    haptic("medium");
    duo.signal("reach", { on: false });
    await move({ type: "play", level: view.level, card }, { quiet: true });
    setPending(null);
  };

  // ---------- holding ready ----------
  const ready = async () => {
    duo.signal("hold", { on: false });
    haptic("success");
    return Boolean(await move({ type: "ready", level: view.level }, { quiet: true }));
  };

  // The last heart drifting away (or level 8 cleared) gets its moment before the end.
  if (duo.done && !moment?.final) return <End duo={duo} themName={themName} />;

  const fresh = view.level === 1 && view.phase === "ready" && !view.ready[me] && !view.ready[them];
  if (!here && fresh) {
    return (
      <div className="hush hush--waiting" data-me={me}>
        <Waiting duo={duo} title="hush is for two" line="the cards wait until you’re both here ♡" />
      </div>
    );
  }

  // A moment from a level that's already over (its last card, a level cleared): show that level, and
  // keep the next level's hands out of sight until it's done.
  const pastLevel = Boolean(moment && moment.kind !== "shh" && moment.level != null && moment.level < view.level);
  // The heart that came back drops into its slot as its moment ends.
  const bonusLanded = landed;
  const pileTop = pending != null ? [...view.pile, { card: pending, by: me, pending: true }] : view.pile;
  return (
    <div className="hush" data-me={me} data-phase={view.phase} style={{ "--level": pastLevel ? moment.level : view.level }}>
      <div className="hush__sky" aria-hidden="true">
        <Moon />
        {STARS.map(([x, y, d], i) => (
          <span key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
        ))}
      </div>
      <TheirHand count={pastLevel ? 0 : view.theirs} owner={them} name={themName} reach={theirReach} />
      <div className="hush__middle">
        <div className="hush__status">
          <Hearts hearts={moment?.kind === "miss" ? moment.hearts : moment?.kind === "clear" && moment.bonus ? view.hearts - 1 : view.hearts} fresh={bonusLanded} />
          <span className="hush__level">
            level <b>{pastLevel ? moment.level : view.level}</b>
            <span>/{LEVELS}</span>
          </span>
        </div>
        <div className="hush__table">
          {moment?.kind === "miss" ? (
            <MissMoment key={moment.key} moment={moment} me={me} />
          ) : moment?.kind === "clear" ? (
            <ClearMoment key={moment.key} moment={moment} />
          ) : view.phase === "ready" ? (
            <HoldReady duo={duo} themName={themName} onReady={ready} theirHold={theirHold} paused={pausedForThem} />
          ) : (
            <Pile pile={pileTop} me={me} missed={view.missed} />
          )}
          {moment?.kind === "shh" && view.phase === "play" && <ShhMoment />}
        </div>
      </div>
      <MyHand
        cards={pastLevel ? [] : mine}
        owner={me}
        canPlay={canPlay}
        onPlay={play}
        onReach={(on) => duo.signal("reach", { on })}
        hint={view.phase === "play" && !pausedForThem ? (mine.length ? (view.level === 1 && !view.pile.length ? "tap your card when it feels right ♡" : "") : view.theirs ? `your hand is empty · ${themName} has ${view.theirs} left` : "") : ""}
      />
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
      {pausedForThem && <Waiting duo={duo} overlay title="paused ♡" line={`the cards wait until ${themName} is back`} />}
    </div>
  );
}

const PRAISE = ["so in sync ✨", "lovely, you two ♡", "like one mind ✦", "beautifully done ♡", "wow, you two ✨", "so calm, so close ♡", "nearly there ✦"];

// A few faint stars, fixed so they don't jump between renders.
const STARS = [
  [8, 12, 0],
  [22, 30, 1.2],
  [88, 9, 0.6],
  [74, 26, 2.1],
  [12, 62, 1.7],
  [92, 54, 0.3],
  [50, 6, 2.6],
  [64, 70, 1],
];

const Moon = () => (
  <svg className="hush__moon" viewBox="0 0 46 46">
    <clipPath id="hush-moon">
      <circle cx="23" cy="23" r="21" />
    </clipPath>
    <g clipPath="url(#hush-moon)">
      <circle cx="23" cy="23" r="21" />
      <circle className="hush__crater" cx="15" cy="16" r="4" />
      <circle className="hush__crater" cx="29" cy="31" r="5" />
      <circle className="hush__crater" cx="31" cy="13" r="2.4" />
      <circle className="hush__shadow" cx="23" cy="23" r="22" />
    </g>
  </svg>
);

function Hearts({ hearts, fresh }) {
  const shown = Math.max(HEARTS, hearts);
  return (
    <span className="hush-hearts" role="img" aria-label={`${hearts} heart${hearts === 1 ? "" : "s"} left`}>
      {Array.from({ length: shown }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" data-full={i < hearts || undefined} data-fresh={(fresh && i === hearts - 1) || undefined} aria-hidden="true">
          <path d="M12 20.3C6.6 16.6 3.5 13.6 3.5 9.9 3.5 7.5 5.4 5.5 7.8 5.5c1.7 0 3.2.9 4.2 2.4 1-1.5 2.5-2.4 4.2-2.4 2.4 0 4.3 2 4.3 4.4 0 3.7-3.1 6.7-8.5 10.4z" />
        </svg>
      ))}
    </span>
  );
}

function Mark({ owner }) {
  return <Avatar owner={owner} />;
}

function NumberCard({ value, owner, size = "hand", className = "", style, ...rest }) {
  return (
    <span className={`hush-card hush-card--${size} ${className}`.trim()} data-owner={owner} style={style} {...rest}>
      <span className="hush-card__corner" aria-hidden="true">
        {value}
      </span>
      <span className="hush-card__value">{value}</span>
      <Mark owner={owner} />
    </span>
  );
}

function TheirHand({ count, owner, name, reach }) {
  return (
    <div className="hush__them" aria-label={`${name} holds ${count} card${count === 1 ? "" : "s"}`}>
      <div className="hush-fan hush-fan--them" data-owner={owner} data-reach={reach || undefined}>
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className="hush-back" style={{ "--i": i, "--n": count }}>
            <Mark owner={owner} />
          </span>
        ))}
      </div>
      <span className="hush__them-label">{count ? `${name} · ${count}` : `${name} · empty hand`}</span>
    </div>
  );
}

function MyHand({ cards, owner, canPlay, onPlay, onReach, hint }) {
  const [lowest, ...rest] = cards;
  return (
    <div className="hush__me">
      <div className="hush-fan hush-fan--me" data-owner={owner} style={{ "--n": cards.length }}>
        {lowest != null && (
          <button
            type="button"
            key={lowest}
            className="hush-play"
            data-can={canPlay || undefined}
            disabled={!canPlay}
            aria-label={`play your lowest card, ${lowest}`}
            onPointerDown={() => canPlay && onReach(true)}
            onPointerLeave={() => onReach(false)}
            onClick={onPlay}
          >
            <NumberCard value={lowest} owner={owner} size="hand" />
          </button>
        )}
        {rest.map((card, i) => (
          <NumberCard key={card} value={card} owner={owner} size="hand" className="hush-card--rest" style={{ "--i": i + 1 }} aria-hidden="true" />
        ))}
      </div>
      <p className="hush__hint" aria-live="polite">
        {hint}
      </p>
    </div>
  );
}

function Pile({ pile, me, missed }) {
  const top = pile.slice(-3);
  return (
    <div className="hush-pile" aria-label={pile.length ? `played so far: ${pile.map((p) => p.card).join(", ")}` : "nothing played yet"}>
      <div className="hush-pile__stack">
        {top.length === 0 && (
          <span className="hush-pile__empty">
            <span>lowest first</span>
            <span>no talking ♡</span>
          </span>
        )}
        {top.map((entry, i) => (
          <NumberCard
            key={`${entry.card}`}
            value={entry.card}
            owner={entry.by}
            size="pile"
            className="hush-pile__card"
            data-top={i === top.length - 1 || undefined}
            data-from={entry.by === me ? "me" : "them"}
            data-pending={entry.pending || undefined}
            style={{ "--tilt": `${((entry.card * 37) % 13) - 6}deg`, "--depth": top.length - 1 - i }}
          />
        ))}
      </div>
      {missed.length > 0 && (
        <p className="hush-pile__aside">
          set aside{" "}
          {missed.map((m) => (
            <span key={m.card} data-owner={m.by}>
              {m.card}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function HoldReady({ duo, themName, onReady, theirHold, paused }) {
  const { view, me, them } = duo;
  const mineReady = view.ready[me];
  const theirsReady = view.ready[them];
  const [holding, setHolding] = useState(false);
  const [sent, setSent] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setSent(false), [view.level]);
  const done = mineReady || sent;
  const release = () => {
    if (!holding) return;
    clearTimeout(timer.current);
    setHolding(false);
    duo.signal("hold", { on: false });
  };
  const press = (event) => {
    if (done || paused || !duo.active || event.button > 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setHolding(true);
    haptic("light");
    duo.signal("hold", { on: true });
    timer.current = setTimeout(async () => {
      setHolding(false);
      setSent(true);
      if (!(await onReady())) setSent(false);
    }, HOLD_MS);
  };
  const cards = view.level;
  let line;
  if (done && theirsReady) line = "shh… ✦";
  else if (done) line = theirHold ? `${themName} is holding… ♡` : `you’re ready · waiting for ${themName}`;
  else if (theirsReady) line = `${themName} is ready ♡ hold when you are`;
  else if (theirHold) line = `${themName} is holding… hold with them ♡`;
  else line = holding ? "breathe… and keep holding" : "press and hold when you feel calm ♡";
  return (
    <div className="hush-ready" data-holding={holding || undefined} data-done={done || undefined}>
      <p className="hush-ready__title">level {view.level}</p>
      <p className="hush-ready__sub">
        {cards} card{cards === 1 ? "" : "s"} each
        {view.level === 1 ? " · the lower it is, the sooner it goes ♡" : ""}
      </p>
      <button
        type="button"
        className="hush-stone"
        data-owner={me}
        aria-label={done ? "you’re ready" : "press and hold to say you’re ready"}
        aria-pressed={done}
        disabled={paused || !duo.active}
        onPointerDown={press}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          // Keyboards and VoiceOver can't hold: a plain activation counts.
          if (event.detail === 0 && !done && !paused) {
            setSent(true);
            onReady().then((ok) => ok || setSent(false));
          }
        }}
        style={{ "--hold": `${HOLD_MS}ms` }}
      >
        <span className="hush-stone__theirs" data-owner={them} data-on={theirsReady || undefined} data-live={(theirHold && !theirsReady) || undefined} aria-hidden="true" />
        <span className="hush-stone__mine" data-on={done || undefined} aria-hidden="true" />
        <span className="hush-stone__face">{done ? <Soft>ready ♡</Soft> : holding ? "hold…" : "hold"}</span>
      </button>
      <p className="hush-ready__line" aria-live="polite">
        {line}
      </p>
    </div>
  );
}

/** A card played too early: the lower one floats up, a heart drifts away. Nobody's fault. */
function MissMoment({ moment, me }) {
  const lower = moment.lower ?? [];
  const top = lower.length ? Math.max(...lower) : null;
  const close = top != null && moment.card - top <= 3;
  const list = lower.length === 1 ? `${lower[0]} was` : `${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]} were`;
  const words = close && lower.length === 1 ? `${top} and ${moment.card} were so close` : close ? `${list} waiting · ${top} so close` : `${list} still waiting`;
  return (
    <div className="hush-moment hush-moment--miss" role="status" aria-live="assertive">
      <div className="hush-moment__cards" data-from={moment.holder === me ? "me" : "them"}>
        {lower.map((card, i) => (
          <NumberCard key={card} value={card} owner={moment.holder} size={lower.length > 2 ? "hand" : "pile"} className="hush-moment__card" style={{ "--i": i }} />
        ))}
      </div>
      <p className="hush-moment__words">{words}</p>
      <p className="hush-moment__sub">{moment.hearts > 0 ? "keep going together ♡" : "that was our last heart ♡"}</p>
      <svg className="hush-moment__heart" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20.3C6.6 16.6 3.5 13.6 3.5 9.9 3.5 7.5 5.4 5.5 7.8 5.5c1.7 0 3.2.9 4.2 2.4 1-1.5 2.5-2.4 4.2-2.4 2.4 0 4.3 2 4.3 4.4 0 3.7-3.1 6.7-8.5 10.4z" />
      </svg>
    </div>
  );
}

function ClearMoment({ moment }) {
  if (moment.final)
    return (
      <div className="hush-moment hush-moment--clear" role="status" aria-live="assertive">
        <p className="hush-moment__big">level 8 ✓</p>
        <p className="hush-moment__words">every last card, in order</p>
        <Trail pile={moment.pile} />
      </div>
    );
  return (
    <div className="hush-moment hush-moment--clear" role="status" aria-live="assertive">
      <p className="hush-moment__big">level {moment.level} ✓</p>
      {moment.bonus && <p className="hush-moment__words">a heart came back</p>}
      <Trail pile={moment.pile} />
      {moment.bonus && (
        <svg className="hush-moment__gift" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20.3C6.6 16.6 3.5 13.6 3.5 9.9 3.5 7.5 5.4 5.5 7.8 5.5c1.7 0 3.2.9 4.2 2.4 1-1.5 2.5-2.4 4.2-2.4 2.4 0 4.3 2 4.3 4.4 0 3.7-3.1 6.7-8.5 10.4z" />
        </svg>
      )}
    </div>
  );
}

/** A level's cards in the order they went down, partner A's red and partner B's lavender, woven together. */
function Trail({ pile }) {
  if (!pile?.length) return null;
  return (
    <div className="hush-end__trail hush-moment__trail" aria-label={`in order: ${pile.map((entry) => entry.card).join(", ")}`}>
      {pile.map((entry, i) => (
        <span key={entry.card} data-owner={entry.by} data-kind="played" style={{ "--i": i }}>
          {entry.card}
        </span>
      ))}
    </div>
  );
}

function ShhMoment() {
  return (
    <div className="hush-moment hush-moment--shh" role="status" aria-live="assertive">
      {/* The moon itself, a finger on its lips. */}
      <svg className="hush-moment__shh" viewBox="0 0 92 92" aria-hidden="true">
        <circle cx="46" cy="46" r="38" fill="#ffe9bd" />
        <circle cx="30" cy="27" r="6" fill="#f6d79a" />
        <circle cx="66" cy="66" r="4.5" fill="#f6d79a" />
        <path d="M24 42q6 6 12 0M56 42q6 6 12 0" fill="none" stroke="#5a2c3e" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="25" cy="53" r="5" fill="#f9a8a0" />
        <circle cx="67" cy="53" r="5" fill="#f9a8a0" />
        <circle cx="46" cy="57" r="4.6" fill="#8d3146" />
        <rect x="40.5" y="48" width="11" height="40" rx="5.5" fill="#fff6e3" stroke="#5a2c3e" strokeWidth="2.6" />
      </svg>
      <p className="hush-moment__big">shh…</p>
    </div>
  );
}

/** The end: all eight levels together, or how far you got, with the last level's cards in order. */
function End({ duo, themName }) {
  const { view, result, me } = duo;
  const won = result?.won;
  const stopped = result?.ended === "stopped";
  const reached = won ? LEVELS : (result?.level ?? view.level);
  // The last level's cards in number order: played, set aside (dashed), still in hand (faded).
  const left = view.hands ? [...view.hands[me].map((card) => ({ card, by: me, kind: "left" })), ...view.hands[duo.them].map((card) => ({ card, by: duo.them, kind: "left" }))] : [];
  const played = (view.pile?.length ?? 0) + (view.missed?.length ?? 0) > 0;
  const trail = [...(view.pile ?? []).map((p) => ({ card: p.card, by: p.by, kind: "played" })), ...(view.missed ?? []).map((m) => ({ card: m.card, by: m.by, kind: "aside" })), ...left].sort((a, b) => a.card - b.card);
  return (
    <div className="hush hush--end" data-me={me} data-won={won || undefined} style={{ "--level": reached }}>
      <div className="hush__sky" aria-hidden="true">
        <Moon />
        {STARS.map(([x, y, d], i) => (
          <span key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
        ))}
      </div>
      {won && (
        <div className="hush-float" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} style={{ "--x": `${8 + i * 10.5}%`, "--d": `${(i * 0.37) % 2.2}s` }}>
              {i % 3 === 0 ? "✦" : "♥"}
            </span>
          ))}
        </div>
      )}
      <div className="hush-end">
        {/* The headline above says how it ended; this is the keepsake. */}
        {won ? (
          <p className="hush-end__hearts" aria-label={`${result.hearts ?? view.hearts} hearts left`}>
            {Array.from({ length: LEVELS }, (_, i) => (
              <span key={i} style={{ "--i": i }}>
                ♥
              </span>
            ))}
          </p>
        ) : (
          // The level it ended on, big; the headline above counts the ones cleared.
          <p className="hush-end__level">
            <span>level</span> {reached}
          </p>
        )}
        <p className="hush-end__sub">
          {won
            ? `with ${result.hearts ?? view.hearts} heart${(result.hearts ?? view.hearts) === 1 ? "" : "s"} to spare${view.slips === 0 ? " · perfectly quiet" : ""}`
            : stopped
              ? `that's where you stopped ♡`
              : `was the tricky one ♡`}
        </p>
        {!won && played && (
          <div className="hush-end__trail" aria-label={`level ${reached}, in order: ${trail.map((t) => t.card).join(", ")}`}>
            {trail.map((t, i) => (
              <span key={t.card} data-owner={t.by} data-kind={t.kind} style={{ "--i": i }}>
                {t.card}
              </span>
            ))}
          </div>
        )}
        {!won && played && <p className="hush-end__note">{`level ${reached} in order · dashed were set aside${left.length ? ", faded still in hand" : ""}`}</p>}
      </div>
    </div>
  );
}
