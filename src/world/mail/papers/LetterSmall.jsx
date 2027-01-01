import { memo, useLayoutEffect, useRef } from "react";
import { BOX, PEEK, WIDE } from "../Envelope.jsx";
import { EnvelopeOpen } from "../envelopes/Parts.jsx";
import { LetterPaper } from "../Papers.jsx";
import { askTogether } from "../../../shared/askTogether.js";
import "./small.css";

// An opened letter as it lies in the list: its own envelope, and standing in it the letter itself, on its own paper, in
// its own hand, with its stickers. It isn't a picture of it: it's the page as it opens, only drawn smaller, in the very
// parts that EnvelopeScene.jsx moves, so opening it is the same drawing growing. (A closed one: envelopes/Parts.jsx.)

const Part = ({ children }) => (
  <svg className="nt-letter__part" viewBox={BOX} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const LetterSmall = memo(function LetterSmall({ letter, look, signature, pair }) {
  const box = useRef(null);
  const sheet = useRef(null);
  const known = useRef(null);
  useLayoutEffect(() => {
    const ask = () => {
      const [art, page] = [box.current?.offsetWidth, sheet.current?.offsetWidth];
      const scale = art && page && ((art * WIDE) / 200 / page).toFixed(5);
      return () => scale && scale !== known.current && sheet.current?.style.setProperty("--nt-lk", (known.current = scale));
    };
    const read = () => ask()();
    const off = !known.current || typeof ResizeObserver === "undefined" ? askTogether(sheet.current, ask) : null; // (back again it's known: Page.jsx useTall)
    if (typeof ResizeObserver === "undefined") return off ?? undefined;
    const watch = new ResizeObserver(read);
    watch.observe(box.current);
    watch.observe(sheet.current);
    return () => (off?.(), watch.disconnect());
  }, []);
  return (
    <span ref={box} className="nt-letter stationery" data-paper={look.stock} style={{ "--nt-peek": PEEK }}>
      <Part>
        <EnvelopeOpen kind="letter" paper={look.stock} look={look} />
      </Part>
      <span className="nt-letter__window">
        <span ref={sheet} className="nt-letter__sheet" aria-hidden="true" inert>
          <LetterPaper letter={letter} signature={signature} pair={pair} still />
        </span>
      </span>
      <Part>
        <EnvelopeOpen kind="letter" paper={look.stock} look={look} front reaction={letter.reaction} />
      </Part>
    </span>
  );
});
