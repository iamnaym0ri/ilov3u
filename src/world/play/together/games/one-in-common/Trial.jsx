import { useCallback, useEffect, useRef, useState } from "react";
import { SYMBOLS, TRIAL_CARDS } from "../../../../../../shared/duo/one-in-common.js";
import { feel } from "../../../games/_solo/feel.js";
import { burst } from "../../../games/_solo/motion.js";
import { Go } from "../../../games/_solo/Solo.jsx";
import { play, unlockAudio } from "../../../games/luck/_kit/sound.js";
import { Mark } from "../../Players.jsx";
import Waiting from "../_live/Waiting.jsx";
import { readKept, writeKept } from "../_kept/useKept.js";
import { useMoment, useReached, useToLocal } from "../_live/live.js";
import { Clock, Countdown } from "./Bits.jsx";
import { useFibre } from "../_tables/paper.jsx";
import Card from "./Card.jsx";
import Icon from "./Icon.jsx";
import Results from "./Results.jsx";

// The time trial (async): the same 20 cards for each of you, played alone whenever you like. "start
// my run" asks the server for a start 3 s ahead (its clock), the cards turn over then, and every tap
// moves on at once on this phone while the taps follow to the server in order (batched while one is
// on its way). The server times the run: from its start to the last right tap, +2 s per slip.

const secs = (ms) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`;

/** Where the run is on this phone: the server's place, with the taps it doesn't have yet. */
function playedOn(run, taps) {
  const now = { step: run.step, misses: run.misses, finishedAt: null };
  for (const tap of Array.isArray(taps) ? taps : []) {
    if (!Number.isInteger(tap?.n) || tap.n < run.taps || tap.step !== now.step) continue;
    const [mine, middle] = [run.run?.[now.step], run.run?.[now.step + 1]];
    if (mine?.symbols.includes(tap.symbol) && middle?.symbols.includes(tap.symbol)) now.step += 1;
    else now.misses += 1;
  }
  return now;
}

export default function Trial({ duo }) {
  const paper = useFibre();
  const { view, me, them, names, here, showError, serverNow } = duo;
  const move = duo.move;
  const toLocal = useToLocal(duo);
  const themName = names[them] ?? "them";
  const run = view.me;
  const started = run.startsAt != null;
  const startsAt = toLocal(run.startsAt);
  const go = useReached(startsAt) && started;
  const finishedOnServer = run.doneAt != null;

  // This phone runs ahead of the server: its own step and slips, and the taps still to send.
  const [local, setLocal] = useState(() => playedOn(run, readKept("one-in-common", duo.match.id, "taps")));
  const localRef = useRef(local);
  localRef.current = local;
  // Kept on the phone until the server has them: closed mid-run, they still count (request 481 A).
  const runId = duo.match.id;
  const queue = useRef(null);
  if (queue.current === null) queue.current = (readKept("one-in-common", runId, "taps") ?? []).filter((tap) => Number.isInteger(tap?.n) && tap.n >= run.taps);
  const keepQueue = () => writeKept("one-in-common", runId, "taps", queue.current.length ? queue.current : null);
  const inflight = useRef(false);
  const failures = useRef(0);
  const offline = useRef(false);
  const flushRef = useRef(null);
  const nextN = useRef(queue.current.length ? queue.current.at(-1).n + 1 : run.taps);
  const viewRef = useRef(view);
  viewRef.current = view;
  useEffect(() => {
    // The server is ahead (a reload, a resent batch): follow it.
    setLocal((now) => (run.step > now.step ? { step: run.step, misses: Math.max(now.misses, run.misses), finishedAt: now.finishedAt } : now));
    if (run.taps > nextN.current) nextN.current = run.taps;
  }, [run.step, run.misses, run.taps]);

  const flush = useCallback(async () => {
    if (inflight.current || !queue.current.length) return;
    inflight.current = true;
    const batch = queue.current.slice(0, 40);
    const next = await move({ type: "taps", taps: batch }, { quiet: true, onFailure: ({ status }) => (offline.current = !status) });
    inflight.current = false;
    if (next) {
      offline.current = false;
      failures.current = 0;
      const confirmed = next.view?.me?.taps ?? 0;
      queue.current = queue.current.filter((tap) => tap.n >= confirmed);
      keepQueue();
      flush();
      return;
    }
    // Turned away: drop what the server already has; resend the rest in a moment, or after a few
    // tries start again from where the server is.
    failures.current += 1;
    setTimeout(() => {
      const server = viewRef.current?.me;
      if (!server) return;
      queue.current = queue.current.filter((tap) => tap.n >= server.taps);
      keepQueue();
      // No connection: nothing was lost, the taps wait here and go when there's one again.
      if (offline.current) {
        failures.current = 0;
        setTimeout(() => flushRef.current?.(), 2500);
        return;
      }
      if (failures.current >= 4) {
        queue.current = [];
        keepQueue();
        nextN.current = server.taps;
        failures.current = 0;
        setLocal({ step: server.step, misses: server.misses, finishedAt: null });
        showError("we lost a tap or two, carry on from here ♡");
        return;
      }
      flush();
    }, 400);
  }, [move, showError]);
  flushRef.current = flush;
  // Taps from before the app was closed go as soon as it's back.
  useEffect(() => {
    if (queue.current.length) flush();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Leaving mid-run: send what's waiting.
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [flush]);

  const [slip, showSlip] = useMoment();
  const [found, showFound] = useMoment();
  const finishedHere = local.step >= TRIAL_CARDS;
  const table = useRef(null);
  const lastSide = useRef("middle"); // the plate the finger was on

  const tap = (symbol) => {
    const current = localRef.current;
    if (!go || current.step >= TRIAL_CARDS || duo.done) return;
    const mine = run.run[current.step];
    const middle = run.run[current.step + 1];
    const right = mine.symbols.includes(symbol) && middle.symbols.includes(symbol);
    // When it was, on this phone, by the server's clock (the server keeps it within its own measure).
    const at = Math.max(0, Math.round((serverNow?.() ?? Date.now()) - run.startsAt));
    queue.current.push({ n: nextN.current, step: current.step, symbol, at });
    keepQueue();
    nextN.current += 1;
    if (right) {
      const step = current.step + 1;
      const next = { ...current, step, finishedAt: step >= TRIAL_CARDS ? Date.now() : null };
      localRef.current = next;
      setLocal(next);
      showFound({ symbol, step }, 700);
      showSlip(null);
      feel(step >= TRIAL_CARDS ? "win" : "step", step % 8);
      play("flip");
      // The next plate comes at once; the hearts stay where the finger was.
      const box = table.current?.getBoundingClientRect(), mark = table.current?.querySelector(`[data-slot="${lastSide.current}"] .oic-sym[aria-label="${SYMBOLS[symbol]?.name}"]`)?.getBoundingClientRect();
      if (box && mark) burst(table.current, mark.left + mark.width / 2 - box.left, mark.top + mark.height / 2 - box.top, { count: 5, kinds: [me === "a" ? "heart" : "star", "spark"], far: 48, size: 14 });
    } else {
      const next = { ...current, misses: current.misses + 1 };
      localRef.current = next;
      setLocal(next);
      showSlip({ symbol, at: Date.now() }, 900);
      feel("nope");
    }
    flush();
  };

  const [, tick] = useState(0);
  useEffect(() => {
    if (!local.finishedAt) return undefined;
    const timer = setTimeout(() => tick((n) => n + 1), Math.max(0, local.finishedAt + 1250 - Date.now()));
    return () => clearTimeout(timer);
  }, [local.finishedAt]);
  useEffect(() => {
    if (go && !finishedOnServer && local.step === 0) (feel("set"), play("flip"));
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  // The finish (the second run just ended): the stopped clock has its moment, then the frame pops
  // the result.
  useEffect(() => {
    if (!duo.done || duo.revealed !== false) return undefined;
    const timer = setTimeout(() => duo.reveal?.(null), local.finishedAt ? Math.max(450, local.finishedAt + 1250 - Date.now()) : 450);
    return () => clearTimeout(timer);
  }, [duo.done, duo.revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last card: the stopped clock stays big for a moment ("20/20 ✨"), even when the server has
  // already confirmed (it's quick) or this run ended the match.
  if (local.finishedAt && Date.now() - local.finishedAt < 1200) {
    return (
      <div className="oic-finish" style={paper} role="status">
        <span className="oic-finish__count">
          {TRIAL_CARDS}/{TRIAL_CARDS}
        </span>
        <Clock from={startsAt} misses={local.misses} stop={local.finishedAt} />
        <span className="oic-finish__line">done! ♡</span>
      </div>
    );
  }
  if (duo.done) return <Results duo={duo} />;

  const theirs = view.them;
  const theirLine = !theirs.started
    ? `${themName} hasn’t played yet`
    : !theirs.finished
      ? `${themName} is playing right now · card ${Math.min(TRIAL_CARDS, theirs.step + 1)}`
      : `${themName} has played ✓ the time stays secret till you finish ♡`;

  if (!started) {
    return (
      <div className="oic-intro" style={paper}>
        <span className="oic-intro__art" aria-hidden="true">
          <Icon />
        </span>
        <p className="oic-intro__title">your run</p>
        <ul className="oic-intro__how">
          <li>{TRIAL_CARDS} cards, as fast as you can</li>
          <li>tap the picture both cards share</li>
          <li>each slip adds 2 s</li>
        </ul>
        <Go
          disabled={duo.pending}
          onPointerDown={unlockAudio}
          onClick={async () => {
            feel("tap");
            await move({ type: "begin" }, { quiet: false });
          }}
        >
          start my run
        </Go>
        <p className="oic-intro__them" data-live={(theirs.started && !theirs.finished) || undefined}>
          {theirLine}
        </p>
      </div>
    );
  }

  if (finishedHere || finishedOnServer) {
    const time = finishedOnServer ? run.time : null;
    return (
      <Waiting
        duo={duo}
        title={time != null ? `your time: ${secs(time)} ✨` : "done! sending your time…"}
        line={
          time != null
            ? `${run.misses ? `${run.misses} slip${run.misses === 1 ? "" : "s"} (+${run.misses * 2} s) · ` : "no slips ✦ · "}${theirs.started ? (theirs.finished ? "" : `${themName} is playing now…`) : `${themName} hasn’t played yet`}`
            : null
        }
      />
    );
  }

  const step = Math.min(local.step, TRIAL_CARDS - 1);
  const mine = run.run[step];
  const middle = run.run[step + 1];
  const before = step > 0 ? run.run[step - 1] : null; // still lies there until the next one covers it
  return (
    <div className="oic" style={paper} data-me={me} data-mode="trial" onPointerDownCapture={(event) => (unlockAudio(), (lastSide.current = event.target.closest?.("[data-slot]")?.dataset.slot ?? "middle"))}>
      <div className="oic__score oic__score--trial">
        {go ? <Clock from={startsAt} misses={local.misses} slipKey={slip?.at ?? null} /> : <span className="oic__clock">0.0 s</span>}
        <span className="oic__progress" aria-label={`card ${local.step + 1} of ${TRIAL_CARDS}`}>
          <span className="oic__bar">
            <span style={{ transform: `scaleX(${local.step / TRIAL_CARDS})` }} />
            <span className="bo-oic-bead" data-owner={me} style={{ transform: `translateX(calc(${local.step / TRIAL_CARDS} * var(--bar)))` }}>
              <Mark owner={me} />
            </span>
            {theirs.started && !theirs.finished && here && (
              <span className="oic__ghost" data-owner={them} style={{ transform: `translateX(calc(${theirs.step / TRIAL_CARDS} * var(--bar)))` }} title={themName}>
                <Mark owner={them} />
              </span>
            )}
          </span>
          <b>
            {local.step + 1}/{TRIAL_CARDS}
          </b>
        </span>
      </div>
      <div className="oic__table" ref={table}>
        <div className="oic__slot" data-slot="middle">
          {go ? (
            <Card key={middle.id} card={middle} seed={view.seed} label="the next card" onTap={tap} wrong={slip?.symbol ?? null} state="in" />
          ) : (
            <div className="oic__deal">
              <Card card={null} className="bo-oic-dealt" label="the first card, face down" state="waiting" />
              <Countdown at={startsAt} />
            </div>
          )}
        </div>
        <p className="oic__banner" data-tone={slip ? "cold" : found ? "me" : "plain"} aria-hidden="true">
          {!go ? "get ready…" : slip ? "oops, +2 s" : found && local.step ? `${TRIAL_CARDS - local.step} to go` : local.step === 0 ? "tap the one in common ♡" : `${TRIAL_CARDS - local.step} to go`}
        </p>
        <div className="oic__slot" data-slot="mine">
          {go && before && <Card key={`b${before.id}`} card={before} seed={view.seed} owner={me} label="" state="covered" />}
          {go ? (
            <Card key={mine.id} card={mine} seed={view.seed} owner={me} label="your card" onTap={tap} wrong={slip?.symbol ?? null} state={local.step > 0 ? "down" : undefined} />
          ) : (
            <Card card={null} className="bo-oic-dealt" owner={me} label="your card, face down" state="waiting" />
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {!go ? "get ready" : slip ? "not that one, plus 2 seconds" : `card ${local.step + 1} of ${TRIAL_CARDS}`}
      </p>
    </div>
  );
}
