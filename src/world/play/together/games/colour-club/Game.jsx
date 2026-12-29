import { useEffect, useRef, useState } from "react";
import { DROPS_MAX, PAINTS, TRIES, mixDrops } from "../../../../../../shared/duo/colour-club.js";
import { haptic } from "../../../../../lib/native.js";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import { eyeSays } from "../../../games/artsy/palette-party/club.js";
import { HeartHalves, PaintPot } from "../../../games/artsy/palette-party/Paint.jsx";
import { textOf, useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import ColourGift from "../_made/ColourGift.jsx";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import { useDraft } from "../_made/draft.js";
import { sealMade } from "../_made/send.js";
import "./colour.css";

// Colour club (phase 7b): one mixes half a heart from six paints and names the colour (the name is a
// sealed `play` item, part "colour"); it goes in a jar. The other opens it, sees that half and mixes
// their own to match, in up to three tries. The server keeps the drops to score each try and shows
// them at the end.

const NAME_MAX = 40;
const EMPTY = PAINTS.map(() => 0);
const TAG = [66, 40];
const OPEN_MS = 1200;

/** The drops in the mix, and what putting in, taking back and starting over do. */
function useMix(drops, setDrops) {
  const order = useRef([]);
  const [fall, setFall] = useState(null);
  return {
    fall,
    total: drops.reduce((sum, n) => sum + n, 0),
    add(i) {
      if (drops[i] >= DROPS_MAX) return;
      order.current.push(i);
      setDrops(drops.map((n, k) => (k === i ? n + 1 : n)));
      setFall({ key: Date.now(), colour: PAINTS[i].hex });
      haptic("light");
    },
    back() {
      let i = order.current.pop();
      if (i === undefined || !drops[i]) i = drops.findIndex(Boolean);
      if (i < 0) return;
      setDrops(drops.map((n, k) => (k === i ? n - 1 : n)));
      setFall(null);
      haptic("light");
    },
    empty() {
      order.current = [];
      setDrops(EMPTY);
      setFall(null);
      haptic("light");
    },
  };
}

function Pots({ drops, mix, disabled }) {
  return (
    <>
      <div className="cc-pots" role="group" aria-label="the paints: tap one for a drop">
        {PAINTS.map((paint, i) => (
          <PaintPot key={paint.id} name={paint.id} colour={paint.hex} count={drops[i]} disabled={disabled || drops[i] >= DROPS_MAX} onDrop={() => mix.add(i)} />
        ))}
      </div>
      <div className="cc-tools">
        <button type="button" className="gift__idea" disabled={disabled || !mix.total} onClick={mix.back}>
          a drop back
        </button>
        <button type="button" className="gift__idea" disabled={disabled || !mix.total} onClick={mix.empty}>
          start over
        </button>
      </div>
    </>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const name = view?.item ? textOf(body(view.item)) : null;
  const tries = view?.tries ?? [];
  const [opened, setOpened] = useKept("colour-club", duo.match?.id ?? "first", "opened", false);
  // Over before this phone opened it, or while it's open here: only the second one is a reveal.
  if (duo.making) return <Mix duo={duo} />;
  if (!view) return null;
  const them = duo.names?.[duo.them] ?? "them";
  if (done) return <Result duo={duo} name={name} />;
  if (view.making) {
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
  if (!opened && !tries.length)
    return <Unwrap duo={duo} what="a jar of colour" draw={(open) => <ColourGift colour={view.target} open={open} />} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 240)} />;
  return <Match duo={duo} />;
}

/** Making: my half of the heart, the six pots, and its name. */
function Mix({ duo }) {
  const [drops, setDrops] = useKept("colour-club", `maker:${duo.match?.id ?? "first"}`, "recipe", EMPTY, (kept) => kept.length === EMPTY.length);
  const [title, setTitle, sent] = useDraft("colour-club", "");
  const mix = useMix(drops, setDrops);
  const clean = title.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  const them = duo.names?.[duo.them];
  return (
    <Making
      duo={duo}
      title={`mix a colour for ${them ?? "them"}`}
      canSend={mix.total > 0 && clean.length > 0}
      why={mix.total ? "give it a name, and it can go" : `tap the pots; ${them ?? "they"} will match it by eye`}
      sendLabel={`put it in a jar for ${them ?? "them"} ♡`}
      onSend={async () => {
        const item = await sealMade("colour-club", "colour", { text: clean });
        const match = await duo.start({ item, drops });
        if (match) sent();
        return match;
      }}
    >
      <div className="cc-heart">
        <HeartHalves left={mix.total ? mixDrops(drops) : null} right={null} leftName="yours" rightName={them && them.length < 9 ? `${them}’s` : "theirs"} drop={mix.fall && { ...mix.fall, side: "l" }} label="your half of the heart" />
      </div>
      <input className="cc-name" value={title} maxLength={NAME_MAX} placeholder="give it a name" aria-label="the colour’s name" enterKeyHint="done" onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
      <Pots drops={drops} mix={mix} />
    </Making>
  );
}

/** Matching: their half beside mine, three tries. */
function Match({ duo }) {
  const { view } = duo;
  const tries = view.tries ?? [];
  const [drops, setDrops] = useKept("colour-club", `match:${duo.match.id}`, "drops", EMPTY, (kept) => kept.length === EMPTY.length);
  const mix = useMix(drops, setDrops);
  const mine = mix.total ? mixDrops(drops) : null;
  const last = tries.at(-1);
  const same = last && JSON.stringify(last.drops) === JSON.stringify(drops);
  const them = duo.names?.[duo.them] ?? "them";
  const says = same ? eyeSays(last.colour, view.target) : null;
  useSays(duo, same ? (says ? `yours is ${says}` : "so close!") : "make your half the same ♡");
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table">
        <div className="cc-heart">
          <HeartHalves left={view.target} right={mine} rightName="yours" drop={mix.fall} score={same ? last.score : null} label={`${them}’s half beside yours`} />
        </div>
        <Tries tries={tries} />
        <Pots drops={drops} mix={mix} disabled={duo.pending} />
      </div>
      <div className="gift__foot">
        <button
          type="button"
          className="duo-button duo-button--big"
          disabled={!mix.total || same || duo.pending}
          onClick={() => {
            haptic("medium");
            duo.move({ type: "mix", drops });
          }}
        >
          {duo.pending ? "comparing…" : tries.length === TRIES - 1 ? "compare, last try" : "compare them ♡"}
        </button>
      </div>
    </div>
  );
}

/** Three little hearts: the tries so far in their own colours, the ones left empty. */
function Tries({ tries }) {
  return (
    <ul className="cc-tries" aria-label={`${tries.length} of ${TRIES} tries`}>
      {Array.from({ length: TRIES }, (_, i) => (
        <li key={i} data-used={Boolean(tries[i]) || undefined}>
          <svg viewBox="0 0 24 22" aria-hidden="true">
            <path d="M12 20.5C5 15.5 2 11.7 2 7.6C2 4.5 4.3 2 7.3 2C9.3 2 11 3.2 12 5C13 3.2 14.7 2 16.7 2C19.7 2 22 4.5 22 7.6C22 11.7 19 15.5 12 20.5Z" fill={tries[i]?.colour ?? "none"} />
          </svg>
          {tries[i] ? `${tries[i].score}%` : ""}
        </li>
      ))}
    </ul>
  );
}

/** Both halves together, its name, and what each of you put in. */
function Result({ duo, name }) {
  const { view } = duo;
  const tries = view.tries ?? [];
  const best = tries.reduce((a, b) => (b.score > a.score ? b : a), tries[0]);
  const them = duo.names?.[duo.them] ?? "them";
  useEffect(() => {
    if (duo.revealed) return undefined;
    const timer = setTimeout(() => duo.reveal?.(), prefersLessMotion() ? 0 : 700);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const maker = view.making ? "you" : them;
  const other = view.making ? them : "you";
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table cc-result">
        <div className="cc-heart cc-heart--big">
          <HeartHalves left={view.target} right={best?.colour ?? null} score={best?.score ?? null} joined label={`two halves, ${best?.score ?? 0}% the same`} />
        </div>
        {name && <p className="cc-label">{name}</p>}
        <dl className="cc-recipes">
          <Recipe who={maker} drops={view.revealed?.drops} />
          <Recipe who={other} drops={best?.drops} />
        </dl>
      </div>
      {!view.making && (
        <div className="gift__foot">
          <Loved id={duo.match?.id} words="what a colour ♡" />
        </div>
      )}
    </div>
  );
}

function Recipe({ who, drops }) {
  if (!drops) return null;
  return (
    <div>
      <dt>{who}</dt>
      <dd aria-label={PAINTS.map((paint, i) => (drops[i] ? `${drops[i]} ${paint.id}` : null)).filter(Boolean).join(", ")}>
        {PAINTS.flatMap((paint, i) => Array.from({ length: drops[i] }, (_, n) => <i key={`${paint.id}${n}`} style={{ background: paint.hex }} />))}
      </dd>
    </div>
  );
}
