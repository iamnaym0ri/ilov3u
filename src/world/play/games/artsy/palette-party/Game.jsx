import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { EndCard, Go, Hand, Little, Quiet, Say, Tool } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, nope, squash } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { Frame, Stars } from "../_kit/Frame.jsx";
import { useSavedState } from "../_kit/hooks.js";
import { MAX_DROPS, PAINTS, PASS, ROUNDS, closeness, mixDrops, newPalette, nextStep, starsFor, targetOf } from "./club.js";
import { GlassHeart, Pots } from "./Paint.jsx";
import "./club.css";

// Colour club: a paint table. Their half of a glass heart holds a colour; the droppers bring paint into yours (it mixes like real
// pigment), then the two are compared. The colours hang on a thread on the wall; the stars are for matching in few tries, and the
// three together can go straight into the sketchbook. The website keeps the slider version (src/world/play/PaletteParty.jsx).

const FRESH = () => ({ palette: newPalette(), round: 0, drops: {}, checks: 0, results: [], best: 0 });
const LINES = {
  close: ["nearly. one small change", "so close. the shares are almost right"],
  far: ["not yet. change one thing", "another colour still. look again"],
  matched: ["that’s it, the very same!", "no telling them apart", "there it is!"],
};
const pick = (list, n) => list[n % list.length];

export default function ColourClub({ onFinish }) {
  const navigate = useNavigate();
  const [saved, setSaved] = useSavedState("colour-club", FRESH);
  const state = saved?.palette?.length === ROUNDS ? saved : FRESH();
  const set = (patch) => setSaved((old) => ({ ...(old?.palette?.length === ROUNDS ? old : FRESH()), ...(typeof patch === "function" ? patch(old) : patch) }));
  const [mixer, setMixer] = useState(undefined); // (undefined: on its way; null: it never came, plain averages then)
  const [said, setSaid] = useState(null); // what comes of a compare: { score, kind, step }
  const [talk, setTalk] = useState(0);
  const [over, setOver] = useState(false);
  const order = useRef([]);
  const glass = useRef(null);
  const [stage, mine, theirs] = [useRef(null), useRef(null), useRef(null)];
  const show = useShow();

  // Pigment-style mixing (src/lib/paintMix.js, also in the sketchbook's paint box).
  useEffect(() => {
    let live = true;
    import("../../../../../lib/paintMix.js").then(
      (module) => live && setMixer(module.default ?? module),
      () => live && setMixer(null),
    );
    return () => {
      live = false;
    };
  }, []);

  const done = state.round >= ROUNDS;
  const at = Math.min(state.round, ROUNDS - 1);
  const round = state.palette[at];
  const ready = mixer !== undefined;
  const target = useMemo(() => targetOf(round, mixer ?? null), [round, mixer]);
  const total = Object.values(state.drops).reduce((sum, n) => sum + n, 0);
  // Matched this round (also right after the app was closed and opened again on a matched colour).
  const matched = done || state.results.length > state.round;
  // (After the last one the glass keeps the last colour, both halves of it.)
  const bowl = useMemo(() => (done ? target : mixDrops(state.drops, mixer ?? null)), [done, target, state.drops, mixer]);
  const stars = state.results.reduce((sum, each) => sum + each.stars, 0);

  useEffect(() => {
    if (done) setOver(true);
  }, [done]);

  function drop(paint) {
    if (matched || total >= MAX_DROPS || !ready) return null;
    const drops = { ...state.drops, [paint]: (state.drops[paint] ?? 0) + 1 };
    order.current.push(paint);
    set({ drops });
    setSaid(null);
    return { hex: mixDrops(drops, mixer), drops: total + 1 };
  }
  function tipOut() {
    if (matched || !total) return;
    // The last paint added comes out (the most recent drop is the one they will want back).
    let last = order.current.pop();
    if (!last || !state.drops[last]) last = Object.keys(state.drops).find((paint) => state.drops[paint] > 0);
    set({ drops: { ...state.drops, [last]: Math.max(0, state.drops[last] - 1) } });
    setSaid(null);
    feel("gone");
  }
  function empty() {
    if (matched || !total) return;
    order.current = [];
    set({ drops: {} });
    setSaid(null);
    feel("gone");
    glass.current?.jolt(0.8);
  }
  const middle = (node) => {
    const [a, b] = [node.getBoundingClientRect(), stage.current.getBoundingClientRect()];
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };
  function compare() {
    if (!total || matched) return;
    const score = closeness(bowl, target);
    const checks = state.checks + 1;
    setTalk((n) => n + 1);
    if (score >= PASS) {
      const result = { id: round.id, name: round.name, hex: target, stars: starsFor(checks) };
      set((old) => ({ checks, results: [...(old.results ?? []), result] }));
      setSaid({ score, kind: "matched" });
      // The pane is pulled out, both run into one, the heart is glad, then the two of them.
      show(async (rest) => {
        feel("right", 2);
        await rest(430);
        glass.current?.jolt(1.1);
        await rest(170);
        hop(glass.current?.node, { high: 13 });
        feel("win");
        const [x, y] = middle(glass.current.node);
        burst(stage.current, x, y - 40, { count: 11, kinds: ["heart", "star"], far: 128, size: 19 });
        await rest(120);
        hop(theirs.current, { high: 17 });
        await rest(90);
        hop(mine.current, { high: 20 });
      });
      return;
    }
    set({ checks });
    setSaid({ score, kind: score >= 80 ? "close" : "far", step: checks >= 2 ? nextStep(state.drops, round) : null });
    show(async (rest) => {
      squash(glass.current?.node, { hard: 0.16 });
      glass.current?.jolt(0.7);
      await rest(150);
      feel("nope");
      nope(theirs.current, { far: score >= 80 ? 3 : 5 });
    });
  }
  function next() {
    const last = state.round + 1 >= ROUNDS;
    order.current = [];
    set((old) => ({ round: old.round + 1, drops: {}, checks: 0, best: last ? Math.max(old.best ?? 0, (old.results ?? []).reduce((sum, each) => sum + each.stars, 0)) : old.best }));
    setSaid(null);
    if (last) onFinish?.({});
    else feel("slide");
  }
  function again() {
    order.current = [];
    setOver(false);
    feel("gone");
    setSaved((old) => ({ ...FRESH(), best: old?.best ?? 0 }));
    setSaid(null);
  }
  function toSketchbook() {
    const paints = state.results.map((each) => each.hex).join(",");
    navigate(`/world/play?sketchbook=1&paint=${encodeURIComponent(paints)}`, { replace: true });
  }

  const first = !state.results.length && !state.checks;
  const line = matched
    ? pick(LINES.matched, talk)
    : said
      ? said.step
        ? said.step.more
          ? `a drop more ${PAINTS[said.step.paint].name}, i’d say`
          : `one ${PAINTS[said.step.paint].name} less, i’d say`
        : pick(said.kind === "close" ? LINES.close : LINES.far, talk)
      : total >= MAX_DROPS
        ? "full to the brim. compare them"
        : total
          ? "the same yet?"
          : first
            ? "fill your half with their colour"
            : round.note;
  return (
    <Frame
      game="palette-party"
      ground="apricot"
      className="club"
      status={
        <>
          <Stars n={1} of={1} size={22} />
          <b>
            <Roll value={stars} />
          </b>
          <small>of {ROUNDS * 3}</small>
          {state.best > 0 && <small>· best {state.best}</small>}
        </>
      }
      rules={
        <ul>
          <li>tap a pot, and its dropper brings a drop into your half of the heart. it mixes like real paint.</li>
          <li>
            looks the same? <b>compare</b> them. fewer tries, more stars.
          </li>
          <li>three colours make a palette, and you can paint with it in the sketchbook.</li>
        </ul>
      }
    >
      <div ref={stage} className="solo-col club-col" data-matched={matched || undefined}>
        <span className="solo-light" aria-hidden="true" />
        <Line palette={state.palette} results={state.results} at={at} target={ready ? target : null} />
        <div className="club-scene">
          <div className="club-heart">
            <GlassHeart
              api={glass}
              left={ready ? target : null}
              right={ready ? bowl : null}
              rightDrops={done ? undefined : total}
              round={`${state.palette.map((each) => each.id)}${at}`}
              score={!matched && said ? said.score : null}
              joined={matched}
              label={`the sample, ${round.name}, beside your mix`}
            />
            <span ref={theirs} className="club-little club-little--them">
              <Little who="them" size={78} sit={!(matched && said)} mood={matched && said ? "happy" : "awake"} />
            </span>
            <span ref={mine} className="club-little club-little--me">
              <Little who="me" size={78} sit={!(matched && said)} mood={matched && said ? "happy" : "awake"} flip />
            </span>
          </div>
        </div>
        <div className="club-low">
          <Say at={`${at}${line}`}>{line}</Say>
          <div key={state.palette.map((each) => each.id).join() + at} className="club-shelf">
            <Pots
              glass={glass}
              onDrop={drop}
              paints={round.pots.map((paint) => ({ id: paint, name: PAINTS[paint].name, hex: PAINTS[paint].hex, count: done ? 0 : (state.drops[paint] ?? 0), spent: matched || total >= MAX_DROPS }))}
            />
            {first && !total && ready && <Hand x="38%" y="52%" />}
          </div>
          <div className="club-tools">
            {matched ? (
              <Go key="on" className="club-next" onClick={done ? () => setOver(true) : next}>
                {state.round + 1 >= ROUNDS ? "see your palette" : "the next colour"}
              </Go>
            ) : (
              <>
                <Tool icon="undo" label="tip out a drop" disabled={!total} onClick={tipOut} />
                <Tool label="empty the glass" disabled={!total} onClick={empty} icon={<TipIcon />} />
                <Go disabled={!total} onClick={compare}>
                  compare
                </Go>
              </>
            )}
          </div>
        </div>
      </div>
      <EndCard
        open={over && done}
        title="your palette"
        line={stars >= (state.best ?? 0) && stars > 0 ? `${stars} of 9 stars, your best` : `${stars} of 9 stars. your best is ${state.best}`}
        again="paint with these"
        onAgain={toSketchbook}
        more={
          <Quiet icon="again" onClick={again}>
            a new palette
          </Quiet>
        }
      >
        <Palette results={state.results} />
      </EndCard>
    </Frame>
  );
}

/** The thread on the wall: three cards, the one that's being mixed in the middle of things, the done ones with their paint on. */
function Line({ palette, results, at, target }) {
  return (
    <ol className="club-line" aria-label={`colour ${at + 1} of ${ROUNDS}`}>
      <svg viewBox="0 0 414 34" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-6 5C90 26 324 26 420 5" />
      </svg>
      {palette.map((each, i) => {
        const result = results[i];
        const open = i <= at;
        return (
          <li key={each.id} data-now={i === at || undefined} style={{ "--i": i }}>
            <i className="club-peg" aria-hidden="true" />
            <span className="club-card" data-open={open || undefined} data-long={each.name.length > 11 || undefined}>
              {result ? (
                <svg className="club-dab" viewBox="0 0 90 26" aria-hidden="true" key={result.hex}>
                  <path d="M5 13C4 5 14 3 26 5c14 2 26-3 40-2 12 1 20 4 19 11s-10 9-24 8c-12-1-24 2-36 1S6 21 5 13Z" fill={result.hex} />
                  <path d="M15 9c10-2 20 0 30-2" />
                </svg>
              ) : (
                <span className="club-dab club-dab--none" aria-hidden="true" style={i === at && target ? { "--dab": target } : undefined} />
              )}
              <b>{open ? each.name : "?"}</b>
              {result && <Stars n={result.stars} size={14} />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** What you leave with: a painter's palette with the three on it. */
const SPOTS = [
  [62, 62, -8],
  [128, 40, 10],
  [194, 60, 0],
];
const Palette = ({ results }) => (
  <span className="club-palette">
    <svg viewBox="0 0 260 128" role="img" aria-label={results.map((each) => `${each.name}, ${each.stars} stars`).join("; ")}>
      <path className="club-palette__edge" d="M14 74C10 34 62 8 130 8s120 26 116 64c-3 26-34 26-54 22-16-3-26 4-28 14-2 12-18 16-44 14C70 122 17 108 14 74Z" />
      <path className="club-palette__wood" d="M14 68C10 28 62 4 130 4s120 26 116 62c-3 26-34 26-54 22-16-3-26 4-28 14-2 12-18 16-44 14C70 116 17 102 14 68Z" />
      <path className="club-palette__grain" d="M32 58c30-20 70-30 110-30M40 86c20 10 40 14 62 15M190 26c16 6 30 14 36 26" />
      <ellipse className="club-palette__hole" cx="122" cy="95" rx="15" ry="9.500" />
      {results.map((each, i) => (
        <g key={each.id} transform={`translate(${SPOTS[i][0]} ${SPOTS[i][1]}) rotate(${SPOTS[i][2]})`}>
          <g className="club-palette__dab" style={{ "--i": i }}>
            <path d="M-26 2C-28-10-14-17-2-16S25-14 27-2 14 17 0 16-25 14-26 2Z" fill={each.hex} />
            <path className="club-palette__light" d="M-15-6C-10-10-4-11 3-10" />
          </g>
        </g>
      ))}
    </svg>
    <span className="club-palette__names">
      {results.map((each) => (
        <span key={each.id}>
          <b>{each.name}</b>
          <Stars n={each.stars} size={15} />
        </span>
      ))}
    </span>
  </span>
);

const TipIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4.500 8.500 9-4 5 9.500a5.500 5.500 0 0 1-9.700 4.500ZM6 11.500l10-2.500M4.800 14.500c-1.600 2.300-2 3.200-2 4a2 2 0 0 0 4 0c0-.8-.4-1.700-2-4Z" />
  </svg>
);
