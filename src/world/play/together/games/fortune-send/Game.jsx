import { useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { useSealedParts } from "../../sealedParts.js";
import FortuneGift from "../_made/FortuneGift.jsx";
import { Loved, Making, OnItsWay, Unwrap } from "../_made/Gift.jsx";
import { useDraft } from "../_made/draft.js";
import { sealMade } from "../_made/send.js";

// A fortune for you (phase 7b): write it straight on the slip (or send today's slip from the fortune
// tin, which starts this game itself); it's folded into a cookie and the other one cracks it. A
// sealed `play` item (part "fortune").

export const FORTUNE_MAX = 160;
/** A few of our own, for "give me an idea". */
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
const TAG = [57, 69];
const OPEN_MS = 1300;

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const fortune = view?.item ? body(view.item) : null;
  if (duo.making) return <Write duo={duo} />;
  if (!view) return null;
  const draw = (open) => <FortuneGift fortune={fortune} open={open && Boolean(fortune)} />;
  if (view.making) return <OnItsWay duo={duo} what="the fortune" draw={draw} tag={TAG} openMs={OPEN_MS} opened={done} at={view.openedAt} />;
  return (
    <Unwrap
      duo={duo}
      what="a fortune cookie"
      label="crack it open ♡"
      draw={draw}
      tag={TAG}
      openMs={OPEN_MS}
      ready={Boolean(fortune)}
      start={done && duo.revealed}
      onOpen={() => duo.move({ type: "open" })}
      onOpened={() => duo.reveal?.()}
      foot={<Loved id={duo.match?.id} words="i hope it comes true ♡" />}
    />
  );
}

/** Writing on the slip itself, the open cookie waiting under it. */
function Write({ duo }) {
  const [text, setText, sent] = useDraft("fortune-send", "");
  const [idea, setIdea] = useState(() => Math.floor(Math.random() * IDEAS.length));
  const field = useRef(null);
  const clean = text.replace(/\s+/g, " ").trim().slice(0, FORTUNE_MAX);
  return (
    <Making
      duo={duo}
      title={`write ${duo.names?.[duo.them] ?? "their"}${duo.names?.[duo.them] ? "’s" : ""} fortune`}
      canSend={clean.length > 0}
      why="only the two of you can read it"
      sendLabel="fold it in the cookie ♡"
      onSend={async () => {
        field.current?.blur();
        const item = await sealMade("fortune-send", "fortune", { text: clean });
        const match = await duo.start({ item });
        if (match) sent();
        return match;
      }}
    >
      <div className="gift__room">
        <div className="gift__stage">
          <div className="gift__thing">
            <span className="gift__object">
              <FortuneGift open fortune={{ text }}>
                <label className="ftg__write">
                  <span className="ftg__ghost" aria-hidden="true">{`${text || "you will…"} `}</span>
                  <textarea
                    ref={field}
                    value={text}
                    rows={1}
                    maxLength={FORTUNE_MAX}
                    placeholder="you will…"
                    aria-label="their fortune"
                    enterKeyHint="done"
                    onChange={(event) => setText(event.target.value.replace(/\n/g, " "))}
                    onKeyDown={(event) => event.key === "Enter" && (event.preventDefault(), event.currentTarget.blur())}
                  />
                </label>
              </FortuneGift>
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        className="gift__idea"
        onClick={() => {
          setText(IDEAS[idea % IDEAS.length]);
          setIdea((n) => n + 1);
          haptic("light");
        }}
      >
        give me an idea
      </button>
    </Making>
  );
}
