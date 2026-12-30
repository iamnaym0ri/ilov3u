import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GRACE_MS, MAX_LETTERS, MIN_LETTERS, ROUND_MS, findPath, points, scoreOf, touching, wordOf } from "../../../../../../shared/duo/_words/garden.js";
import { haptic } from "../../../../../lib/native.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst, hop, nope, places, settle as settleDown, stillness, swell, word as rise } from "../../../games/_solo/motion.js";
import { Roll } from "../../../games/_solo/show.jsx";
import { Mark } from "../../DuoStage.jsx";
import { duoKey } from "../../useDuo.js";
import { Painted } from "../../../games/_solo/paint.jsx";
import { Growth } from "../_words/Bloom.jsx";
import { useFibre } from "../_tables/paper.jsx";
import { HeadArt, LeavesArt, ScorePotArt, SunArt, night, useBed } from "./garden-art.jsx";
import "./garden.css";
import { localStore } from "../../../../../lib/deviceUser.js";

const FREE = { width: null, height: null }; // (garden.css says how large)
// letter garden: the same garden of letters for you both, one 80-second
// round each, whenever you like. Before your round the plots stay covered; press start and they
// sprout. Swipe through touching plots to spell a word: the plots glow green while the word is a new
// one, and it blooms when you let go. Words go to the server as you find them (and when the phone
// hides), the server keeps the clock. When both have played: the gardens side by side.

const other = (role) => (role === "a" ? "b" : "a");
// Under the frame's prefix, so GameGuard can clear it if this board ever trips.
const queueKey = (id) => `ilov3u-duo:letter-garden:queue:${id}`;
const store = {
  read(key, fallback) {
    try {
      const raw = localStore.getItem(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      if (value == null) localStore.removeItem(key);
      else localStore.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or full storage: words still go straight to the server.
    }
  },
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = stillness;
const shownTile = (tile) => (tile === "qu" ? "Qu" : tile);
const byPoints = (a, b) => points(b) - points(a) || a.localeCompare(b);
const longestOf = (words) => words.reduce((best, word) => (!best || word.length > best.length || (word.length === best.length && word < best) ? word : best), null);

// The word list (~480 kB) loads only when a garden opens, and only once.
let lexiconPromise = null;
let lexiconLoaded = null;
function loadLexicon() {
  lexiconPromise ??= import("../../../../../../shared/duo/_words/lexicon.js")
    .then((module) => (lexiconLoaded = module.lexicon()))
    .catch((error) => {
      lexiconPromise = null;
      throw error;
    });
  return lexiconPromise;
}
function useLexicon() {
  const [lex, setLex] = useState(lexiconLoaded);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (lex) return undefined;
    let live = true;
    setFailed(false);
    loadLexicon()
      .then((loaded) => live && setLex(loaded))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [lex, attempt]);
  return { lex, failed, retry: () => setAttempt((n) => n + 1) };
}

export default function Game({ duo }) {
  const { view, me, match } = duo;
  const mine = view?.rounds?.[me];
  // Words this phone kept for a round that's now over: nothing more to send.
  useEffect(() => {
    if (match?.id && (duo.done || mine?.ended != null)) store.write(queueKey(match.id), null);
  }, [match?.id, duo.done, mine?.ended]);
  if (!view?.rounds || !me || !mine) return null;
  if (duo.done) return <Reveal duo={duo} />;
  // The word list loads only where it's needed: before and during your round.
  if (mine.began == null) return <Seedbed duo={duo} />;
  if (mine.ended == null && view.grid) return <Round key={match.id} duo={duo} />;
  return <Waiting duo={duo} />;
}

// ---------- the garden bed (every stage draws its plots with this) ----------

export function Bed({ size, grid, path = [], result = null, glow = null, growth = null, small = false, enter = false, bedRef, tipRef, handlers, label, interactive = false, onPlot = null, ghost = null }) {
  const art = useBed();
  const on = new Map(path.map((at, index) => [at, index]));
  const centre = (at) => [(at % size) + 0.5, Math.floor(at / size) + 0.5];
  // While you play, each plot is also a button, so VoiceOver and keyboards can spell by tapping
  // letters in turn (a finger swipes instead: those clicks are ignored). They stay buttons (just
  // disabled) when the clock stops, so the plots don't remount and sprout all over again.
  const Plot = interactive ? "button" : "span";
  return (
    <div className="garden-bed" style={art} data-drawn={art ? "" : undefined} data-size={size} data-small={small || undefined} data-covered={!grid || undefined} role={interactive ? "group" : grid ? "img" : undefined} aria-label={label}>
      <div className="garden-bed__plots" ref={bedRef} {...handlers}>
        {Array.from({ length: size * size }, (_, at) => {
          const index = on.get(at);
          return (
            <Plot
              key={at}
              {...(interactive
                ? { type: "button", disabled: !onPlot, "aria-label": `${shownTile(grid[at])}, row ${Math.floor(at / size) + 1}, column ${(at % size) + 1}${index != null ? ", chosen" : ""}`, onClick: (event) => event.detail === 0 && onPlot?.(at) }
                : {})}
              className="garden-plot"
              data-on={index != null || undefined}
              data-glow={(index != null && glow) || undefined}
              data-result={(index != null && result) || undefined}
              data-first={index === 0 || undefined}
              data-enter={(grid && enter) || undefined}
              style={enter ? { "--enter": `${(Math.abs((at % size) - (size - 1) / 2) + Math.abs(Math.floor(at / size) - (size - 1) / 2)) * 55}ms` } : undefined}
            >
              {grid ? <b>{shownTile(grid[at])}</b> : <Growth level={1} tone={at} className="garden-plot__seed" style={{ animationDelay: `${-((at * 7) % 10) * 0.34}s` }} />}
              {growth?.[at] > 0 && <Growth key={Math.min(3, growth[at])} level={growth[at]} tone={at} className="garden-plot__growth" style={result === "new" && index != null ? { animationDelay: `${index * 45}ms` } : undefined} />}
            </Plot>
          );
        })}
      </div>
      {ghost && (
        <div className="garden-bed__over" aria-hidden="true">
          <svg className="garden-bed__ghost" viewBox={`0 0 ${size} ${size}`} preserveAspectRatio="none">
            <polyline points={ghost.map((at) => centre(at).join(",")).join(" ")} pathLength="1" />
            <circle r="0.2">
              <animateMotion dur="3.2s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="0;0.15;0.55;1" calcMode="linear" path={`M${ghost.map((at) => centre(at).join(" ")).join("L")}`} />
            </circle>
          </svg>
        </div>
      )}
      {/* The vine's loose end, from the last letter to the finger. */}
      {tipRef && <i ref={tipRef} className="garden-bed__tip" data-glow={glow || undefined} aria-hidden="true" />}
      {path.length > 0 && (result || path.length > 1 || interactive) && (
        <div className="garden-bed__over" aria-hidden="true">
          <svg className="garden-bed__vine" viewBox={`0 0 ${size * 100} ${size * 100}`} data-result={result || undefined} data-glow={glow || undefined}>
            <g className="garden-bed__under">{path.slice(1).map((at, i) => <Reach key={at} from={centre(path[i])} to={centre(at)} />)}</g>
            <g className="garden-bed__stem">{path.slice(1).map((at, i) => <Reach key={at} from={centre(path[i])} to={centre(at)} />)}</g>
            <g className="garden-bed__shine">{path.slice(1).map((at, i) => <Reach key={at} from={centre(path[i])} to={centre(at)} />)}</g>
            {path.slice(1).map((at, i) => {
              // A leaf on every stretch, on this side and on that.
              const [[x, y], [u, v]] = [centre(path[i]), centre(at)];
              const turn = (Math.atan2(v - y, u - x) * 180) / Math.PI;
              return (
                <g key={at} transform={`translate(${(x + u) * 50} ${(y + v) * 50}) rotate(${turn}) scale(1 ${i % 2 ? -1 : 1})`}>
                  <path className="garden-bed__curl" d="M6 4C12 12 21 12 21 6S13 2 14 8" />
                  <path className="garden-bed__leaf" d="M-7 0C-7-14 3-22 17-22 17-8 7 1-7 0Z" />
                  <path className="garden-bed__vein" d="M-4-3C2-9 8-14 14-19M2-9V-15M6-12H12" />
                </g>
              );
            })}
            {/* The letters sit on the vine like beads, so a word stays readable while you draw it. */}
            {path.map((at) => {
              const [x, y] = centre(at).map((n) => n * 100);
              return (
                <g key={at} className="garden-bed__bead">
                  <circle cx={x} cy={y} r="31" />
                  <path className="garden-bed__glint" d={`M${x - 24} ${y - 5}A25 25 0 0 1 ${x - 5} ${y - 24}`} />
                  <text x={x} y={y + 14}>
                    {shownTile(grid[at])}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}

/** One stretch of the vine; it grows out of the letter before it. */
const Reach = ({ from: [x, y], to: [u, v] }) => <path pathLength="1" d={`M${x * 100} ${y * 100}L${u * 100} ${v * 100}`} />;

/** How many of these words grow through each plot (a sprout, a bud, a flower). */
function growthOf(grid, size, words, known) {
  const levels = Array(size * size).fill(0);
  for (const word of words) for (const at of known?.get(word) ?? findPath(grid, size, word) ?? []) levels[at] += 1;
  return levels;
}

/** Their round's time ran out (their phone went away before it said "done"). */
const ranOut = (round, serverNow) => round.began != null && !round.ended && round.began + ROUND_MS + GRACE_MS < serverNow();

/** When their round runs out without a "done" from their phone, tell the server, so the turn moves on. */
function useSettle(duo) {
  const duoRef = useRef(duo);
  duoRef.current = duo;
  const theirs = duo.view.rounds[other(duo.me)];
  const deadline = theirs.began != null && !theirs.ended ? theirs.began + ROUND_MS + GRACE_MS : null;
  useEffect(() => {
    if (deadline == null) return undefined;
    let tries = 0;
    let timer = 0;
    const attempt = async () => {
      const current = duoRef.current;
      if (!current.active) return;
      if (!(await current.move({ type: "settle" }, { quiet: true })) && (tries += 1) < 6) timer = setTimeout(attempt, 10_000);
    };
    timer = setTimeout(attempt, Math.max(0, deadline - duoRef.current.serverNow()) + 2500);
    return () => clearTimeout(timer);
  }, [deadline]);
}

function TheirLine({ duo }) {
  const { view, me, names } = duo;
  const them = other(me);
  const theirs = view.rounds[them];
  const name = names[them] ?? "they";
  const text = theirs.ended || ranOut(theirs, duo.serverNow) ? `${name} has played ♡` : theirs.began != null ? `${name} is in the garden right now ✿` : `${name} hasn’t played yet`;
  return (
    <div className="garden__their-wrap" aria-live="polite">
      <p className="garden__their" data-owner={them}>
        <span className="garden__their-dot" aria-hidden="true" />
        {text}
      </p>
    </div>
  );
}

// ---------- before your round ----------

function Seedbed({ duo }) {
  const { view, me } = duo;
  useSettle(duo);
  const [starting, setStarting] = useState(false);
  const { lex, failed, retry } = useLexicon();
  const begin = async () => {
    if (starting || !lex) return;
    setStarting(true);
    feel("right");
    // The server stamps the start; the frame learns the server's clock from the answer.
    const next = await duo.move({ type: "begin" });
    if (!next) setStarting(false);
  };
  return (
    <div className="garden garden--seedbed" data-owner={me}>
      <TheirLine duo={duo} />
      <Bed size={view.size} label="your garden, still covered" />
      <p className="garden__tips">
        <span>
          same letters for you both · <strong>80 seconds</strong>
        </span>
        <span>swipe across letters that touch ✿</span>
      </p>
      {failed ? (
        <button type="button" className="duo-button duo-button--big garden__go" onClick={retry}>
          the seeds didn’t load, try again?
        </button>
      ) : (
        <button type="button" className="duo-button duo-button--big garden__go" disabled={!lex || starting || duo.pending} onClick={begin}>
          {!lex ? "getting the seeds ready…" : starting ? "planting…" : "start my 80 seconds"}
        </button>
      )}
    </div>
  );
}

// ---------- your round ----------

function Round({ duo }) {
  const { lex, failed: listFailed, retry: retryList } = useLexicon();
  const queryClient = useQueryClient();
  const { view, me, match } = duo;
  const { size, grid } = view;
  const mine = view.rounds[me];
  const duoRef = useRef(duo);
  duoRef.current = duo;
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The clock: the server stamped `began`; this phone counts with the server's time (the frame
  // learns it from every answer).
  const deadline = mine.began + ROUND_MS;
  const leftMs = useCallback(() => deadline - duoRef.current.serverNow(), [deadline]);
  // Whole seconds only (one render a second); the bar drains smoothly on its own (CSS).
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil(leftMs() / 1000)));
  const elapsed = useRef(Math.min(ROUND_MS, Math.max(0, ROUND_MS - leftMs()))).current;
  const [over, setOver] = useState(() => leftMs() <= 0);
  const [stuck, setStuck] = useState(false);
  const [enter, setEnter] = useState(() => duo.serverNow() - mine.began < 1500);
  useEffect(() => {
    if (!enter) return undefined;
    const timer = setTimeout(() => setEnter(false), 1600);
    return () => clearTimeout(timer);
  }, [enter]);

  // Words found on this phone that the server hasn't confirmed yet (kept across a reload).
  const key = queueKey(match.id);
  const queue = useRef(null);
  if (queue.current === null) queue.current = (store.read(key, []) ?? []).filter((word) => typeof word === "string");
  const [local, setLocal] = useState(() => [...queue.current]);
  const paths = useRef(new Map());
  // What counts: the server's words, then this phone's not yet confirmed (minus any the server left out).
  const skipped = useMemo(() => new Set(mine.skipped ?? []), [mine.skipped]);
  const found = useMemo(() => {
    const seen = new Set(mine.words);
    const all = [...mine.words];
    for (const word of local) if (!seen.has(word) && !skipped.has(word)) (seen.add(word), all.push(word));
    return all;
  }, [mine.words, local, skipped]);
  const foundSet = useMemo(() => new Set(found), [found]);
  // A word this phone counted but the server's garden doesn't have (its word list differs): say so once.
  const noted = useRef(null);
  if (noted.current === null) noted.current = new Set(mine.skipped ?? []);
  const [leftOut, setLeftOut] = useState(null);
  useEffect(() => {
    const fresh = (mine.skipped ?? []).filter((word) => !noted.current.has(word));
    fresh.forEach((word) => noted.current.add(word));
    const ours = fresh.find((word) => local.includes(word));
    if (ours) setLeftOut({ word: ours, id: Date.now() });
  }, [mine.skipped]); // eslint-disable-line react-hooks/exhaustive-deps
  const growth = useMemo(() => growthOf(grid, size, found, paths.current), [grid, size, found]);

  // Whatever the headline was saying ("time's up ✿") goes back to the frame when the round closes,
  // unless the match just ended: then it stays until the reveal pops the scores.
  useEffect(
    () => () => {
      if (!duoRef.current.done) duoRef.current.say?.(null);
    },
    [],
  );
  const sending = useRef(null);
  const flushTimer = useRef(0);
  const flush = useCallback(async () => {
    if (sending.current) return sending.current;
    if (!queue.current.length) return true;
    const batch = queue.current.slice(0, 60);
    const drop = () => {
      queue.current = queue.current.filter((word) => !batch.includes(word));
      store.write(key, queue.current.length ? queue.current : null);
    };
    sending.current = (async () => {
      let why = null;
      const next = await duoRef.current.move({ type: "words", words: batch }, { quiet: true, onFailure: (failure) => (why = failure) });
      if (next) {
        drop();
        return true;
      }
      // Turned away with the board (a 4xx: the round is over), or the board here says it's over:
      // resending would only fail again. No answer, a timeout or a 5xx: keep them and try again.
      const roundOver = queryClient.getQueryData(duoKey(duoRef.current.game))?.match?.view?.rounds?.[duoRef.current.me]?.ended != null;
      if ((why?.status >= 400 && why.status < 500 && why.match) || roundOver) {
        drop();
        return true;
      }
      return false;
    })();
    const ok = await sending.current;
    sending.current = null;
    if (ok && queue.current.length) return flush();
    return ok;
  }, [key]);
  const scheduleFlush = useCallback(
    (ms = 450) => {
      clearTimeout(flushTimer.current);
      flushTimer.current = setTimeout(async () => {
        const ok = await flush();
        // A dropped connection: try again shortly, while the server still takes words.
        if (!ok && alive.current && leftMs() > -GRACE_MS + 1000) scheduleFlush(2000);
      }, ms);
    },
    [flush, leftMs],
  );
  useEffect(() => () => clearTimeout(flushTimer.current), []);
  // Words this phone kept from before a reload (or a dropped connection) go as soon as it's back.
  useEffect(() => {
    if (queue.current.length) scheduleFlush(300);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The phone hiding (app switch, lock): send what's found right away.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, [flush]);

  const trace = useRef(null);
  const [path, setPath] = useState([]);
  const [settled, setSettled] = useState(null);
  const [flash, setFlash] = useState(null);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Time's up: send the last words, then close the round (with a few patient retries).
  const finishing = useRef(false);
  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    trace.current = null;
    setPath([]);
    setOver(true);
    feel("win");
    // A beat to take it in ("time's up ✿ · 24 words") while the last words go (inside the grace).
    duoRef.current.say?.("time’s up ✿");
    const beat = sleep(reducedMotion() ? 400 : 1200);
    for (let attempt = 0; attempt < 3 && queue.current.length && alive.current; attempt += 1) {
      if (await flush()) break;
      await sleep(1200);
    }
    await beat;
    for (let attempt = 0; attempt < 4 && alive.current; attempt += 1) {
      const current = duoRef.current;
      if (!current.active || current.view?.rounds?.[current.me]?.ended != null) return;
      if (await current.move({ type: "done" }, { quiet: true })) return;
      await sleep(1500 * (attempt + 1));
    }
    if (alive.current) {
      finishing.current = false;
      setStuck(true);
    }
  }, [flush]);

  useEffect(() => {
    if (over) {
      finish();
      return undefined;
    }
    let warned = leftMs() <= 10_000;
    let told = 6;
    const timer = setInterval(() => {
      const ms = leftMs();
      const whole = Math.max(0, Math.ceil(ms / 1000));
      setSeconds(whole);
      // The last five are counted, softly.
      if (whole < told && whole > 0) (told = whole), feel("tap");
      if (ms <= 10_000 && !warned) {
        warned = true;
        haptic("light");
      }
      if (ms <= 0) {
        clearInterval(timer);
        finish();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [over, finish, leftMs]);

  // ---------- tracing ----------
  const bedRef = useRef(null);
  const [tip, stage, tipFrame] = [useRef(null), useRef(null), useRef(0)];
  const plot = (at) => bedRef.current?.children[at];
  // The loose end of the vine hangs on the finger, every frame.
  const pull = () => {
    tipFrame.current ||= requestAnimationFrame(() => {
      tipFrame.current = 0;
      const [t, node] = [trace.current, tip.current];
      if (!node) return;
      const at = t?.path.at(-1);
      if (at == null || t.x0 == null) return void (node.style.opacity = 0);
      const [x, y] = [t.x0 + (at % size) * t.pitch, t.y0 + Math.floor(at / size) * t.pitch];
      const [dx, dy] = [t.last[0] - x, t.last[1] - y];
      const long = Math.min(Math.hypot(dx, dy), t.pitch * 0.92);
      node.style.opacity = long > t.pitch * 0.3 ? 1 : 0;
      node.style.transform = `translate(${x - t.left}px, ${y - t.top}px) rotate(${Math.atan2(dy, dx)}rad) scaleX(${long / 100})`;
    });
  };
  useEffect(() => () => cancelAnimationFrame(tipFrame.current), []);
  const tileAt = (x, y, reach) => {
    const t = trace.current;
    if (!t) return -1;
    const col = Math.round((x - t.x0) / t.pitch);
    const row = Math.round((y - t.y0) / t.pitch);
    if (col < 0 || row < 0 || col >= size || row >= size) return -1;
    return Math.hypot(x - (t.x0 + col * t.pitch), y - (t.y0 + row * t.pitch)) <= t.pitch * reach ? row * size + col : -1;
  };
  const visit = (at) => {
    const t = trace.current;
    if (!t || at < 0) return false;
    const p = t.path;
    const last = p[p.length - 1];
    if (at === last) return false;
    if (p.length >= 2 && at === p[p.length - 2]) {
      p.pop();
      feel("slide");
      return true;
    }
    if (p.includes(at) || (p.length && !touching(size, last, at)) || wordOf(grid, [...p, at]).length > MAX_LETTERS) return false;
    // (Every letter a note higher.)
    p.push(at);
    feel("step", p.length - 1);
    return true;
  };
  const canTrace = !over && Boolean(lex);
  const onPointerDown = (event) => {
    if (!canTrace || trace.current) return;
    setTouched(true);
    const plots = bedRef.current?.children;
    if (!plots?.length) return;
    const a = plots[0].getBoundingClientRect();
    const b = plots[1].getBoundingClientRect();
    const box = stage.current.getBoundingClientRect();
    trace.current = { id: event.pointerId, left: box.left, top: box.top, x0: a.left + a.width / 2, y0: a.top + a.height / 2, pitch: b.left - a.left, path: [], last: [event.clientX, event.clientY] };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (visit(tileAt(event.clientX, event.clientY, 0.72))) setPath([...trace.current.path]);
    else trace.current = null;
  };
  const onPointerMove = (event) => {
    const t = trace.current;
    if (!t || t.id !== event.pointerId) return;
    const [px, py] = t.last;
    const steps = Math.max(1, Math.ceil(Math.hypot(event.clientX - px, event.clientY - py) / (t.pitch * 0.2)));
    let changed = false;
    for (let step = 1; step <= steps; step += 1) changed = visit(tileAt(px + ((event.clientX - px) * step) / steps, py + ((event.clientY - py) * step) / steps, 0.43)) || changed;
    t.last = [event.clientX, event.clientY];
    if (changed) setPath([...t.path]);
    pull();
  };
  const say = (next) => {
    const id = Date.now();
    setFlash({ ...next, id });
    later(() => setFlash((now) => (now?.id === id ? null : now)), next.kind === "new" ? 1300 : 1100);
  };
  useEffect(() => {
    if (leftOut) say({ kind: "skipped", word: leftOut.word });
  }, [leftOut]); // eslint-disable-line react-hooks/exhaustive-deps
  const settle = (tiles, kind) => {
    const id = Date.now();
    setSettled({ tiles, kind, id });
    later(() => setSettled((now) => (now?.id === id ? null : now)), kind === "new" ? 520 : 420);
  };
  const onPointerUp = (event) => {
    const t = trace.current;
    if (!t || t.id !== event.pointerId) return;
    trace.current = null;
    pull();
    setPath([]);
    const tiles = t.path;
    if (tiles.length < 2 || over) return;
    const word = wordOf(grid, tiles);
    if (word.length < MIN_LETTERS) {
      settle(tiles, "nope");
      feel("slide");
      say({ kind: "short", word });
      return;
    }
    if (foundSet.has(word)) {
      settle(tiles, "have");
      say({ kind: "have", word });
      feel("tap");
      tiles.forEach((at) => swell(plot(at), { much: 0.06 }));
      return;
    }
    if (!lex.has(word)) {
      settle(tiles, "nope");
      say({ kind: "nope", word });
      feel("nope");
      tiles.forEach((at) => nope(plot(at), { far: 4 }));
      return;
    }
    queue.current = [...queue.current, word];
    store.write(key, queue.current);
    paths.current.set(word, tiles);
    setLocal((now) => [...now, word]);
    settle(tiles, "new");
    say({ kind: "new", word, points: points(word) });
    // It grows: the letters hop one after the other, something comes up beside each, and a long word throws petals.
    feel("right", Math.min(6, tiles.length - 3));
    tiles.forEach((at, i) => hop(plot(at), { high: 8, delay: i * 42 }));
    const [end, box] = [plot(tiles.at(-1))?.getBoundingClientRect(), stage.current?.getBoundingClientRect()];
    if (end) {
      const [x, y] = [end.left - box.left + end.width / 2, end.top - box.top];
      rise(stage.current, Math.min(box.width - 26, x), Math.max(10, y - 4), `+${points(word)}`, { size: 30 });
      if (word.length > 4) burst(stage.current, x, y + end.height / 2, { count: Math.min(12, word.length + 2), kinds: ["petal", "petal", "heart"], far: 40 + word.length * 5, delay: tiles.length * 42 });
    }
    scheduleFlush();
  };
  const onPointerCancel = () => {
    trace.current = null;
    pull();
    setPath([]);
  };
  // VoiceOver and keyboards: choose letters one by one, then "plant it".
  const [tapPath, setTapPath] = useState([]);
  const onPlot = (at) => {
    if (!canTrace) return;
    setTapPath((now) => {
      if (now.at(-1) === at) return now.slice(0, -1);
      if (now.includes(at) || (now.length && !touching(size, now.at(-1), at)) || wordOf(grid, [...now, at]).length > MAX_LETTERS) {
        say({ kind: "far", word: "" });
        return now;
      }
      return [...now, at];
    });
  };
  const plantTapped = () => {
    trace.current = { id: "keys", path: tapPath };
    setTapPath([]);
    onPointerUp({ pointerId: "keys" });
  };

  const spelling = path.length ? path : tapPath;
  // Not started yet: a ghost finger shows the swipe now and then, until the first trace.
  const [touched, setTouched] = useState(false);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if (touched || found.length || over || reducedMotion()) {
      setIdle(false);
      return undefined;
    }
    const timer = setTimeout(() => setIdle(true), 2200);
    return () => clearTimeout(timer);
  }, [touched, found.length, over]);
  const ghost = idle && !path.length ? [size + 1, size + 2, 2 * size + 3] : null;
  const live = spelling.length ? wordOf(grid, spelling) : "";
  const liveState = live.length >= MIN_LETTERS && lex ? (foundSet.has(live) ? "have" : lex.has(live) ? "new" : null) : null;
  const shownPath = path.length ? path : tapPath.length ? tapPath : (settled?.tiles ?? []);
  const score = scoreOf(found);
  const newest = [...found].reverse();
  // The words already there make room for the new one.
  const chips = useRef(null);
  const stood = useRef(null);
  useLayoutEffect(() => {
    if (stood.current) settleDown(stood.current);
    stood.current = null;
    return () => void (stood.current = chips.current && places([...chips.current.children].slice(0, 16)));
  }, [found.length]);

  return (
    <div className="garden garden--round" data-owner={me} data-over={over || undefined}>
      <div className="garden__clock" data-low={seconds <= 10 || undefined} role="timer" aria-label={`${seconds} seconds left`}>
        <span className="garden__bar" aria-hidden="true">
          <i key={deadline} style={{ animationDelay: `-${elapsed}ms`, animationPlayState: over ? "paused" : "running" }} />
          {/* The sun goes along it. */}
          <em key={`sun${deadline}`} style={{ animationDelay: `-${elapsed}ms`, animationPlayState: over ? "paused" : "running" }}>
            <span>
              <Painted now id={`garden:sun:${seconds <= 10}`} box={[0, 0, 40, 40]} width={40} style={FREE}><SunArt low={seconds <= 10} /></Painted>
            </span>
          </em>
        </span>
        <span className="garden__seconds" key={seconds <= 10 ? seconds : "calm"}>
          {over ? "0" : seconds}
        </span>
      </div>

      <div className="garden__word" aria-live="polite" data-kind={spelling.length ? liveState || "tracing" : flash?.kind}>
        {spelling.length ? (
          <>
            <span className="garden__letters">
              {spelling.map((at) => (
                <i key={at}>{grid[at]}</i>
              ))}
            </span>
            {liveState === "new" && <span className="garden__points">+{points(live)}</span>}
          </>
        ) : flash ? (
          <span key={flash.id} className="garden__said" data-kind={flash.kind}>
            {flash.kind === "new" ? (
              <>
                <span className="garden__letters">{flash.word}</span>
                <span className="garden__points">+{flash.points}</span>
              </>
            ) : flash.kind === "have" ? (
              `you have “${flash.word}” ✿`
            ) : flash.kind === "short" ? (
              "3 letters or more ♡"
            ) : flash.kind === "far" ? (
              "pick a letter touching the last one"
            ) : flash.kind === "skipped" ? (
              `“${flash.word}” isn’t one we can count ♡`
            ) : (
              `“${flash.word}” isn’t a word here`
            )}
          </span>
        ) : (
          <span className="garden__hint">{over ? "" : found.length ? "keep going ✿" : "swipe through touching letters"}</span>
        )}
      </div>

      <div className="garden__stage" ref={stage}>
        <Bed
          size={size}
          grid={grid}
          path={shownPath}
          result={spelling.length ? null : settled?.kind}
          glow={spelling.length ? liveState : null}
          interactive
          onPlot={canTrace ? onPlot : null}
          ghost={ghost}
          growth={growth}
          enter={enter}
          bedRef={bedRef}
          tipRef={tip}
          label={`your garden: ${grid.map(shownTile).join(" ")}`}
          handlers={{ onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onLostPointerCapture: onPointerCancel }}
        />
        {(over || !lex) && (
          <div className="garden__veil" data-over={over || undefined} role="status">
            <div className="garden__sign">
            {over ? (
              <>
                <strong>time’s up ✿</strong>
                <span>
                  {found.length} {found.length === 1 ? "word" : "words"} · {score} {score === 1 ? "point" : "points"}
                </span>
                {stuck ? (
                  <>
                    <span>couldn’t reach the garden</span>
                    <button type="button" className="duo-button" onClick={() => (setStuck(false), finish())}>
                      try again
                    </button>
                  </>
                ) : (
                  <span className="garden__veil-small">tucking your words in…</span>
                )}
              </>
            ) : listFailed ? (
              <>
                <span>the words didn’t load</span>
                <button type="button" className="duo-button" onClick={retryList}>
                  try again
                </button>
              </>
            ) : (
              <span>one moment…</span>
            )}
            </div>
          </div>
        )}
      </div>

      <div className="garden__found">
        {tapPath.length > 0 && (
          <div className="garden__keys">
            <button type="button" className="duo-button" onClick={plantTapped} disabled={tapPath.length < 2}>
              plant “{live}”
            </button>
            <button type="button" className="duo-button duo-button--soft" onClick={() => setTapPath([])}>
              clear
            </button>
          </div>
        )}
        <p className="garden__tally">
          <strong>
            <Roll value={found.length} />
          </strong>{" "}
          {found.length === 1 ? "word" : "words"} ·{" "}
          <strong>
            <Roll value={score} />
          </strong>{" "}
          {score === 1 ? "point" : "points"}
        </p>
        <ul ref={chips} className="garden__chips" aria-label="words you found">
          {newest.map((word) => (
            <li key={word} className="garden-chip" data-owner={me}>
              {word}
              <small>{points(word)}</small>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ---------- after your round, waiting for theirs ----------

function Waiting({ duo }) {
  const { view, me } = duo;
  const { size, grid } = view;
  const mine = view.rounds[me];
  const [picked, setPicked] = useState(null);
  const words = useMemo(() => [...mine.words].sort(byPoints), [mine.words]);
  const growth = useMemo(() => (grid ? growthOf(grid, size, mine.words) : null), [grid, size, mine.words]);
  const path = picked && grid ? (findPath(grid, size, picked) ?? []) : [];

  // Their round ran out with their phone away: tell the server, so the garden can be revealed.
  useSettle(duo);

  return (
    <div className="garden garden--after" data-owner={me}>
      <p className="garden__tally garden__tally--big">
        your garden: <strong>{mine.words.length}</strong> {mine.words.length === 1 ? "word" : "words"} · <strong>{mine.score}</strong> {mine.score === 1 ? "point" : "points"}
      </p>
      {grid && <Bed size={size} grid={grid} path={path} result={path.length ? "pick" : null} growth={growth} small label="your garden" />}
      <WordList words={words} owner={me} picked={picked} onPick={setPicked} empty="no words this time, that’s okay ♡" />
      {view.rounds[other(me)].began == null && <p className="garden__their-note">we sent them a little note ♡ your words stay secret till then</p>}
    </div>
  );
}

function WordList({ words, owner, picked, onPick, unique = null, empty, label }) {
  if (!words.length) return <p className="garden__empty">{empty}</p>;
  return (
    <ul className="garden__chips garden__chips--list" aria-label={label}>
      {words.map((word) => (
        <li key={word}>
          <button
            type="button"
            className="garden-chip"
            data-owner={owner}
            data-unique={unique ? unique.has(word) || undefined : undefined}
            aria-pressed={picked === word}
            onClick={() => onPick(picked === word ? null : word)}
          >
            {word}
            <small>{points(word)}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

// ---------- the reveal ----------

function useCountUp(target, delay = 0) {
  const [value, setValue] = useState(() => (reducedMotion() ? target : 0));
  useEffect(() => {
    if (reducedMotion()) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    const start = performance.now() + delay;
    const run = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [target, delay]);
  return value;
}

function Reveal({ duo }) {
  const paper = useFibre();
  const { view, me, names, result } = duo;
  const them = other(me);
  const { size, grid } = view;
  const rounds = view.rounds;
  const [picked, setPicked] = useState(null);
  const scoresRef = useRef(null);
  // The result (and the frame's little celebration) waits until both gardens are laid side by side.
  useEffect(() => {
    if (duo.revealed !== false) {
      duo.say?.(null);
      return undefined;
    }
    const timer = setTimeout(
      () => {
        const winner = scoresRef.current?.querySelector("[data-won]") ?? scoresRef.current;
        const box = winner?.getBoundingClientRect();
        duo.say?.(null);
        duo.reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
      },
      reducedMotion() ? 0 : 1250,
    );
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const lists = useMemo(() => {
    const sets = { [me]: new Set(rounds[me].words), [them]: new Set(rounds[them].words) };
    const only = (role) => new Set(rounds[role].words.filter((word) => !sets[other(role)].has(word)));
    return {
      [me]: { words: [...rounds[me].words].sort(byPoints), unique: only(me), longest: longestOf(rounds[me].words) },
      [them]: { words: [...rounds[them].words].sort(byPoints), unique: only(them), longest: longestOf(rounds[them].words) },
      shared: rounds[me].words.filter((word) => sets[them].has(word)).length,
    };
  }, [rounds, me, them]);
  const winner = result?.winner;
  const path = picked ? (findPath(grid, size, picked) ?? []) : [];
  const pickedBy = picked ? [me, them].filter((role) => lists[role].words.includes(picked)) : [];
  const nameOf = (role) => (role === me ? "you" : (names[role] ?? "they"));
  // A match handed over (given up, or ended before the other played) crowns nobody.
  const crowned = result?.ended ? null : winner;

  return (
    <div className="garden garden--reveal" style={paper} data-owner={me}>
      <div className="reveal-scores" data-winner={winner} ref={scoresRef}>
        <RevealScore role={me} name="you" of={Math.max(rounds[me].score, rounds[them].score, 1)} score={rounds[me].score} words={rounds[me].words.length} won={crowned === me} delay={250} />
        <span className="reveal-scores__vs" aria-hidden="true">
          {winner === "draw" ? "♡" : "vs"}
        </span>
        <RevealScore role={them} name={nameOf(them)} of={Math.max(rounds[me].score, rounds[them].score, 1)} score={rounds[them].score} words={rounds[them].words.length} won={crowned === them} delay={250} />
      </div>

      <div className="reveal-garden">
        <Bed size={size} grid={grid} path={path} result={path.length ? "pick" : null} small label="the garden" />
        <p className="reveal-garden__note" aria-live="polite">
          {picked ? (
            <>
              <strong>{picked}</strong> · {points(picked)} {points(picked) === 1 ? "point" : "points"}
              <br />
              {pickedBy.length === 2 ? "you both found it ♡" : pickedBy.length ? `found by ${nameOf(pickedBy[0])}` : "nobody found this one"}
            </>
          ) : (
            <>
              tap any word
              <br />
              to see it grow
            </>
          )}
        </p>
      </div>

      <div className="reveal-columns">
        {[me, them].map((role, index) => (
          <section key={role} className="reveal-column" data-owner={role} style={{ "--delay": `${450 + index * 120}ms` }}>
            <h4>
              <Mark owner={role} />
              {role === me ? "your words" : `${nameOf(role)}’s words`}
            </h4>
            {lists[role].longest && (
              <p className="reveal-column__longest">
                longest <strong>{lists[role].longest}</strong> ✨
              </p>
            )}
            <WordList words={lists[role].words} owner={role} unique={lists[role].unique} picked={picked} onPick={setPicked} empty={rounds[role].began == null ? "didn’t get to play ♡" : "no words this time ♡"} label={role === me ? "your words" : `${nameOf(role)}’s words`} />
          </section>
        ))}
      </div>
      {(lists.shared > 0 || lists[me].unique.size + lists[them].unique.size > 0) && (
        <p className="reveal-shared">
          {lists[me].unique.size + lists[them].unique.size > 0 && <span>✿ only one of you found it</span>}
          {lists.shared > 0 && (
            <span>
              ♡ {lists.shared} you both found (points for both)
            </span>
          )}
        </p>
      )}

      <section className="reveal-missed">
        <h4>
          the garden had <strong>{view.total}</strong> words ✿
        </h4>
        {view.missed?.length > 0 && (
          <>
            <p>a few hiding ones you both walked past:</p>
            <WordList words={view.missed} owner={null} picked={picked} onPick={setPicked} label="words nobody found" />
          </>
        )}
      </section>
    </div>
  );
}

/** Each one's points as a flower: it grows as high as the points go, in the pot with their name. */
function RevealScore({ role, name, score, of, words, won, delay }) {
  const shown = useCountUp(score, delay);
  return (
    <div className="reveal-score" data-owner={role} data-won={won || undefined} style={{ "--high": 0.34 + 0.66 * (score / of), "--wait": `${delay}ms` }}>
      <strong className="reveal-score__points">{shown}</strong>
      <div className="reveal-score__plant" aria-hidden="true">
        <span className="reveal-score__stem">
          <svg viewBox="0 0 60 100" preserveAspectRatio="none">
            <path d="M30 100V0" />
          </svg>
        </span>
        <span className="reveal-score__leaves">
          <Painted now id="garden:leaves" box={[0, 0, 80, 40]} width={66} style={FREE}><LeavesArt /></Painted>
        </span>
        <span className="reveal-score__head">
          <Painted now id={`garden:head:${role}`} box={[0, 0, 80, 80]} width={64} style={FREE}><HeadArt owner={role} /></Painted>
        </span>
      </div>
      <Painted now id={`garden:pot:${role}:${night()}`} box={[0, 0, 150, 62]} width={150} className="reveal-score__pot" style={FREE}><ScorePotArt owner={role} dark={night()} /></Painted>
      <span className="reveal-score__name">
        <Mark owner={role} />
        {name}
        <small>
          {words} {words === 1 ? "word" : "words"}
        </small>
      </span>
    </div>
  );
}
