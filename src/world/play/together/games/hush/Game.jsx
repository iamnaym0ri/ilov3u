import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { HEARTS, LEVELS } from "../../../../../../shared/duo/hush.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, deal, fly, hold, letGo, lift, spring, squash } from "../../../games/_solo/motion.js";
import { useDrag } from "../../../games/_solo/show.jsx";
import { play as sound } from "../../../games/luck/_kit/sound.js";
import { Mark as Avatar } from "../../DuoStage.jsx";
import { useDuoSignal } from "../../useDuo.js";
import Soft from "../_live/Heart.jsx";
import Waiting from "../_live/Waiting.jsx";
import { reducedMotion, useQuickPoll, useReached, useToLocal } from "../_live/live.js";
import "./hush.css";

// hush: live, together, without a word. A table at night under a window: their cards stand on the sill,
// yours in a rack in front of you, and the candles in between are your hearts. Before each level you both
// press and hold the lamp; then lay your numbers down lowest first: tap your lowest card, or take it over
// to the table yourself, when it feels right. A card that was played too early isn't anyone's fault: the
// lower card comes to lie beside it, a candle goes out, and you keep going. Rules: shared/duo/hush.js.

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
      feel("right", 0, { quiet: true });
      sound("soft");
      setSaid(`level ${view.level} begins. shh. your cards: ${view.mine.join(", ")}`);
      return;
    }
    if (fresh && (last.type === "play" || last.type === "miss")) {
      dropShh();
      if (last.by !== me) {
        feel("set", 0, { quiet: true });
        sound("paper");
      }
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
        push({ kind: "miss", ms: final ? (last.cleared ? 1200 : FINAL_MS) : Math.max(900, Math.min(MISS_MS, breath)), final, key: `m${view.event}`, level: last.level, card: last.card, by: last.by, pile: last.pile ?? view.pile ?? [], lower: last.lower, holder: last.by === me ? them : me, hearts: final ? 0 : last.cleared && last.bonus ? view.hearts - 1 : view.hearts });
        feel("gone");
      }
      if (last.cleared) push({ kind: "clear", ms: final ? (last.type === "miss" ? 1100 : FINAL_MS) : CLEAR_MS, final, key: `c${view.event}`, level: last.cleared, bonus: last.bonus, by: last.type === "miss" ? null : last.by, pile: last.pile ?? view.pile ?? [] });
      return;
    }
    // Skipped past a miss (a slow refresh): still say so, gently.
    if (prev && view.level === prev.level && view.hearts < prev.hearts && view.missed.length > prev.missed.length) {
      const fresh = view.missed.slice(prev.missed.length);
      push({ kind: "miss", ms: MISS_MS, key: `s${view.event}`, level: view.level, card: fresh[0].under, lower: fresh.map((m) => m.card), holder: fresh[0].by, hearts: view.hearts });
    }
    if (prev && !prev.ready?.[them] && view.ready?.[them] && view.phase === "ready") {
      feel("tap", 0, { quiet: true });
      sound("chime");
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
  const room = useRef(null);
  // Where my card left from (its place in the rack, or wherever the finger let go of it).
  const from = useRef(null);
  const play = async (box) => {
    if (!canPlay) return;
    const card = mine[0];
    from.current = box ?? null;
    setPending(card);
    feel("set", 0, { quiet: true });
    sound("paper");
    duo.signal("reach", { on: false });
    await move({ type: "play", level: view.level, card }, { quiet: true });
    setPending(null);
  };

  // ---------- holding ready ----------
  const ready = async () => {
    duo.signal("hold", { on: false });
    feel("right", 1);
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
  const hearts = moment?.kind === "miss" ? moment.hearts : moment?.kind === "clear" && moment.bonus ? view.hearts - 1 : view.hearts;
  const level = pastLevel ? moment.level : view.level;
  return (
    <div className="hush" ref={room} data-me={me} data-phase={view.phase} data-lit={Math.min(3, hearts)} style={{ "--level": level }}>
      <Window level={level}>
        <TheirHand count={pastLevel ? 0 : view.theirs} owner={them} name={themName} reach={theirReach} />
      </Window>
      <i className="bo-hu-pool" aria-hidden="true" />
      <div className="hush__table">
        <Hearts hearts={hearts} fresh={bonusLanded} />
        <div className="bo-hu-play">
          {moment?.kind === "miss" ? (
            <MissMoment key={moment.key} moment={moment} me={me} room={room} />
          ) : moment?.kind === "clear" ? (
            <ClearMoment key={moment.key} moment={moment} me={me} room={room} />
          ) : view.phase === "ready" ? (
            <HoldReady duo={duo} themName={themName} onReady={ready} theirHold={theirHold} paused={pausedForThem} />
          ) : (
            <Pile pile={pileTop} me={me} missed={view.missed} room={room} from={from} quiet={moment?.kind === "shh"} />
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
  [21, 16, 0],
  [30, 52, 1.2],
  [71, 14, 0.6],
  [64, 40, 2.1],
  [93, 62, 1.7],
  [5, 74, 0.3],
  [44, 12, 2.6],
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

/** The window at the far side of the table: the moon (it fills with every level), the roofs asleep, and a sill to stand things on. */
const Window = ({ level, children }) => (
  <div className="bo-hu-window">
    <div className="hush__sky" aria-hidden="true">
      <Moon />
      {STARS.map(([x, y, d], i) => (
        <span key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
      ))}
      <svg className="bo-hu-roofs" viewBox="0 0 420 46" preserveAspectRatio="xMidYMax slice">
        <path d="M0 46V26l16-12 16 12v4h14V18h30v12h12l20-16 20 16v6h22V22l12-9 12 9v16h26V26h34v10h18l22-18 22 18h16V24h30v8h14l18-14 18 14v14Z" />
        <path className="bo-hu-panes" d="M12 30h7v8h-7ZM54 26h6v7h-6ZM103 33h7v8h-7ZM210 32h6v7h-6ZM264 34h7v8h-7ZM366 32h7v8h-7Z" />
      </svg>
      <i />
      <i />
    </div>
    <span className="hush__level">
      level <b>{level}</b>
      <span>/{LEVELS}</span>
    </span>
    {children}
  </div>
);

/** What stands in a row closes up when one leaves it, and the one that comes to the front grows into its place. New ones are dealt. */
function useCloseUp(row, count) {
  const was = useRef(new Map());
  useLayoutEffect(() => {
    const now = new Map();
    const fresh = [];
    for (const node of row.current?.querySelectorAll("[data-key]") ?? []) {
      const b = node.getBoundingClientRect();
      const a = was.current.get(node.dataset.key);
      now.set(node.dataset.key, b);
      if (!a) fresh.push(node);
      else if (Math.abs(a.left - b.left) + Math.abs(a.width - b.width) > 1) spring(node, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: a.width / (b.width || 1) }, {}, { kind: "soft" });
    }
    was.current = now;
    if (fresh.length) deal(fresh, { from: { y: 44, opacity: 0, scale: 0.94 }, step: 60 });
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps
}

const FLAME = "M15 24C8.5 19.6 5.5 16 5.5 11.6 5.5 8.4 7.9 6 10.8 6c1.8 0 3.3.9 4.2 2.500C15.9 6.9 17.4 6 19.2 6c2.9 0 5.3 2.4 5.3 5.6 0 4.4-3 8-9.5 12.400Z";
/** The hearts are candles: a flame for each one left, a curl of smoke for each one lost. */
function Hearts({ hearts, fresh }) {
  const shown = Math.max(HEARTS, hearts);
  return (
    <span className="hush-hearts" role="img" aria-label={`${hearts} heart${hearts === 1 ? "" : "s"} left`}>
      {Array.from({ length: shown }, (_, i) => (
        <svg key={i} viewBox="0 0 30 56" data-full={i < hearts || undefined} data-fresh={(fresh && i === hearts - 1) || undefined} style={{ "--i": i }} aria-hidden="true">
          <path className="bo-hu-wax" d="M8 32c0-3 14-3 14 0v19c0 3-14 3-14 0Z" />
          <path className="bo-hu-drip" d="M8 33c2 3 3 0 4.5 1.500S13 41 15 40s1-6 2.5-6S20 37 22 34v-2c0-3-14-3-14 0Z" />
          <path className="bo-hu-wick" d="M15 31v-5" />
          <path className="bo-hu-smoke" d="M15 24c-5-4 4-7 0-12s3-6 1-10" />
          <g className="bo-hu-flame">
            <path d={FLAME} />
            <path className="bo-hu-core" d="M15 21.500c-3-2.2-4.6-4-4.6-6.2 0-1.5 1-2.5 2.3-2.5 1 0 1.8.5 2.3 1.4.5-.9 1.3-1.4 2.3-1.4 1.3 0 2.3 1 2.3 2.5 0 2.2-1.6 4-4.6 6.200Z" />
          </g>
        </svg>
      ))}
    </span>
  );
}

function Mark({ owner }) {
  return <Avatar owner={owner} />;
}

/** `turns`: it comes with its back to you, and turns over on the way. */
function NumberCard({ value, owner, size = "hand", className = "", turns = false, style, ...rest }) {
  return (
    <span className={`hush-card hush-card--${size} ${className}`.trim()} data-owner={owner} data-turns={turns || undefined} style={style} {...rest}>
      <span className="bo-hu-face">
        <span className="hush-card__value" data-three={value > 99 || undefined}>
          {value}
        </span>
        <Mark owner={owner} />
      </span>
      {turns && (
        <span className="hush-back bo-hu-cover" aria-hidden="true">
          <Mark owner={owner} />
        </span>
      )}
    </span>
  );
}

function TheirHand({ count, owner, name, reach }) {
  const row = useRef(null);
  useCloseUp(row, count);
  return (
    <div className="hush__them" aria-label={`${name} holds ${count} card${count === 1 ? "" : "s"}`}>
      <div className="hush-fan hush-fan--them" ref={row} data-owner={owner} data-reach={reach || undefined}>
        {Array.from({ length: count }, (_, i) => (
          <span key={count - i} data-key={count - i} className="bo-hu-stand">
            <span className="hush-back">
              <Mark owner={owner} />
            </span>
          </span>
        ))}
        <i className="bo-hu-rack" aria-hidden="true" />
      </div>
      <span className="hush__them-label">{count ? `${name} · ${count}` : `${name} · empty hand`}</span>
    </div>
  );
}

function MyHand({ cards, owner, canPlay, onPlay, onReach, hint }) {
  const [lowest, ...rest] = cards;
  const row = useRef(null);
  const node = useRef(null);
  const taken = useRef(false);
  useCloseUp(row, cards.join());
  // Take it by hand: it hangs on the finger. Over the table it's laid down; anywhere else it goes back (a second thought costs nothing).
  const drag = useDrag({
    start: () => {
      if (!canPlay) return false;
      taken.current = true;
      feel("lift");
      lift(node.current, { scale: 1.06, y: -4 });
      return true;
    },
    move: ({ dx, dy, vx }) => hold(node.current, { x: dx, y: dy, scale: 1.06, rotate: Math.max(-7, Math.min(7, (vx ?? dx * 3) / 60)) }),
    end: ({ dy, vy, cancelled }) => {
      onReach(false);
      setTimeout(() => (taken.current = false), 60);
      if (!cancelled && canPlay && (dy < -84 || (vy < -700 && dy < -24))) onPlay(node.current?.getBoundingClientRect());
      else letGo(node.current, { kind: "soft" });
    },
  });
  return (
    <div className="hush__me">
      <div className="hush-fan hush-fan--me" ref={row} data-owner={owner} style={{ "--n": cards.length }}>
        {lowest != null && (
          <button
            type="button"
            key={lowest}
            data-key={lowest}
            ref={node}
            className="hush-play"
            data-can={canPlay || undefined}
            disabled={!canPlay}
            aria-label={`play your lowest card, ${lowest}`}
            {...drag}
            onPointerDown={(event) => {
              if (canPlay) onReach(true);
              drag.onPointerDown(event);
            }}
            onPointerLeave={() => taken.current || onReach(false)}
            onClick={() => taken.current || onPlay(node.current?.getBoundingClientRect())}
          >
            <NumberCard value={lowest} owner={owner} size="hand" />
          </button>
        )}
        {rest.map((card, i) => (
          <NumberCard key={card} data-key={card} value={card} owner={owner} size="hand" className="hush-card--rest" style={{ "--i": i + 1 }} aria-hidden="true" />
        ))}
        <i className="bo-hu-rack" aria-hidden="true" />
      </div>
      <p className="hush__hint" aria-live="polite">
        {hint}
      </p>
    </div>
  );
}

/** Nobody lays a card down quite straight: a little turned, the same on both phones. */
const tilt = (card) => `${((card * 37) % 13) - 6}deg`;
/** Where the other one's cards stand, for what comes from there. */
const farRack = (room) => room.current?.querySelector(".hush-fan--them")?.getBoundingClientRect();
const nearRack = (room) => room.current?.querySelector(".hush-fan--me")?.getBoundingClientRect();
/** A card laid on the table from wherever it was, bigger as it comes nearer to the light. */
function layDown(node, box, { size, delay = 0 } = {}) {
  if (!node || !box) return Promise.resolve(false);
  const here = node.getBoundingClientRect();
  return fly(node, box, here, { arc: 16, ms: 330, scale: [size ?? Math.min(1, box.width / (here.width || 1)), 1], lands: 0.55, delay });
}

function Pile({ pile, me, missed, room, from, quiet }) {
  const top = pile.slice(-3);
  const node = useRef(null);
  const last = pile.at(-1);
  const seen = useRef(last?.card);
  useLayoutEffect(() => {
    if (last == null || last.card === seen.current) return;
    seen.current = last.card;
    const box = last.by === me ? (from.current ?? nearRack(room)) : farRack(room);
    layDown(node.current, box, last.by === me ? {} : { size: 0.4 });
    from.current = null;
  }, [last?.card]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="hush-pile" aria-label={pile.length ? `played so far: ${pile.map((p) => p.card).join(", ")}` : "nothing played yet"}>
      <div className="hush-pile__stack">
        <span className="hush-pile__empty" data-quiet={quiet || top.length > 0 || undefined} aria-hidden={quiet || top.length > 0 || undefined}>
          <span>lowest first</span>
          <span>no talking ♡</span>
        </span>
        {top.map((entry, i) => (
          <span key={`${entry.card}`} className="bo-hu-laid" ref={i === top.length - 1 ? node : null} data-under={i < top.length - 1 || undefined}>
            <NumberCard
              value={entry.card}
              owner={entry.by}
              size="pile"
              className="hush-pile__card"
              turns={entry.by !== me}
              data-top={i === top.length - 1 || undefined}
              data-pending={entry.pending || undefined}
              style={{ "--tilt": tilt(entry.card), "--depth": top.length - 1 - i }}
            />
          </span>
        ))}
      </div>
      <p className="hush-pile__aside" data-none={!missed.length || undefined}>
        {missed.length > 0 && "set aside "}
        {missed.map((m) => (
          <span key={m.card} data-owner={m.by}>
            {m.card}
          </span>
        ))}
      </p>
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
    feel("tap", 0, { quiet: true });
    duo.signal("hold", { on: false });
  };
  const press = (event) => {
    if (done || paused || !duo.active || event.button > 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setHolding(true);
    feel("lift");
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

/**
 * A card played too early: it lands, and the lower one comes from its rack and lies down before it, where it belongs. A candle goes
 * out. Nobody's fault.
 */
function MissMoment({ moment, me, room }) {
  const lower = moment.lower ?? [];
  const top = lower.length ? Math.max(...lower) : null;
  const close = top != null && moment.card - top <= 3;
  const list = lower.length === 1 ? `${lower[0]} was` : `${lower.slice(0, -1).join(", ")} and ${lower[lower.length - 1]} were`;
  const words = close && lower.length === 1 ? `${top} and ${moment.card} were so close` : close ? `${list} waiting · ${top} so close` : `${list} still waiting`;
  const row = useRef(null);
  useLayoutEffect(() => {
    const box = row.current?.getBoundingClientRect();
    const nodes = [...(row.current?.children ?? [])];
    const played = nodes.at(-1);
    if (!box || !played) return;
    const its = played.getBoundingClientRect();
    const middle = { left: box.left + box.width / 2 - its.width / 2, top: its.top, width: its.width, height: its.height };
    const dx = middle.left - its.left;
    // By me, it's lying there already (it went down when I let go of it); theirs still has the way over the table.
    if (moment.by !== me && farRack(room)) fly(played, farRack(room), middle, { arc: 16, ms: 330, scale: [0.4, 1], hold: true }).then(() => spring(played, { x: dx }, {}, { kind: "soft" }));
    else spring(played, { x: dx }, {}, { kind: "soft", delay: 330 });
    const rack = moment.holder === me ? nearRack(room) : farRack(room);
    nodes.slice(0, -1).forEach((node, i) => layDown(node, rack, { size: moment.holder === me ? 0.72 : 0.4, delay: 480 + i * 90 }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const size = lower.length > 2 ? "hand" : "pile";
  return (
    <div className="hush-moment hush-moment--miss" role="status" aria-live="assertive">
      <div className="bo-hu-row">
        <i className="hush-pile__empty" aria-hidden="true" />
        <div className="hush-moment__cards" ref={row}>
          {lower.map((card) => (
            <span key={card} className="bo-hu-laid">
              <NumberCard value={card} owner={moment.holder} size={size} className="hush-moment__card" turns={moment.holder !== me} />
            </span>
          ))}
          <span className="bo-hu-laid">
            <NumberCard value={moment.card} owner={moment.by ?? (moment.holder === me ? (me === "a" ? "b" : "a") : me)} size={size} />
          </span>
        </div>
      </div>
      <p className="hush-moment__words">{words}</p>
      <p className="hush-moment__sub">{moment.hearts > 0 ? "keep going together ♡" : "that was our last heart ♡"}</p>
    </div>
  );
}

/** A level cleared: the last card lands, then the pile is laid out in the order it went down. */
function ClearMoment({ moment, me, room }) {
  const box = useRef(null);
  const last = moment.by ? moment.pile?.at(-1) : null;
  useLayoutEffect(() => {
    const laid = box.current?.querySelector(".bo-hu-last:not(.bo-hu-mat)");
    if (laid && last.by !== me) layDown(laid, farRack(room), { size: 0.4 });
    const all = [...(box.current?.querySelectorAll(".hush-end__trail > span") ?? [])];
    const from = (laid ?? box.current)?.getBoundingClientRect();
    if (from) deal(all, { from: (i, node) => { const b = node.getBoundingClientRect(); return { x: from.left + from.width / 2 - b.left - b.width / 2, y: from.top + from.height / 2 - b.top - b.height / 2, scale: 1.5, rotate: (i % 2 ? 1 : -1) * 6, opacity: 0 }; }, step: 45, delay: laid ? 540 : 60 });
    const timer = setTimeout(() => {
      feel("right", Math.min(6, moment.level - 1), { quiet: Boolean(moment.final) });
      squash(box.current?.querySelector(".hush-moment__big"));
    }, laid ? 620 : 120);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="hush-moment hush-moment--clear" ref={box} data-lands={last ? true : undefined} role="status" aria-live="assertive">
      <p className="hush-moment__big">level {moment.final ? LEVELS : moment.level} ✓</p>
      {(moment.final || moment.bonus) && <p className="hush-moment__words">{moment.final ? "every last card, in order" : "a heart came back"}</p>}
      <Trail pile={moment.pile} />
      {last && (
        <span className="bo-hu-last bo-hu-mat" aria-hidden="true">
          <i className="hush-pile__empty" />
        </span>
      )}
      {last && (
        <span className="bo-hu-last" aria-hidden="true">
          <NumberCard value={last.card} owner={last.by} size="pile" className="hush-pile__card" turns={last.by !== me} style={{ "--tilt": tilt(last.card), "--depth": 0 }} />
        </span>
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
  const room = useRef(null);
  useEffect(() => {
    if (!won) return;
    const timer = setTimeout(() => {
      const box = room.current?.getBoundingClientRect();
      const lit = room.current?.querySelector(".hush-hearts")?.getBoundingClientRect();
      if (box && lit) burst(room.current, lit.left + lit.width / 2 - box.left, lit.top - box.top + 8, { count: 10, kinds: ["star", "heart"], far: 104, up: 0.8, size: 17 });
    }, 620);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const trail = [...(view.pile ?? []).map((p) => ({ card: p.card, by: p.by, kind: "played" })), ...(view.missed ?? []).map((m) => ({ card: m.card, by: m.by, kind: "aside" })), ...left].sort((a, b) => a.card - b.card);
  return (
    <div className="hush hush--end" ref={room} data-me={me} data-lit={won ? 3 : 1} data-won={won || undefined} style={{ "--level": reached }}>
      <Window level={reached} />
      <i className="bo-hu-pool" aria-hidden="true" />
      <div className="hush-end">
        {/* The headline above says how it ended; this is the keepsake. */}
        {won ? (
          // The moon is full, and these are the candles still burning.
          <div className="hush-end__hearts">
            <Hearts hearts={result.hearts ?? view.hearts} />
          </div>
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
