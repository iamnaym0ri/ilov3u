// The end of a sitting: what it came to, as a card of its own. A heart for each card (whole where they meant the same), the one
// that split them, what now waits for the other one, and one more round.
import { useEffect } from "react";
import { haptic } from "../../../lib/native.js";
import { DECKS, HOW, asked, toned } from "./sets.js";
import { sumWords } from "./sum.js";
import { Art, Half, Heart } from "./parts.jsx";

const SAYS = { same: "the same", split: "one of each", both: "both answered", waits: "waiting", said: "talked about", left: "not yet" };

export default function SumUp({ sum, cards, two, set, aloud, onLook, onMore, onClose }) {
  const them = two.them.short, none = !cards.length;
  const { title, line } = none ? { title: "all of them answered", line: `you two went through the whole deck. new cards come with an update now and then.` } : sumWords(sum, them);
  const hearts = sum.marks.map((mark, i) => [mark, cards[i]?.key]).filter(([mark]) => mark !== "skip"); // (a card put aside has none)
  useEffect(() => void haptic("success"), []);
  const big = sum.of > 2 && sum.same > 0; // (the number itself, large, and not said twice)
  const more = set === "waiting" || set === "news" ? "some new ones" : "one more round";
  return (
    <>
      <div className="qa-fly" data-on="sum">
        <section className="qa-card qa-sum" style={toned(DECKS[set] ? set : "mix")} aria-labelledby="qa-sum-title">
          <div className="qa-face">
            {big ? (
              <p className="qa-sum__big" aria-hidden="true"><b>{sum.same}</b><span>of {sum.of}</span></p>
            ) : (
              <span className="qa-sum__art" aria-hidden="true"><Art set={none && DECKS[set] ? set : "mix"} width={112} /></span>
            )}
            <h2 id="qa-sum-title">{big && sum.same < sum.of ? <><span className="sr-only">{title}</span><span aria-hidden="true">the same one</span></> : title}</h2>
            {!none && (
              <p className="qa-sum__row" role="img" aria-label={hearts.map(([mark]) => SAYS[mark]).join(", ")}>
                {hearts.map(([mark, key], i) => (
                  <i key={key} data-mark={mark} style={{ "--i": i }}>
                    <Half whose="me" on={mark !== "left"} />
                    <Half whose="them" on={["same", "split", "both", "said"].includes(mark)} />
                  </i>
                ))}
              </p>
            )}
            {(onLook || line) && <p className="qa-sum__line">{onLook ? `${them} has just answered one you went past.` : line}</p>}
            {sum.split && (
              <div className="qa-sum__split" style={toned(sum.split.set)}>
                <small>the card that split you</small>
                <p>{asked(sum.split.question)}</p>
                <span>{split(sum.split, them)}</span>
              </div>
            )}
          </div>
        </section>
      </div>
      <footer className="qa-foot" data-state="sum">
        <button type="button" className="qa-quiet" onClick={onClose}>{none ? "back" : aloud ? "good night" : "enough for now"}</button>
        {onLook ? (
          <button type="button" className="qa-next qa-next--look" aria-label={`${two.them.name} has answered one you went past. turn it over`} onClick={() => (haptic("light"), onLook())}><Heart size={19} /><span>turn it over</span></button>
        ) : !none && <button type="button" className="qa-next" onClick={onMore}>{more}</button>}
      </footer>
    </>
  );
}

function split(card, them) {
  if (HOW[card.set] === "who") return card.mine.who === "me" ? `you said you, ${them} said ${them}` : `you said ${them}, ${them} said you`;
  if (HOW[card.set] === "see") return `you: ${card.question.labels[card.mine.takes - 1]}. ${them}: ${card.question.labels[card.theirs.takes - 1]}`;
  return `you: ${card.question[card.mine.pick]}. ${them}: ${card.question[card.theirs.pick]}`;
}
