import { Suspense, lazy, useMemo, useState } from "react";
import "./lobby.css";

// Before the first match: the game playing itself on a small table (`card.demo`, its own Demo.jsx, made
// with demo.jsx), the rules in three short lines (`card.short`; the ⋯ menu has them in full), any
// options, and one button where the thumb is.

/** A card's own words: if one throws, the frame's default is used. */
const says = (fn, ...args) => {
  if (typeof fn !== "function") return undefined;
  try {
    return fn(...args) ?? undefined;
  } catch (error) {
    console.error("duo card hook broke:", error);
    return undefined;
  }
};

export default function Lobby({ duo, card }) {
  // An option's default may follow the moment (`default: (duo) => …`, e.g. "race" while they're
  // here) until this person picks one themselves.
  const [picked, setPicked] = useState({});
  const options = Object.fromEntries(
    (card.options ?? []).map((option) => [option.id, Object.hasOwn(picked, option.id) ? picked[option.id] : typeof option.default === "function" ? (says(option.default, duo) ?? option.choices[0]?.value) : (option.default ?? option.choices[0]?.value)]),
  );
  const Icon = card.Icon;
  const Demo = useMemo(() => (card.demo ? lazy(card.demo) : null), [card]);
  const themName = duo.names[duo.them] ?? "them";
  const label = card.kind === "versus" ? `challenge ${themName}\u00a0♡` : card.kind === "team" ? "start together ♡" : "let’s play ♡";
  const icon = Icon ? (
    <span className="duo-lobby__art">
      <Icon />
    </span>
  ) : null;
  const lines = card.short ?? card.how ?? [];
  return (
    <div className="duo-lobby duo-lobby--start">
      <div className="duo-lobby__show" aria-hidden="true">
        {Demo ? (
          <Suspense fallback={null}>
            <Demo duo={duo} options={options} />
          </Suspense>
        ) : (
          icon
        )}
      </div>
      {card.short ? (
        <ol className="duo-lobby__short">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      ) : (
        <ul className="duo-lobby__how">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {(card.options ?? []).map((option) => (
        <div className="duo-choice" role="radiogroup" aria-label={option.label} key={option.id}>
          {option.choices.map((choice) => (
            <button type="button" key={String(choice.value)} role="radio" aria-checked={options[option.id] === choice.value} className="duo-choice__pill" onClick={() => setPicked((now) => ({ ...now, [option.id]: choice.value }))}>
              {choice.label}
            </button>
          ))}
        </div>
      ))}
      <div className="duo-lobby__go">
        <button type="button" className="duo-button duo-button--big" disabled={duo.pending} onClick={() => duo.start(card.options?.length ? options : undefined)}>
          {label}
        </button>
        {duo.error ? (
          <p className="duo-lobby__error" role="alert">
            {duo.error}
          </p>
        ) : (
          <p className="duo-lobby__note">{says(card.lobbyNote, duo, options) ?? (duo.here ? `${themName} is here ♡` : card.mode === "live" ? `best when you’re both here ♡ ${themName} gets a little ping` : `no rush ♡ ${themName} gets a little ping`)}</p>
        )}
      </div>
    </div>
  );
}
