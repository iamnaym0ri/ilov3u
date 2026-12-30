import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCard, usePartnerCard } from "../../../lib/account.js";
import { Critter, stepTime } from "../../me/us/critters.jsx";
import "../../me/us/critters.css";
import { feel } from "../games/_solo/feel.js";
import { burst, hop, stillness, way } from "../games/_solo/motion.js";
import { Roll, useShow } from "../games/_solo/show.jsx";
import { useUs } from "../games/_solo/us.jsx";
import { Bead, useShelf } from "./games/_tables/parts.jsx";

// The two of them at the top of every game for two, on a wooden beam that runs from one side of the screen to the other: each
// one's little one beside their picture, their names on the beam, and a red thread between the names with a heart on it.
// Nobody has to read whose turn it is: the heart lies with them, and their little one gets up and leans forward. Theirs sleeps
// while they're away and wakes when they come. When a game ends (`moment`, from the frame) the two walk to each other.

/** Partner A's mark (a heart) and partner B's (a star): on their faces, and in games that want them. */
export function Mark({ owner }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="duo-mark">
      {owner === "a" ? (
        <path d="M12 20C6.9 16.5 4 13.6 4 10.2 4 7.9 5.8 6 8.1 6c1.6 0 3 .9 3.9 2.3C12.9 6.9 14.3 6 15.9 6 18.2 6 20 7.9 20 10.2c0 3.4-2.9 6.3-8 9.8z" />
      ) : (
        <path d="M12 3.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.8 1.2-5.5L4 9.5l5.6-.6z" />
      )}
    </svg>
  );
}

const Crown = () => (
  <svg viewBox="0 0 32 24" className="duo-seat__crown" aria-hidden="true">
    <path d="M4 20 2.2 7.4a1.3 1.3 0 0 1 2-1.2L10 9.8l4.8-7.4a1.4 1.4 0 0 1 2.4 0L22 9.8l5.8-3.6a1.3 1.3 0 0 1 2 1.2L28 20a2 2 0 0 1-2 1.7H6A2 2 0 0 1 4 20z" />
    <circle cx="16" cy="15.4" r="2.1" />
  </svg>
);

/** Both pictures from what the phone already holds (the tab bar and the chat read the same two): nothing is asked for. */
export function useFaces() {
  const own = useCard();
  const theirs = usePartnerCard().data;
  const text = (picture) => (typeof picture === "string" ? picture : null);
  return { mine: text(own?.picture), theirs: text(theirs?.picture) };
}

/** One of the two, as in the bar: their picture in their own colour, with their mark. `--face` is its size. */
export function Face({ owner, picture, away = false }) {
  return (
    <span className="duo-face" data-owner={owner} data-away={away || undefined} aria-hidden="true">
      <span className="duo-seat__pic">{picture ? <img src={picture} alt="" draggable="false" /> : <Mark owner={owner} />}</span>
      {picture && (
        <span className="duo-seat__mark">
          <Mark owner={owner} />
        </span>
      )}
    </span>
  );
}

// ---------- the thread between the names, and the heart on it ----------
const DIP = 30; // how deep the thread hangs, as the middle point of its curve
const hangs = (t) => 2 * t * (1 - t) * DIP * 0.5;
const PLACE = { me: 0.07, both: 0.5, them: 0.93 };

/** `at`: "me" | "them" | "both" (nobody's in particular). The heart rolls along the thread to its new place. */
function Thread({ at }) {
  const row = useRef(null);
  const bead = useRef(null);
  const was = useRef(at);
  useLayoutEffect(() => {
    const [from, to] = [PLACE[was.current], PLACE[at]];
    was.current = at;
    if (from === to || !bead.current?.animate || stillness()) return;
    const wide = row.current.clientWidth;
    // (A wind-up against the way it's going, then it runs, goes a little too far, and lies still.)
    const back = [0, 0.4, 0.75, 1, 1].map((n) => -0.03 * n);
    const frames = back.concat(way([170, 19]).slice(1).map((n) => -0.03 + 1.03 * n)).map((n) => {
      const t = from + (to - from) * n;
      return { translate: `${((t - to) * wide).toFixed(1)}px ${(hangs(t) - hangs(to)).toFixed(2)}px`, rotate: `${((t - to) * wide * 2.4).toFixed(1)}deg` };
    });
    bead.current.animate(frames, { duration: (frames.length * 1000) / 60 });
  }, [at]);
  return (
    <span ref={row} className="bo-thread" data-at={at}>
      <svg viewBox="0 0 100 24" preserveAspectRatio="none">
        {/* spun wool: its shade on the wood, its dark side, itself, and the light on each turn of it */}
        {["shade", "dark", "wool", "spun"].map((part) => <path key={part} className={`bo-thread__${part}`} d={`M0 3Q50 ${3 + DIP * 0.5} 100 3`} />)}
      </svg>
      <i ref={bead} style={{ left: `${PLACE[at] * 100}%`, top: `${3 + hangs(PLACE[at])}px` }}>
        <Bead />
      </i>
    </span>
  );
}

const WALK_MS = 560;
const KISS_MS = 1350;

/** `waking`: something has just been sent to them (a game begins): theirs wakes up for it. */
export function Players({ duo, card, waking = false }) {
  const { me, them, names, stats, match } = duo;
  const faces = useFaces();
  const us = useUs();
  const bar = useRef(null);
  const shelf = useShelf();
  const nodes = { me: useRef(null), them: useRef(null) };
  const show = useShow();
  const [act, setAct] = useState(null); // null | "in" | "kiss" | "out": the two of them, at the end
  const team = card.kind !== "versus";
  const active = match?.status === "active";
  const turn = (role) => active && (match.turn === role || match.turn === "both");
  const [mine, theirs] = [turn(me), turn(them)];
  const at = mine === theirs ? "both" : mine ? "me" : "them";
  const awake = Boolean(duo.here || waking);

  // ---------- the turn goes over: whoever played hops, whoever's next gets up ----------
  const before = useRef(null);
  useLayoutEffect(() => {
    const [was, now] = [before.current, match ? `${match.id}|${at}|${active}` : null];
    before.current = now;
    if (!was || !now || was === now || was.split("|")[0] !== match.id || !active) return;
    const [, from] = was.split("|");
    if (from === "me" && at === "them") hop(nodes.me.current, { high: 9 });
    if (at === "me") {
      if (duo.here) hop(nodes.them.current, { high: 9 });
      hop(nodes.me.current, { high: 13, delay: 240 });
      feel("step", 2);
    }
  }, [match?.id, at, active]); // eslint-disable-line react-hooks/exhaustive-deps
  // They come: up, and glad.
  const came = useRef(awake);
  useEffect(() => {
    if (awake && !came.current) hop(nodes.them.current, { high: 15, delay: 160 });
    came.current = awake;
  }, [awake]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the end: they walk to each other ----------
  const moment = duo.moment?.key === match?.id ? duo.moment : null;
  const played = useRef(null);
  const [asks, setAsks] = useState(0);
  const waits = Boolean(moment) && played.current !== moment.key && !stillness();
  const go = useCallback((side, way) => {
    // From where it sits to just beside the other one's nose, or back.
    const node = nodes[side].current?.parentElement;
    if (!node?.animate) return 1;
    const [box, all] = [node.getBoundingClientRect(), bar.current.getBoundingClientRect()];
    const far = side === "me" ? all.left + all.width / 2 - box.width * 0.47 - box.left - box.width / 2 : all.left + all.width / 2 + box.width * 0.47 - box.left - box.width / 2;
    if (way === "in") {
      node.dataset.far = String(far);
      node.animate([{ translate: "0 0" }, { translate: `${far}px 0` }], { duration: WALK_MS, fill: "forwards", id: "bo-walk" });
    } else {
      const kept = Number(node.dataset.far) || 0;
      node.getAnimations().filter((one) => one.id === "bo-walk").forEach((one) => one.cancel());
      node.animate([{ translate: `${kept}px 0` }, { translate: "0 0" }], { duration: WALK_MS });
    }
    return Math.abs(far);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const steps = useRef(0.5);
  useEffect(() => {
    if (!waits) return;
    played.current = moment.key;
    const good = moment.kind !== "almost";
    show(async (rest) => {
      const far = go("me", "in");
      go("them", "in");
      steps.current = far / (WALK_MS / 1000);
      setAct("in");
      await rest(WALK_MS);
      setAct("kiss");
      const box = bar.current.getBoundingClientRect();
      if (good) burst(bar.current, box.width / 2, box.height * 0.2, { count: 6, far: 40, size: 13, delay: 260 });
      await rest(210);
      const winner = moment.kind === "won" && !team ? ["me"] : moment.kind === "theirs" ? ["them"] : good ? ["me", "them"] : [];
      winner.forEach((side, i) => hop(nodes[side].current, { high: 17, delay: i * 110 }));
      await rest(KISS_MS - 210);
      go("me", "out");
      go("them", "out");
      setAct("out");
      await rest(WALK_MS);
      setAct(null);
      setAsks((n) => n + 1);
    });
  }, [waits]); // eslint-disable-line react-hooks/exhaustive-deps

  // The score is counted up when they're back in their places, where it can be seen.
  const held = useRef(stats);
  if (!waits && (act === null || act === "out")) held.current = stats;
  const count = held.current;
  if (!me) return <div className="duo-players" aria-hidden="true" />;
  const scored = !team && (count?.played ?? 0) > 0;
  const winner = !team && duo.done && duo.revealed && duo.result?.ended !== "resigned" ? duo.result?.winner : null;
  const together = duo.done && duo.revealed;
  const pose = (side) => {
    if (act === "in" || act === "out") return { walking: true, flip: (side === "them") !== (act === "out"), step: stepTime(us[side].critter, 60, steps.current) };
    const flip = side === "them";
    if (act === "kiss") return { mood: moment?.kind === "almost" ? "awake" : "happy", sit: moment?.kind === "almost", flip };
    if (side === "them" && !awake) return { mood: "asleep", flip };
    if (waking) return { mood: "happy", flip };
    return { sit: !(side === "me" ? mine : theirs) || !active, flip };
  };
  const seat = (role) => {
    const side = role === me ? "me" : "them";
    const picture = role === me ? faces.mine : faces.theirs;
    return (
      <div className="duo-seat" data-owner={role} data-turn={turn(role) || undefined} data-side={side} aria-hidden="true">
        <span className="duo-seat__face">
          <span className="duo-seat__pic">{picture ? <img src={picture} alt="" draggable="false" /> : <Mark owner={role} />}</span>
          {picture && (
            <span className="duo-seat__mark">
              <Mark owner={role} />
            </span>
          )}
          {winner === role && <Crown />}
        </span>
        <span className="bo-little">
          <span ref={nodes[side]} className="bo-little__hop">
            <span className="bo-little__lean">
              <Critter name={us[side].critter} size="var(--bo-little)" {...pose(side)} />
            </span>
          </span>
        </span>
      </div>
    );
  };
  return (
    <div ref={bar} className="duo-players" role="group" aria-label={playersLabel(duo, team)} data-act={act ?? (waits ? "in" : undefined)} data-key={asks} data-moment={moment?.kind}>
      <div className="bo-row">
        {seat(me)}
        <div className="duo-players__middle" aria-hidden="true">
          {team ? (
            <span className="duo-players__team">{count?.best != null ? `best ${count.best}` : card.kind === "team" ? "team us" : "just us"}</span>
          ) : scored ? (
            <span className="duo-players__score">
              <b className="duo-players__count" data-owner={me}>
                <Roll value={count?.[me] ?? 0} />
              </b>
              <i />
              <b className="duo-players__count" data-owner={them}>
                <Roll value={count?.[them] ?? 0} />
              </b>
              {count?.draws > 0 && <span className="duo-players__ties">{`${count.draws} ${count.draws === 1 ? "tie" : "ties"}`}</span>}
            </span>
          ) : (
            <span className="duo-players__team">{together ? "" : "first game"}</span>
          )}
        </div>
        {seat(them)}
      </div>
      <div className="bo-beam" style={shelf} aria-hidden="true">
        <span className="duo-seat__name" data-owner={me} data-turn={mine || undefined}>
          you
        </span>
        <Thread at={active ? at : "both"} />
        <span className="duo-seat__name" data-owner={them} data-turn={theirs || undefined}>
          {names[them]}
          {duo.here && <span className="duo-seat__here" />}
        </span>
      </div>
      <span className="duo-players__kiss" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" />
        </svg>
      </span>
    </div>
  );
}

function playersLabel({ me, them, names, stats, here, match, myTurn, theirTurn }, team) {
  const parts = [];
  if (team) parts.push(stats?.best != null ? `you and ${names[them]}, best together ${stats.best}` : `you and ${names[them]}, a team`);
  else if (stats?.played) parts.push(`score: you ${stats?.[me] ?? 0}, ${names[them]} ${stats?.[them] ?? 0}`);
  else parts.push(`you and ${names[them]}`);
  if (match?.status === "active") parts.push(myTurn ? "your turn" : theirTurn ? `${names[them]}’s turn` : "");
  if (here) parts.push(`${names[them]} is here now`);
  return parts.filter(Boolean).join(". ");
}
