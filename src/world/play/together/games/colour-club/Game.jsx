import { useState } from "react";
import { DROPS_MAX, PAINTS, TRIES, mixDrops } from "../../../../../../shared/duo/colour-club.js";
import { textOf, useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { MakerFrame, Sent } from "../_made/Made.jsx";
import { sealMade } from "../_made/send.js";
import "./colour.css";

// Colour club (phase 7b): one mixes a colour from six paints and names it (the name is a sealed
// `play` item, part "colour"); the other sees the colour and mixes their own to match, in up to three
// tries. The server keeps the drops to score each try and shows them at the end.

const NAME_MAX = 40;
const EMPTY = PAINTS.map(() => 0);

function Mixer({ drops, onChange, disabled }) {
  const total = drops.reduce((sum, n) => sum + n, 0);
  return (
    <ul className="cc-pots" aria-label="the paints">
      {PAINTS.map((paint, i) => (
        <li key={paint.id} className="cc-pot">
          <span className="cc-pot__paint" style={{ background: paint.hex }} aria-hidden="true" />
          <span className="cc-pot__count" aria-label={`${paint.id}: ${drops[i]} drops`}>
            {drops[i]}
          </span>
          <span className="cc-pot__buttons">
            <button type="button" aria-label={`a drop less ${paint.id}`} disabled={disabled || drops[i] === 0} onClick={() => onChange(drops.map((n, k) => (k === i ? n - 1 : n)))}>
              −
            </button>
            <button type="button" aria-label={`a drop more ${paint.id}`} disabled={disabled || drops[i] === DROPS_MAX} onClick={() => onChange(drops.map((n, k) => (k === i ? n + 1 : n)))}>
              +
            </button>
          </span>
        </li>
      ))}
      <li className="cc-pots__total" aria-hidden="true">
        {total} {total === 1 ? "drop" : "drops"}
      </li>
    </ul>
  );
}

const Swatch = ({ colour, label, big }) => (
  <div className="cc-swatch" data-big={big || undefined}>
    <span className="cc-swatch__colour" style={{ background: colour }} role="img" aria-label={label} />
    <span className="cc-swatch__label">{label}</span>
  </div>
);

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const name = view?.item ? textOf(body(view.item)) : null;
  const [drops, setDrops] = useKept("colour-club", `${duo.making ? "maker" : "match"}:${duo.match?.id ?? "first"}`, duo.making ? "recipe" : "drops", EMPTY, (kept) => kept.length === EMPTY.length);
  const [title, setTitle] = useState("");
  const mixed = drops.some(Boolean) ? mixDrops(drops) : "#ffffff";
  if (duo.making) {
    const clean = title.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    return (
      <MakerFrame
        duo={duo}
        title="mix them a colour ♡"
        hint="drop by drop; they’ll try to match it by eye"
        canSend={drops.some(Boolean) && clean.length > 0}
        onSend={async () => {
          const item = await sealMade("colour-club", "colour", { text: clean });
          await duo.start({ item, drops });
        }}
      >
        <Swatch colour={mixed} label="your colour" big />
        <Mixer drops={drops} onChange={setDrops} />
        <label className="made-field">
          its name
          <input value={title} maxLength={NAME_MAX} placeholder="the sea at six" onChange={(event) => setTitle(event.target.value)} />
        </label>
      </MakerFrame>
    );
  }
  if (!view) return null;
  const tries = view.tries ?? [];
  const best = tries.length ? Math.max(...tries.map((t) => t.score)) : null;
  const theirs = view.revealed?.drops;
  const list = (
    <ul className="cc-tries" aria-label="the tries">
      {tries.map((t, i) => (
        <li key={i}>
          <span className="cc-swatch__colour cc-swatch__colour--small" style={{ background: t.colour }} aria-hidden="true" />
          try {i + 1}: {t.score}%
        </li>
      ))}
    </ul>
  );
  if (view.making)
    return (
      <Sent duo={duo} line={done ? `best match: ${best}% ♡` : tries.length ? `${tries.length} of ${TRIES} tries so far` : undefined}>
        <Swatch colour={view.target} label={name ? `“${name}”` : "your colour"} big />
        {list}
      </Sent>
    );
  if (done)
    return (
      <div className="made-sent">
        <div className="cc-pair">
          <Swatch colour={view.target} label={name ? `“${name}”` : "their colour"} big />
          <Swatch colour={tries.reduce((a, b) => (b.score > a.score ? b : a), tries[0])?.colour} label="your best" big />
        </div>
        <p className="made-card__note">{best}% the same ♡</p>
        {theirs && <p className="made-sent__line">their recipe: {PAINTS.map((paint, i) => (theirs[i] ? `${theirs[i]} ${paint.id}` : null)).filter(Boolean).join(", ")}</p>}
        {list}
      </div>
    );
  return (
    <div className="made-maker">
      <div className="cc-pair">
        <Swatch colour={view.target} label="their colour" big />
        <Swatch colour={mixed} label="yours" big />
      </div>
      <Mixer drops={drops} onChange={setDrops} disabled={duo.pending} />
      {list}
      <button type="button" className="duo-button duo-button--big" disabled={!drops.some(Boolean) || duo.pending} onClick={() => duo.move({ type: "mix", drops })}>
        {`mix it ♡ (try ${tries.length + 1} of ${TRIES})`}
      </button>
    </div>
  );
}
