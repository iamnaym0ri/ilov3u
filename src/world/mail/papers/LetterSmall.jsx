import { memo, useLayoutEffect, useRef } from "react";
import { BOX, Back, FlapIn, Front, LEAN, PEEK, Pocket, WIDE } from "../Envelope.jsx";
import { LetterPaper } from "../Papers.jsx";
import { useArtId } from "../stationery.jsx";
import "./small.css";

// An opened letter as it lies in the list: its own envelope, and standing in it the letter itself, on its own paper, in
// its own hand, with its stickers. It isn't a picture of it: it's the page as it opens, only drawn smaller, in the very
// parts that LetterScene.jsx moves, so opening it is the same drawing growing. (A closed one: Envelope.jsx EnvelopeArt.)

const Part = ({ children }) => (
  <svg className="nt-letter__part" viewBox={BOX} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const LetterSmall = memo(function LetterSmall({ letter, look, signature, pair }) {
  const id = useArtId();
  const box = useRef(null);
  const sheet = useRef(null);
  const known = useRef(null);
  useLayoutEffect(() => {
    const read = () => {
      const [art, page] = [box.current?.offsetWidth, sheet.current?.offsetWidth];
      const scale = art && page && ((art * WIDE) / 200 / page).toFixed(5);
      if (scale && scale !== known.current) sheet.current.style.setProperty("--nt-lk", (known.current = scale));
    };
    if (!known.current || typeof ResizeObserver === "undefined") read(); // (back again it's known: Page.jsx useTall)
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(box.current);
    watch.observe(sheet.current);
    return () => watch.disconnect();
  }, []);
  return (
    <span ref={box} className="nt-letter stationery" data-paper={look.stock} style={{ "--nt-peek": PEEK }}>
      <Part>
        <g transform={`translate(0 32) scale(1 ${LEAN}) translate(0 -32)`}>
          <FlapIn stock={look.stock} />
        </g>
        <Back />
      </Part>
      <span className="nt-letter__window">
        <span ref={sheet} className="nt-letter__sheet" aria-hidden="true" inert>
          <LetterPaper letter={letter} signature={signature} pair={pair} still />
        </span>
      </span>
      <Part>
        <Pocket stock={look.stock} id={id} />
        <Front look={look} id={id} reaction={letter.reaction} />
      </Part>
    </span>
  );
});
