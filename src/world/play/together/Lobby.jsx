import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Choice, Go } from "../games/_solo/Solo.jsx";
import { feel } from "../games/_solo/feel.js";
import { burst, clear, spring, squash, stillness } from "../games/_solo/motion.js";
import Soft from "./games/_live/Heart.jsx";
import { TableTop } from "./games/_tables/parts.jsx";
import "./lobby.css";

// Before the first match: a small table with a cloth on it, where the game plays itself (`card.demo`, its own Demo.jsx, made with
// demo.jsx), the rules in three short lines (`card.short`; "?" has them in full), any options, and the one red button where the
// thumb is. A game begins with a letter that flies from the button up to them and wakes them (`sending`, DuoStage.jsx).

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

export default function Lobby({ duo, card, sending = false, onStart }) {
  // An option's default may follow the moment (`default: (duo) => …`, e.g. "race" while they're
  // here) until this person picks one themselves.
  const [picked, setPicked] = useState({});
  const options = Object.fromEntries(
    (card.options ?? []).map((option) => [option.id, Object.hasOwn(picked, option.id) ? picked[option.id] : typeof option.default === "function" ? (says(option.default, duo) ?? option.choices[0]?.value) : (option.default ?? option.choices[0]?.value)]),
  );
  const Icon = card.Icon;
  const Demo = useMemo(() => (card.demo ? lazy(card.demo) : null), [card]);
  const themName = duo.names[duo.them] ?? "them";
  const label = card.kind === "versus" ? `challenge ${themName}` : card.kind === "team" ? "start together" : "let’s play";
  const lines = card.short ?? card.how ?? [];
  const root = useRef(null);
  const letter = useRef(null);
  const go = useRef(null);
  const start = onStart ?? duo.start;

  // The letter: it's thrown from the button, turns once in the air, and lands with them.
  useEffect(() => {
    if (!sending || stillness() || !letter.current) return;
    const stage = root.current.closest(".duo");
    const there = stage?.querySelector('.duo-seat[data-side="them"] .bo-little')?.getBoundingClientRect();
    const here = go.current.getBoundingClientRect();
    if (!there) return;
    const own = letter.current.getBoundingClientRect();
    const [ax, ay] = [here.left + here.width / 2 - own.left - own.width / 2, here.top - own.top - own.height * 0.7];
    const [bx, by] = [there.left + there.width / 2 - own.left - own.width / 2, there.top + there.height * 0.42 - own.top - own.height / 2];
    const n = 36;
    const frames = [];
    for (let i = 0; i <= 6; i++) frames.push({ translate: `${ax}px ${ay - 12 * Math.sin((i / 6) * 1.57)}px`, rotate: `${-10 * (i / 6)}deg`, scale: String(0.4 + 0.6 * Math.sin((i / 6) * 1.57)), opacity: Math.min(1, i / 2) });
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
      const bow = 4 * e * (1 - e);
      frames.push({ translate: `${ax + (bx - ax) * e - 46 * bow}px ${ay - 12 + (by - ay + 12) * e}px`, rotate: `${-10 + 24 * e - 26 * bow}deg`, scale: String(1 - 0.35 * e), opacity: i > n - 2 ? 0 : 1 });
    }
    const fly = letter.current.animate(frames, { duration: (frames.length * 1000) / 60, fill: "both" });
    fly.finished.then(() => {
      const [a, b] = [there, stage.getBoundingClientRect()];
      feel("set");
      burst(stage, a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.4, { count: 5, far: 34, size: 13 });
    }, () => {});
    // The table makes room for the board meanwhile.
    clear(root.current.querySelectorAll("[data-clears]"), { to: { y: 16, scale: 0.97, opacity: 0 }, ms: 240, step: 40, delay: 380 });
    return () => fly.cancel();
  }, [sending]);

  // Everything is there at once; only the table gives a little as what's on it is put down.
  const table = useRef(null);
  useEffect(() => void spring(table.current, { y: 10, opacity: 0 }, {}, { kind: "soft" }), []);

  return (
    <div ref={root} className="duo-lobby duo-lobby--start" data-sending={sending || undefined}>
      <div className="bo-tablebox" aria-hidden="true" data-clears="">
        <div ref={table} className="bo-table">
          <TableTop kind={card.kind} />
          <div className="bo-table__top">
            <div className="duo-lobby__show">
              {Demo ? (
                <Suspense fallback={null}>
                  <Demo duo={duo} options={options} />
                </Suspense>
              ) : Icon ? (
                <span className="duo-lobby__art">
                  <Icon />
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div className="solo-rules bo-rules" data-clears="">
        <ul>
          {lines.map((line) => (
            <li key={line}>
              <Soft>{line}</Soft>
            </li>
          ))}
        </ul>
      </div>
      <div className="duo-lobby__go">
        {(card.options ?? []).map((option) => (
          <Choice
            key={option.id}
            label={option.label}
            value={options[option.id]}
            options={option.choices.map((choice) => [choice.value, choice.label])}
            onChange={(value) => {
              feel("slide");
              setPicked((now) => ({ ...now, [option.id]: value }));
            }}
          />
        ))}
        <Go className="bo-start" disabled={duo.pending && !sending} onClick={() => !sending && (squash(go.current, { hard: 0.25 }), start(card.options?.length ? options : undefined))}>
          <span ref={go}>{sending ? `${themName} gets it…` : label}</span>
        </Go>
        {duo.error ? (
          <p className="duo-lobby__error" role="alert">
            {duo.error}
          </p>
        ) : (
          <p className="duo-lobby__note">
            <Soft>{says(card.lobbyNote, duo, options) ?? (duo.here ? `${themName} is here` : card.mode === "live" ? `best when you’re both here, ${themName} gets a little ping` : `no rush, ${themName} gets a little ping`)}</Soft>
          </p>
        )}
      </div>
      <span ref={letter} className="bo-letter" aria-hidden="true">
        <svg viewBox="0 0 48 36">
          <path className="bo-letter__back" d="M4 6.500c0-1.700 1.300-3 3-3h34c1.700 0 3 1.300 3 3v23c0 1.700-1.300 3-3 3H7c-1.700 0-3-1.300-3-3Z" />
          <path className="bo-letter__fold" d="M5 31 19 18M43 31 29 18" />
          <path className="bo-letter__flap" d="M4.800 5.200 21 19.400c1.700 1.500 4.300 1.500 6 0L43.200 5.200" />
          <path className="bo-letter__heart" d="M24 25.500c-4.200-2.800-6-4.900-6-7.300 0-1.900 1.400-3.200 3.100-3.200 1.200 0 2.300.7 2.900 1.800.6-1.100 1.700-1.800 2.900-1.800 1.700 0 3.100 1.300 3.100 3.200 0 2.400-1.800 4.500-6 7.300Z" />
        </svg>
      </span>
    </div>
  );
}
