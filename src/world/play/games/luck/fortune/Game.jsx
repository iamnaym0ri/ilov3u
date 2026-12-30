import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Card, Go, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hold, hop, land, letGo, spring, squash, stillness, stop, way } from "../../_solo/motion.js";
import { useDrag, useShow } from "../../_solo/show.jsx";
import { LuckGame, untilTomorrow } from "../_kit/parts.jsx";
import { useLuck, useLuckAction } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { Awning, Bow, Roll, RoundWindow, Tied, TinBack, TinFront } from "./art.jsx";
import { SWATCHES } from "./colours.js";
import "./fortune.css";
import { useGive } from "../../../together/games/_made/useGive.js";
import { useNames } from "../../../../../lib/account.js";

// Fortune slips, at a little stall. The tin stands on the counter: shaken with the finger it rattles, and with every shake one rolled
// slip climbs a little further out, until it jumps out, up to the line, and hangs there tied with a ribbon. Untied it rolls down.
// The slips of the days before are tied to the same line.

const STEPS = ["shake the tin with your finger until a slip jumps out. one a day.", "untie the ribbon, and it rolls down.", "every slip is kept: they’re tied to the line."];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const stamp = (day) => {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
/** This many shakes get it out. */
const SHAKES = 7;

const Swatch = ({ colour }) => <span className="fortune-swatch" style={{ background: SWATCHES[colour] ?? "#c9a8f5" }} aria-hidden="true" />;
const Seal = ({ level, className = "" }) => (
  <span className={`fortune-seal ${className}`.trim()} lang="ja">
    {level.kanji}
  </span>
);

/** What's written on a slip. */
function Paper({ fortune, number }) {
  return (
    <div className="bo-fo-paper">
      <p className="bo-fo-paper__meta">
        <span>fortune no. {number}</span>
        <span>{stamp(fortune.day)}</span>
      </p>
      <p className="bo-fo-paper__level">
        <Seal level={fortune.level} />
        <b>{fortune.level.label}</b>
      </p>
      <p className="bo-fo-paper__text">{fortune.text}</p>
      <dl className="bo-fo-paper__lucky">
        <div>
          <dt>lucky colour</dt>
          <dd>
            <Swatch colour={fortune.colour} />
            {fortune.colour}
          </dd>
        </div>
        <div>
          <dt>lucky little thing</dt>
          <dd>{fortune.thing}</dd>
        </div>
      </dl>
    </div>
  );
}

function Keepsakes({ open, onClose, history }) {
  const [expanded, setExpanded] = useState(null);
  return (
    <Card open={open} onClose={onClose} title={history.length ? `${history.length} ${history.length === 1 ? "slip" : "slips"} kept` : "your slips"} className="bo-fo-kept">
      {history.length === 0 && <p className="solo-end__line">one for every day you shake the tin. they’re kept here.</p>}
      <ul className="fortune-keep">
        {history.map((entry, index) => {
          const isOpen = expanded === entry.day;
          return (
            <li key={entry.day} data-open={isOpen}>
              <button type="button" aria-expanded={isOpen} onClick={() => (feel("tap"), setExpanded(isOpen ? null : entry.day))}>
                <Seal level={entry.level} className="fortune-seal--small" />
                <span className="fortune-keep__head">
                  <small>
                    {stamp(entry.day)}, no. {history.length - index}
                  </small>
                  <span className="fortune-keep__text">{entry.text}</span>
                </span>
              </button>
              {isOpen && (
                <div className="fortune-keep__more">
                  <span>
                    <Swatch colour={entry.colour} /> {entry.colour}
                  </span>
                  <span>{entry.thing}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <Go onClick={onClose}>close</Go>
    </Card>
  );
}

export default function FortuneGame({ onSticker }) {
  const luck = useLuck();
  // Phase 7b: "send this one to them" (a fortune for you, in play together): the slip, sealed.
  const partner = useNames().partner || "them";
  const gift = useGive("fortune-send", "fortune", { partner });
  const draw = useLuckAction("fortune");
  const [state, setState] = useState("tin"); // tin | falling | hung | open
  const at = useRef(state);
  const go = (next) => {
    at.current = next;
    setState(next);
  };
  const [drawn, setDrawn] = useState(null);
  const [message, setMessage] = useState("");
  const [keepOpen, setKeepOpen] = useState(false);
  const [glad, setGlad] = useState(false);
  const won = useRef([]);
  const stage = useRef(null);
  const tin = useRef(null);
  const peek = useRef(null);
  const slip = useRef(null);
  const tube = useRef(null);
  const clip = useRef(null);
  const inner = useRef(null);
  const me = useRef(null);
  const them = useRef(null);
  const show = useShow();

  const today = luck.data?.fortune?.today ?? null;
  const history = luck.data?.fortune?.history ?? [];
  // (While today’s is still rolled up it isn’t counted, so nothing gives it away.)
  const count = Math.max(0, (luck.data?.fortune?.count ?? 0) - (drawn && state !== "open" ? 1 : 0));
  const fortune = drawn ?? today;
  const before = fortune ? history.filter((entry) => entry.day !== fortune.day) : history;

  // Already drawn today (on this phone or another): the slip hangs there open, ready to reread.
  useEffect(() => {
    if (today && at.current === "tin" && !shaken.current.request) go("open");
  }, [today, state]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the tin ----------
  const shaken = useRef({ n: 0, dir: 0, far: 0, last: 0, request: null, data: null });
  /** One shake: it rattles, and the slip climbs a little. */
  const rattle = () => {
    const now = shaken.current;
    if (at.current !== "tin" || now.failed) return;
    now.n += 1;
    now.last = performance.now();
    play("clack");
    feel("slide", 0, { quiet: true });
    const up = Math.min(1, now.n / SHAKES);
    spring(peek.current, null, { y: -78 * up ** 1.3, rotate: now.n % 2 ? 5 : -5 }, { kind: "lively", hold: true });
    if (now.n === 1) setMessage("");
    // (Asked for with the third shake, so it's here by the time it jumps.)
    if (now.n === 3 && !now.request) {
      now.request = draw.mutateAsync({}).then(
        (data) => {
          now.data = data;
          if (now.n >= SHAKES) jump();
        },
        () => {
          now.request = null;
          now.failed = true;
          now.n = 0;
          spring(peek.current, null, {}, { kind: "soft" });
          setMessage("the tin is stuck. try again in a moment?");
          feel("nope");
          setTimeout(() => (now.failed = false), 700);
        },
      );
    }
    if (now.n >= SHAKES && now.data) jump();
  };

  /** Out it jumps, over and over, up to the line. */
  const jump = () => {
    if (at.current !== "tin") return;
    const { data } = shaken.current;
    const from = peek.current.getBoundingClientRect();
    // The first slip's and the seventh's stickers come from the server with the draw; shown as it opens.
    won.current = data.rewards ?? [];
    setDrawn(data.fortune);
    shaken.current.from = from;
    go("falling");
    play("whoosh");
    feel("lift");
  };
  useLayoutEffect(() => {
    if (state !== "falling") return;
    show(async (rest) => {
      stop(peek.current);
      squash(tin.current, { hard: 0.9 });
      hop(me.current, { high: 12, delay: 60 });
      hop(them.current, { high: 12, delay: 130 });
      const node = slip.current;
      const [a, b] = [shaken.current.from, tube.current.getBoundingClientRect()];
      const [dx, dy] = [a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2];
      if (!stillness()) {
        const n = 42;
        const frames = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const up = Math.sin(Math.min(1, t * 1.16) * 1.5708);
          const over = t > 0.62 ? Math.sin(((t - 0.62) / 0.38) * Math.PI) : 0; // (a little past the line, and down onto it)
          frames.push({ translate: `${(dx * (1 - t) + 34 * Math.sin(t * Math.PI)).toFixed(1)}px ${(dy * (1 - up) - 12 * over).toFixed(1)}px`, rotate: `${(-90 - 270 * (1 - (1 - t) ** 2.9) + 360).toFixed(1)}deg`, scale: (0.3 + 0.7 * t ** 1.4).toFixed(3) });
        }
        await node.animate(frames, { duration: 700 }).finished.catch(() => {});
        // The line gives under it.
        node.parentElement.animate(way("lively").map((t) => ({ translate: `0 ${(9 * (1 - t) * (t < 0 ? 0 : 1)).toFixed(2)}px` })), { duration: way("lively").length * 16.67 });
        node.animate(way("lively").map((t) => ({ rotate: `${(4 * (1 - t)).toFixed(2)}deg` })), { duration: way("lively").length * 16.67 });
      }
      feel("set");
      go("hung");
      await rest(200);
    });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  // With the finger: the tin hangs on it, tips into its own way, and every turn of the hand is a shake.
  const drag = useDrag({
    slack: 4,
    start: () => {
      if (at.current !== "tin" || luck.isPending) return false;
      Object.assign(shaken.current, { dir: 0, far: 0, px: 0, py: 0 });
      feel("lift");
      return true;
    },
    move: ({ dx, dy }) => {
      const now = shaken.current;
      if (at.current !== "tin") return;
      const [x, y] = [Math.max(-70, Math.min(70, dx * 0.8)), Math.max(-90, Math.min(6, dy * 0.8))];
      const [vx, vy] = [dx - now.px, dy - now.py];
      [now.px, now.py] = [dx, dy];
      now.tilt = (now.tilt ?? 0) * 0.72 + Math.max(-16, Math.min(16, vx * 1.1)) * 0.28;
      hold(tin.current, { x, y, rotate: now.tilt });
      // (Along whichever way the hand goes more.)
      const v = Math.abs(vx) > Math.abs(vy) ? vx : vy;
      if (Math.abs(v) < 1.5) return;
      if (Math.sign(v) === now.dir) now.far += Math.abs(v);
      else [now.dir, now.far, now.told] = [Math.sign(v), Math.abs(v), false];
      if (!now.told && now.far > 18 && performance.now() - now.last > 70) {
        now.told = true;
        rattle();
      }
    },
    end: () => letGo(tin.current, { kind: "lively" }).then(() => at.current === "tin" && !stillness() && squash(tin.current, { hard: 0.2 })),
    tap: () => shakeForMe(),
  });

  /** The button (and a tap): the tin shakes by itself. */
  const busy = useRef(false);
  const shakeForMe = () => {
    if (at.current !== "tin" || busy.current || luck.isPending) return;
    busy.current = true;
    show(async (rest) => {
      setTimeout(() => (busy.current = false), 2600);
      const node = tin.current;
      const beats = SHAKES + 1;
      if (!stillness()) {
        const frames = [];
        for (let i = 0; i <= beats * 8; i++) {
          const t = i / (beats * 8);
          const much = Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.6 || 0;
          const s = Math.sin((i / 8) * Math.PI);
          frames.push({ translate: `${(13 * s * much).toFixed(2)}px ${(-26 * much - 8 * Math.abs(s) * much).toFixed(2)}px`, rotate: `${(11 * s * much).toFixed(2)}deg` });
        }
        node.animate(frames, { duration: beats * 133 });
      }
      for (let i = 0; i < beats && at.current === "tin"; i++) {
        await rest(133);
        rattle();
      }
      busy.current = false;
      // (A slow line: it goes on rattling gently until the slip is here.)
      while (at.current === "tin" && shaken.current.request) {
        await rest(420);
        if (at.current !== "tin" || !shaken.current.request) break;
        spring(node, { rotate: 5 }, {}, { kind: "lively" });
        rattle();
      }
    });
  };

  // ---------- the slip ----------
  const unfold = () => {
    if (at.current !== "hung") return;
    go("open");
    setMessage("");
    play("pop");
    feel("tap", 0, { quiet: true });
    show(async (rest) => {
      const high = clip.current.offsetHeight;
      if (!stillness()) {
        // It falls open: the roll runs down, gets thinner, and tugs at the end. (Only moved: the paper lies in a window that comes down with it.)
        const n = 46;
        const down = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          down.push(t ** 1.9);
        }
        for (const t of way("lively").slice(2)) down.push(1 + (t - 1) * 0.045);
        const ms = (down.length * 1000) / 60;
        const stay = { duration: ms, delay: 220, fill: "backwards" };
        clip.current.animate(down.map((t) => ({ translate: `0 ${(-high * (1 - t)).toFixed(1)}px` })), stay);
        inner.current.animate(down.map((t) => ({ translate: `0 ${(high * (1 - t)).toFixed(1)}px` })), stay);
        tube.current.animate(down.map((t) => ({ translate: `0 ${(-high * (1 - t)).toFixed(1)}px`, scale: `1 ${(1 - 0.42 * Math.min(1, t)).toFixed(3)}` })), stay);
        await rest(240);
        play("paper");
        await rest(560);
        play("paper");
        feel("set", 0, { quiet: true });
        slip.current.animate(way("lively").map((t) => ({ rotate: `${(-1.8 * (1 - t)).toFixed(2)}deg` })), { duration: way("lively").length * 16.67 });
        await rest(160);
        setGlad(true);
        land(slip.current.querySelector(".fortune-seal"), { high: 46, lean: -14, hard: 1.2 });
        await rest(150);
      }
      feel("right", 2);
      setGlad(true);
      hop(me.current, { high: 16 });
      hop(them.current, { high: 16, delay: 90 });
      const cards = won.current;
      won.current = [];
      if (cards.length) {
        const [a, b] = [slip.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
        burst(stage.current, a.left - b.left + a.width / 2, a.top - b.top + 90, { count: cards.some((card) => card.id === "st-clover") ? 12 : 8, kinds: ["heart", "star"], far: 110, size: 19 });
      }
      for (const card of cards) onSticker?.(card);
    });
  };
  const pull = useDrag({ slack: 8, start: () => (unfold(), false) }); // (or pulled down)

  const index = fortune ? history.findIndex((entry) => entry.day === fortune.day) : -1;
  const number = index === -1 ? Math.max(1, count) : count - index;
  const hangs = fortune && state !== "tin";
  useLayoutEffect(() => {
    if (state === "open") stop(tin.current);
  }, [state]);

  return (
    <LuckGame game="fortune" ground="mint" bests={false} aria-label="fortune slip" steps={STEPS}>
      <div ref={stage} className="solo-col bo-fo" data-state={state} data-stamped={!drawn || glad || undefined}>
        <RoundWindow />
        <Awning />
        <button type="button" className="bo-fo-line" onClick={() => (feel("tap"), setKeepOpen(true))} aria-label={`keepsakes, ${count} slips kept`}>
          <svg viewBox="0 0 414 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-6 4Q207 46 420 4" />
          </svg>
          {before.slice(0, 6).map((entry, i) => (
            <span key={entry.day} style={{ "--x": [16, 84, 7, 93, 25.500, 74.500][i], "--turn": `${((i * 47) % 13) - 6}deg` }}>
              <Tied tone={i % 3} />
            </span>
          ))}
        </button>

        {hangs && (
          <div className="bo-fo-hang">
            <div ref={slip} className="bo-fo-slip">
              <i className="bo-fo-strings" aria-hidden="true" />
              <div ref={clip} className="bo-fo-clip" aria-hidden={state !== "open" || undefined}>
                <div ref={inner} className="bo-fo-inner">
                  <Paper fortune={fortune} number={number} />
                </div>
              </div>
              <span ref={tube} className="bo-fo-roll">
                <Roll />
              </span>
              {state !== "open" ? (
                <button type="button" className="bo-fo-ribbon" {...pull} onClick={unfold} disabled={state !== "hung"} aria-label="untie the ribbon and unfold your slip">
                  <Bow />
                </button>
              ) : (
                <span className="bo-fo-ribbon bo-fo-ribbon--off" aria-hidden="true">
                  <Bow />
                </span>
              )}
            </div>
          </div>
        )}

        <div className="bo-fo-counter">
          <i ref={me} className="bo-fo-me" aria-hidden="true">
            <Little who="me" size={78} mood={glad || state === "open" ? "happy" : "awake"} sit />
          </i>
          <i ref={them} className="bo-fo-them" aria-hidden="true">
            <Little who="them" size={78} mood={glad || state === "open" ? "happy" : "awake"} sit flip />
          </i>
          <div className="bo-fo-stand">
            <div ref={tin} className="bo-fo-tin" {...(state === "tin" ? drag : null)} aria-hidden="true">
              <TinBack />
              <span className="bo-fo-tin__hole">
                <span ref={peek} className="bo-fo-tin__peek">
                  <Roll />
                </span>
              </span>
              <TinFront />
            </div>
          </div>
          <div className="bo-fo-foot">
            <Say at={`${state}${message}`}>{message || (state === "tin" ? "shake it with your finger" : state === "falling" ? "" : state === "hung" ? "untie the ribbon" : gift.error || `a new one ${untilTomorrow()}`)}</Say>
            {state === "tin" ? (
              <Go onClick={shakeForMe} disabled={luck.isPending}>
                shake the tin
              </Go>
            ) : state === "open" && fortune ? (
              <Go disabled={gift.state === "giving" || gift.state === "given"} onClick={() => (feel("right"), gift.give({ text: String(fortune.text ?? "").slice(0, 200), colour: fortune.colour, thing: fortune.thing }))}>
                {gift.state === "giving" ? "folding it up…" : gift.state === "given" ? `sent to ${partner}` : `send this one to ${partner}`}
              </Go>
            ) : (
              <span />
            )}
            <Quiet onClick={() => setKeepOpen(true)}>{count ? `your ${count === 1 ? "first slip" : `${count} slips`}` : "your slips"}</Quiet>
          </div>
        </div>
      </div>
      <Keepsakes open={keepOpen} onClose={() => setKeepOpen(false)} history={history} />
    </LuckGame>
  );
}
