import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DROPS_MAX, PAINTS, TRIES, mixDrops } from "../../../../../../shared/duo/colour-club.js";
import { eyeSays } from "../../../games/artsy/palette-party/club.js";
import { GlassHeart, Pots } from "../../../games/artsy/palette-party/Paint.jsx";
import { Go, Hand, Tool } from "../../../games/_solo/Solo.jsx";
import { feel } from "../../../games/_solo/feel.js";
import { burst, hop, nope, squash, stillness } from "../../../games/_solo/motion.js";
import { useShow } from "../../../games/_solo/show.jsx";
import { textOf, useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import ColourGift from "../_made/ColourGift.jsx";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import { useDraft } from "../_made/draft.js";
import { useEdge } from "../_made/edge.js";
import { sealMade } from "../_made/send.js";
import "./colour.css";

// Colour club (phase 7b): one mixes half a glass heart from six paints and names the colour (the name is a sealed `play` item, part
// "colour"); it goes in a jar. The other opens it, sees that half and mixes their own to match, in up to three tries. The server
// keeps the drops to score each try and shows them at the end: then the pane is pulled out and both halves run together.

const NAME_MAX = 40;
const EMPTY = PAINTS.map(() => 0);
const TAG = [66, 40];
const OPEN_MS = 1200;

/** The drops in the mix: what putting in, taking back and starting over do. */
function useMix(drops, setDrops, glass) {
  const order = useRef([]);
  const total = drops.reduce((sum, n) => sum + n, 0);
  return {
    total,
    add(id) {
      const i = PAINTS.findIndex((paint) => paint.id === id);
      if (drops[i] >= DROPS_MAX) return null;
      const next = drops.map((n, k) => (k === i ? n + 1 : n));
      order.current.push(i);
      setDrops(next);
      return { hex: mixDrops(next), drops: total + 1 };
    },
    back() {
      let i = order.current.pop();
      if (i === undefined || !drops[i]) i = drops.findIndex(Boolean);
      if (i < 0) return;
      setDrops(drops.map((n, k) => (k === i ? n - 1 : n)));
      feel("gone");
    },
    empty() {
      order.current = [];
      setDrops(EMPTY);
      feel("gone");
      glass.current?.jolt(0.8);
    },
  };
}
const potsOf = (drops, off) => PAINTS.map((paint, i) => ({ id: paint.id, name: paint.id, hex: paint.hex, count: drops[i], spent: off || drops[i] >= DROPS_MAX }));
const Undo = ({ mix, off }) => (
  <>
    <Tool icon="undo" label="a drop back" disabled={off || !mix.total} onClick={mix.back} />
    <Tool icon={<TipIcon />} label="start over" disabled={off || !mix.total} onClick={mix.empty} />
  </>
);

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const name = view?.item ? textOf(body(view.item)) : null;
  const tries = view?.tries ?? [];
  const [opened, setOpened] = useKept("colour-club", duo.match?.id ?? "first", "opened", false);
  if (duo.making) return <Mix duo={duo} />;
  if (!view) return null;
  const them = duo.names?.[duo.them] ?? "them";
  if (view.making && !done) {
    const best = tries.length ? Math.max(...tries.map((t) => t.score)) : null;
    return (
      <OnItsWay duo={duo} what="the colour" draw={(open) => <ColourGift colour={view.target} name={name} open={open} />} tag={TAG} openMs={OPEN_MS}>
        {tries.length > 0 && (
          <p className="cc-news">
            {them} tried {tries.length === 1 ? "once" : "twice"}, {best}% so far
          </p>
        )}
      </OnItsWay>
    );
  }
  if (!done && !opened && !tries.length)
    return <Unwrap duo={duo} what="a jar of colour" draw={(open) => <ColourGift colour={view.target} open={open} />} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 240)} />;
  return <Compare duo={duo} name={name} />;
}

/** Making: my half of the heart, the six pots, and its name on a label. */
function Mix({ duo }) {
  const [drops, setDrops] = useKept("colour-club", `maker:${duo.match?.id ?? "first"}`, "recipe", EMPTY, (kept) => kept.length === EMPTY.length);
  const [title, setTitle, sent] = useDraft("colour-club", "");
  const glass = useRef(null), low = useRef(null);
  const mix = useMix(drops, setDrops, glass);
  const clean = title.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  const them = duo.names?.[duo.them];
  useEdge(low);
  return (
    <Making
      duo={duo}
      className="cc"
      title={`mix a colour for ${them ?? "them"}`}
      canSend={mix.total > 0 && clean.length > 0}
      why={mix.total ? "give it a name, and it can go" : `tap the pots; ${them ?? "they"} will match it by eye`}
      sendLabel={`put it in a jar for ${them ?? "them"}`}
      tools={<Undo mix={mix} />}
      onSend={async () => {
        const item = await sealMade("colour-club", "colour", { text: clean });
        const match = await duo.start({ item, drops });
        if (match) sent();
        return match;
      }}
    >
      <div className="cc-scene">
        <div className="cc-heart">
          <GlassHeart api={glass} left={mix.total ? mixDrops(drops) : null} leftDrops={mix.total} right={null} cork="r" leftName="yours" rightName={them && them.length < 9 ? `${them}’s` : "theirs"} label="your half of the heart" />
        </div>
      </div>
      <div ref={low} className="cc-low cc-low--write">
        <label className="cc-label cc-label--write" data-on={clean ? true : undefined}>
          <input value={title} maxLength={NAME_MAX} placeholder="give it a name" aria-label="the colour’s name" enterKeyHint="done" onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
        </label>
        <div className="cc-shelf">
          <Pots className="cc-pots" glass={glass} side="l" paints={potsOf(drops)} onDrop={mix.add} label="the paints: tap one for a drop" />
          {!mix.total && !clean && <Hand x="42%" y="58%" />}
        </div>
      </div>
    </Making>
  );
}

/** Their half beside mine, three tries; and how it came out, on the same table. */
function Compare({ duo, name }) {
  const { view, done } = duo;
  const tries = view.tries ?? [];
  const last = tries.at(-1);
  const best = tries.reduce((a, b) => (b.score > a.score ? b : a), tries[0]);
  const [drops, setDrops] = useKept("colour-club", `match:${duo.match.id}`, "drops", EMPTY, (kept) => kept.length === EMPTY.length);
  const glass = useRef(null), low = useRef(null), stage = useRef(null);
  const mix = useMix(drops, setDrops, glass);
  // (Over before this phone opened it: both halves are together already.)
  const [over, setOver] = useState(Boolean(done && duo.revealed));
  const [scored, setScored] = useState(!done);
  const seen = useRef(done && !duo.revealed ? tries.length - 1 : tries.length);
  const show = useShow();
  const them = duo.names?.[duo.them] ?? "them";
  const same = Boolean(last) && (done || JSON.stringify(last.drops) === JSON.stringify(drops));
  const says = same && !done ? eyeSays(last.colour, view.target) : null;
  useSays(duo, over ? null : done ? "both together now" : same ? (says ? `yours is ${says}` : "so close!") : "make your half the same");
  useEdge(low, over);

  useEffect(() => {
    const fresh = tries.length > seen.current;
    seen.current = tries.length;
    if (!fresh && !(done && !over)) return;
    show(async (rest) => {
      const mine = view.making ? null : fresh;
      if (fresh) {
        setScored(true);
        if (!stillness()) glass.current?.jolt(0.7);
        squash(glass.current?.node, { hard: 0.16 });
        await rest(180);
        feel(last.score >= 80 ? "right" : "step", 2);
        if (!done) return void (last.score < 60 && nope(glass.current?.node, { far: 3 }));
        await rest(mine ? 880 : 700);
      }
      // The pane is pulled out, and both run into one.
      setScored(false);
      setOver(true);
      feel("right", 2);
      await rest(430);
      glass.current?.jolt(1.1);
      await rest(170);
      hop(glass.current?.node, { high: 13 });
      const node = glass.current?.node;
      if (node && stage.current) {
        const [a, b] = [node.getBoundingClientRect(), stage.current.getBoundingClientRect()];
        burst(stage.current, a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.4, { count: 5 + Math.round((best?.score ?? 0) / 12), kinds: ["heart", "star"], far: 130, size: 19 });
      }
      duo.reveal?.();
    });
  }, [tries.length, done]); // eslint-disable-line react-hooks/exhaustive-deps

  const right = over ? (best?.colour ?? null) : done ? last.colour : mix.total ? mixDrops(drops) : null;
  return (
    <div className="gift gift--make cc" data-open data-over={over || undefined} ref={stage}>
      <Tries tries={tries} />
      <div className="gift__table">
        <div className="cc-scene">
          <div className="cc-heart">
            <GlassHeart
              api={glass}
              left={view.target}
              right={right}
              rightDrops={done ? undefined : mix.total}
              rightName={view.making ? them : "yours"}
              score={same && scored ? last.score : null}
              joined={over}
              label={over ? `two halves, ${best?.score ?? 0}% the same` : `${view.making ? "your" : `${them}’s`} half beside ${view.making ? `${them}’s` : "yours"}`}
            />
          </div>
        </div>
        <div ref={low} className="cc-low">
          {over ? (
            <div className="cc-end">
              {name && <p className="cc-label">{name}</p>}
              <dl className="cc-recipes">
                <Recipe who={view.making ? "you" : them} drops={view.revealed?.drops} />
                <Recipe who={view.making ? them : "you"} drops={best?.drops} />
              </dl>
            </div>
          ) : (
            <div className="cc-shelf">
              <Pots className="cc-pots" glass={glass} paints={potsOf(done ? last.drops : drops, done || duo.pending)} onDrop={(id) => (done || duo.pending ? null : mix.add(id))} label="the paints: tap one for a drop" />
              {!tries.length && !mix.total && <Hand x="42%" y="58%" />}
            </div>
          )}
        </div>
      </div>
      <div className="gift__foot cc-tools" key={over ? "over" : "play"}>
        {over ? (
          !view.making && <Loved id={duo.match?.id} words="what a colour ♡" />
        ) : (
          <>
            <Undo mix={mix} off={done || duo.pending} />
            <Go
              disabled={!mix.total || same || done || duo.pending}
              onClick={() => {
                feel("tap");
                duo.move({ type: "mix", drops });
              }}
            >
              {duo.pending ? "comparing…" : tries.length === TRIES - 1 ? "compare, last try" : "compare them"}
            </Go>
          </>
        )}
      </div>
    </div>
  );
}

/** The three tries: paper hearts pegged on the thread. A used one has its colour, and how close it came. */
function Tries({ tries }) {
  const fresh = useRef(tries.length);
  useLayoutEffect(() => void (fresh.current = tries.length));
  return (
    <ul className="cc-tries" aria-label={`${tries.length} of ${TRIES} tries used`}>
      <svg viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-60 0C40 22 260 22 360 0" />
      </svg>
      {Array.from({ length: TRIES }, (_, i) => (
        <li key={i} data-used={Boolean(tries[i]) || undefined} data-new={i >= fresh.current || undefined} style={{ "--i": i }}>
          <i className="cc-peg" aria-hidden="true" />
          <svg viewBox="0 0 44 40" aria-hidden="true">
            <path d="M22 37C9 28 3 21 3 13.500C3 7.500 7.500 3 13 3c3.900 0 7.200 2.200 9 5.600C23.800 5.200 27.100 3 31 3c5.500 0 10 4.500 10 10.500C41 21 35 28 22 37Z" fill={tries[i]?.colour ?? "#fffaf2"} />
          </svg>
          {tries[i] && <b>{tries[i].score}</b>}
        </li>
      ))}
    </ul>
  );
}

/** What one of you put in, drop by drop, on a card. */
function Recipe({ who, drops }) {
  if (!drops) return null;
  let n = 0;
  return (
    <div>
      <dt>{who}</dt>
      <dd aria-label={PAINTS.map((paint, i) => (drops[i] ? `${drops[i]} ${paint.id}` : null)).filter(Boolean).join(", ")}>
        {PAINTS.flatMap((paint, i) =>
          Array.from({ length: drops[i] }, (_, k) => (
            <svg key={`${paint.id}${k}`} viewBox="0 0 18 23" aria-hidden="true" style={{ "--n": n++ }}>
              <path d="M9 1.500C12.500 7 16.500 10.500 16.500 15a7.500 6.700 0 0 1-15 0C1.500 10.500 5.500 7 9 1.500Z" fill={paint.hex} />
            </svg>
          )),
        )}
      </dd>
    </div>
  );
}

const TipIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m4.500 8.500 9-4 5 9.500a5.500 5.500 0 0 1-9.700 4.500ZM6 11.500l10-2.500M4.800 14.500c-1.600 2.300-2 3.200-2 4a2 2 0 0 0 4 0c0-.8-.4-1.700-2-4Z" />
  </svg>
);
