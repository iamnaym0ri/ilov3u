import { useState } from "react";
import { useSealedParts } from "../../sealedParts.js";
import { MakerFrame, Sent, Wrapped } from "../_made/Made.jsx";
import { sealMade } from "../_made/send.js";

// A fortune for you (phase 7b): write their fortune (or send today's slip from the fortune tin, which
// starts this game itself); it goes as a sealed `play` item (part "fortune") folded in a cookie.

export const FORTUNE_MAX = 160;
/** A few of our own, for "inspire me". */
const IDEAS = [
  "a small surprise is on its way to you today",
  "someone is thinking about your laugh right now",
  "tonight, the best seat is next to me",
  "your lucky snack is the one we share",
  "a slow morning together is in your future",
  "you will be hugged soon, and for a long time",
  "the next song you hear is ours",
  "good news arrives with a cup of tea",
];

function Cookie({ cracked }) {
  return (
    <svg viewBox="0 0 160 100" className="fortune-cookie" data-cracked={cracked || undefined} aria-hidden="true">
      <path d="M14 70c6-30 46-48 76-28 12 8 18 20 16 32-20-12-44-12-60 4-8-12-20-14-32-8z" fill="#f4c88a" stroke="#4a2f57" strokeWidth="3" strokeLinejoin="round" />
      {!cracked && <path d="M60 46l8 24" stroke="#4a2f57" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  );
}

function Slip({ fortune }) {
  if (!fortune) return <p className="made-sent__line">opening…</p>;
  return (
    <div className="made-card fortune-paper">
      <p className="made-card__note">{fortune.text}</p>
      {fortune.colour && <p className="made-sent__line">lucky colour: {fortune.colour}{fortune.thing ? ` · lucky little thing: ${fortune.thing}` : ""}</p>}
    </div>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const fortune = view?.item ? body(view.item) : null;
  const [text, setText] = useState("");
  const [idea, setIdea] = useState(0);
  if (duo.making) {
    const clean = text.replace(/\s+/g, " ").trim().slice(0, FORTUNE_MAX);
    return (
      <MakerFrame
        duo={duo}
        title="write their fortune ♡"
        hint="it goes folded in a cookie; only the two of you can read it"
        canSend={clean.length > 0}
        onSend={async () => {
          const item = await sealMade("fortune-send", "fortune", { text: clean });
          await duo.start({ item });
        }}
      >
        <Cookie />
        <label className="made-field">
          their fortune
          <textarea value={text} maxLength={FORTUNE_MAX} placeholder="you will…" onChange={(event) => setText(event.target.value)} />
        </label>
        <button
          type="button"
          className="made-chip"
          onClick={() => {
            setText(IDEAS[idea % IDEAS.length]);
            setIdea((n) => n + 1);
          }}
        >
          inspire me ✨
        </button>
      </MakerFrame>
    );
  }
  if (!view) return null;
  if (view.making)
    return (
      <Sent duo={duo} line={done ? "they cracked it open ♡" : undefined}>
        <Cookie cracked={done} />
        <Slip fortune={fortune} />
      </Sent>
    );
  if (!done) return <Wrapped duo={duo} what="a fortune cookie" label="crack it open ♡" onOpen={() => duo.move({ type: "open" })} />;
  return (
    <div className="made-sent">
      <Cookie cracked />
      <Slip fortune={fortune} />
    </div>
  );
}
