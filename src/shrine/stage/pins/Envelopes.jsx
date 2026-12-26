// "open when" (round 3): little sealed envelopes, one per line. Only the "when" is on the outside; a tap breaks the
// seal and the letter comes up (notes/openNote.js). Everything in an envelope is measured in `em`, so the same
// drawing stands on the board and, larger, in the middle of the screen.
import { useRef } from "react";
import { useNames } from "../../../lib/account.js";
import { haptic } from "../../../lib/native.js";
import { openNote } from "../notes/openNote.js";
import { play, turns } from "../items/motion.js";
import { recall, remember } from "./memory.js";
import { useStir } from "./stir.js";
import { dayOf, dayWords, whenOf } from "./words.js";

/** What's pressed into the wax: a heart, a moon, a star, a sun. */
const SEALS = [
  <path key="heart" d="M12 17.4c-3.6-2.6-5.4-4.6-5.4-6.8a2.8 2.8 0 0 1 5.4-1 2.8 2.8 0 0 1 5.4 1c0 2.2-1.8 4.2-5.4 6.8Z" />,
  <path key="moon" d="M14.6 6.6a5.8 5.8 0 1 0 3 8.2 5 5 0 0 1-3-8.2Z" />,
  <path key="star" d="m12 6 1.8 3.7 4.1.6-3 2.8.7 4.1-3.6-2-3.6 2 .7-4.1-3-2.8 4.1-.6Z" />,
  <g key="sun">
    <circle cx="12" cy="12" r="3" />
    <path className="is-line" d="M12 5.6v1.5M12 16.9v1.5M5.6 12h1.5M16.9 12h1.5M7.5 7.5l1 1M15.5 15.5l1 1M16.5 7.5l-1 1M8.5 15.5l-1 1" />
  </g>,
];

/** The envelope, filling its box: its paper, the flap with its seal, and when it may be opened. */
export function Envelope({ when, n = 0, style = undefined }) {
  return (
    <span className="pin-env" data-kind={n % 4} style={style}>
      <svg className="pin-env__flap" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="pin-env__folds" d="M1 100 40 21M99 100 60 21" />
        <path className="pin-env__lid" d="M0 -2H100V2L54 35.4Q50 38.4 46 35.4L0 2Z" />
      </svg>
      <span className="pin-env__seal" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path className="pin-env__wax" d="M12 1.2c2 0 2.9 1.3 4.6 1.9 1.6.6 3.3.4 4.2 1.9.9 1.5 0 3 .4 4.7.3 1.6 1.6 2.8 1.2 4.6-.4 1.7-2 2.2-3 3.6-1 1.3-1.2 3-2.8 3.8-1.5.7-2.8-.3-4.6-.3s-3.2 1-4.7.3c-1.6-.8-1.7-2.5-2.7-3.8-1-1.4-2.6-1.9-3-3.6-.4-1.8.9-3 1.2-4.6.3-1.7-.5-3.2.4-4.7.9-1.5 2.6-1.3 4.2-1.9C9.1 2.5 10 1.2 12 1.2Z" />
          <g className="pin-env__mark">{SEALS[n % 4]}</g>
        </svg>
      </span>
      <span className="pin-env__when">{when || "any time"}</span>
    </span>
  );
}

const SIZE = 17; // px to an em, on the board

export function Envelopes({ pin, own, spot }) {
  const root = useRef(null);
  const names = useNames();
  const letters = pin.items.map(whenOf);
  const from = own ? names.partner : (names.myName ?? "you");
  useStir(root, () => {
    // One that can't wait: something in it moves, and its seal holds.
    const all = [...root.current.querySelectorAll(".shrine-envelope")];
    const shut = all.filter((node) => !node.dataset.read);
    const node = (shut.length ? shut : all)[Math.floor(Math.random() * (shut.length || all.length))];
    if (!node) return;
    play(node, turns([0, -1.3, 1.5, -1.4, 1.1, -0.5, 0]), { duration: 620, delay: 120 });
    play(node.querySelector(".pin-env__seal"), [{ transform: "none" }, { transform: "scale(1.14)", offset: 0.3 }, { transform: "none", offset: 0.5 }, { transform: "scale(1.09)", offset: 0.7 }, { transform: "none" }], { duration: 900 });
  });
  const open = (event, i) => {
    const node = event.currentTarget;
    const { when, words } = letters[i];
    haptic("light");
    play(node.querySelector(".pin-env__seal"), [{ transform: "none" }, { transform: "scale(.84)", offset: 0.35 }, { transform: "none" }], { duration: 260 });
    const wide = node.offsetWidth;
    const day = pin.at ? dayWords(dayOf(pin.at * 1000), { today: dayOf(Date.now()) }) : null;
    openNote({
      node,
      art: (
        <span style={{ display: "block", width: "100%", height: "100%", containerType: "inline-size" }}>
          <Envelope when={when} n={i} style={{ height: "100%", fontSize: `${(SIZE / wide) * 100}cqw` }} />
        </span>
      ),
      title: `open when ${when || "you like"}`,
      words: words || "♡",
      by: [`from ${from}`, day].filter(Boolean).join(" · "),
    });
    if (own) {
      remember("read", `${pin.id} ${when}`);
      node.dataset.read = "true";
    }
  };
  return (
    <section ref={root} className="shrine-pin shrine-pin--openwhen" {...spot} data-lively="own" aria-label="open when">
      <h3>open when</h3>
      <ul>
        {letters.map(({ when }, i) => (
          <li key={i}>
            <button type="button" className="shrine-envelope" data-read={(own && recall("read", `${pin.id} ${when}`)) || undefined} style={{ fontSize: SIZE }} onClick={(event) => open(event, i)} aria-label={`open when ${when || "you like"}. A sealed letter`}>
              <Envelope when={when} n={i} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
