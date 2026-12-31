import { useRef, useState } from "react";
import { feel } from "../../../games/_solo/feel.js";
import { spring } from "../../../games/_solo/motion.js";
import { Quiet } from "../../../games/_solo/Solo.jsx";
import { play, unlockAudio } from "../../../games/luck/_kit/sound.js";
import { useSealedParts } from "../../sealedParts.js";
import FortuneGift from "../_made/FortuneGift.jsx";
import { Loved, Making, OnItsWay, Unwrap } from "../_made/Gift.jsx";
import { useDraft } from "../_made/draft.js";
import { sealMade } from "../_made/send.js";
import "../_live/sign.css";
import "./fortune-send.css";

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
/** In the middle of the slip: that's where the hearts come out. */
function middle() {
  const box = document.querySelector('[data-game="fortune-send"] .ftg__slip')?.getBoundingClientRect();
  return box?.width ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : undefined;
}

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
      label="crack it open"
      draw={draw}
      tag={TAG}
      openMs={OPEN_MS}
      ready={Boolean(fortune)}
      start={done && duo.revealed}
      onOpen={() => {
        unlockAudio();
        play("clack");
        setTimeout(() => play("paper"), 640);
        return duo.move({ type: "open" });
      }}
      onOpened={() => duo.reveal?.(middle())}
      foot={<Loved id={duo.match?.id} words="i hope it comes true ♡" />}
    />
  );
}

/** Writing on the slip itself, the open cookie waiting under it. */
function Write({ duo }) {
  const [text, setText, sent] = useDraft("fortune-send", "");
  const [idea, setIdea] = useState(() => Math.floor(Math.random() * IDEAS.length));
  const field = useRef(null);
  const slip = useRef(null);
  const clean = text.replace(/\s+/g, " ").trim().slice(0, FORTUNE_MAX);
  return (
    <Making
      duo={duo}
      className="bo-fortunes bo-sign"
      title={`write ${duo.names?.[duo.them] ?? "their"}${duo.names?.[duo.them] ? "’s" : ""} fortune`}
      canSend={clean.length > 0}
      needs={[!clean && { at: field, say: "their fortune" }]}
      so="it’s baked in"
      why="only the two of you can read it"
      sendLabel="fold it in the cookie"
      onSend={async () => {
        field.current?.blur();
        play("paper");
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
                <label ref={slip} className="ftg__write">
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
      <Quiet
        icon="again"
        onPointerDown={unlockAudio}
        onClick={() => {
          setText(IDEAS[idea % IDEAS.length]);
          setIdea((n) => n + 1);
          feel("set");
          play("paper");
          // Another slip of paper, laid over the last one.
          spring(slip.current?.closest(".ftg__slip"), { y: -16, rotate: idea % 2 ? 2.4 : -2.4, scale: 1.03 }, {}, { kind: "lively" });
          spring(slip.current, { y: 10, opacity: 0 }, {}, { kind: "set", delay: 40 });
        }}
      >
        give me an idea
      </Quiet>
    </Making>
  );
}
