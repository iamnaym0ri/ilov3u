// The slideshow: five pages the first time the app opens, before the sign-in (shared/opening/AppEntry.jsx
// decides when, introSeen.js). Approved by the owner on 12 Dec: design/intro.
//
// Here is only the markup. The words are in pages.js, the pictures in Scenes.jsx and how they build in
// build.css; everything that moves with the finger is in pager.js, and "<" and "3" in cast.js.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Go, Heart, InviteCorner, Words } from "../journey/ui.jsx";
import { Glyph } from "./glyphs.jsx";
import { SCENES } from "./Scenes.jsx";
import { DOOR, PAGES } from "./pages.js";
import { makePager } from "./pager.js";
import "./intro.css";
import "./build.css";

/** The pages. `built`: how many have their picture yet. */
const Pages = memo(function Pages({ built }) {
  return PAGES.map(({ id, eyebrow, title, how, mark, chips, says }, n) => {
    const Scene = SCENES[id];
    return (
      <section key={id} className="intro-page" data-page={id}>
        <div className="intro-page__picture" aria-hidden="true">
          <div className="intro-scene">{n < built && <Scene />}</div>
        </div>
        <div className="intro-page__words">
          <div className="intro-copy">
            <p className="intro-eyebrow">
              <Glyph name={eyebrow[0]} />
              {eyebrow[1]}
            </p>
            <Words title={title} how={how} mark={mark} />
            <p className="sr-only">{says}</p>
            <ul className="intro-chips">
              {chips.map(([glyph, words]) => (
                <li key={words}>
                  <Glyph name={glyph} />
                  {words}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  });
});

/**
 * `pages`: a ref to the engine, for whoever is outside (back from the sign-in; an invite that comes).
 * `onReady`: the sign-in may be put behind the pages now. `onSeen`: they've reached it, or skipped to it.
 * `onDone`: it isn't needed after all.
 */
export default function Intro({ pages, onReady, onSeen, onDone }) {
  const root = useRef(null);
  const pager = useRef(null);
  const [at, setAt] = useState(0);
  const [word, setWord] = useState("next"); // on the button; it keeps it on its way out
  const [built, setBuilt] = useState(1);
  useLayoutEffect(() => {
    const onTurn = (n) => {
      setAt(n);
      if (n < DOOR) setWord(n < DOOR - 1 ? "next" : "continue");
    };
    pager.current ??= makePager(root.current, { onTurn, onSeen, onDone });
    pages.current = pager.current;
    pager.current.wake();
    return () => {
      pages.current = null;
      pager.current.sleep();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // One picture a frame, then the sign-in, and only then does it start: nothing is left to set up, or
  // to paint, once it moves. All of it happens under the opening.
  const all = built > PAGES.length + 1;
  useEffect(() => {
    if (all) return void pager.current.start();
    if (built > PAGES.length) onReady();
    else pager.current.prepare(built - 1);
    let timer;
    // (One more than this: on a slow phone both of them may come before React has drawn again.)
    const more = () => setBuilt(built + 1);
    const frame = requestAnimationFrame(() => (timer = setTimeout(more)));
    const late = setTimeout(more, 120); // (no frames come while the app is in the background)
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      clearTimeout(late);
    };
  }, [built]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={root} className="intro" data-opening-ready="true" data-opening-wait={all ? undefined : "true"}>
      <div className="jy-top jy-top--crowded intro-top">
        <div className="jy-top__start">
          <button type="button" className="jy-back" aria-label="back" data-off={at === 0} disabled={at === 0} onClick={() => pager.current.back()}>
            <i>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M14.5 5.5 8 12l6.5 6.5" />
              </svg>
            </i>
          </button>
          <InviteCorner />
        </div>
        <div className="jy-dots intro-dots" role="img" aria-label={at < DOOR ? `page ${at + 1} of ${DOOR}` : "the last page: sign in"}>
          {PAGES.map(({ id }) => (
            <i key={id} />
          ))}
          <i className="jy-dots__pill" />
          <Heart className="intro-dots__heart" />
          <Heart className="intro-dots__full" />
          {PAGES.map(({ id }, n) => (
            <b key={id} data-dot={n} style={{ left: `${n * 16 + (n ? 1 : -5)}px` }} />
          ))}
        </div>
        <button type="button" className="jy-skip" data-off={at === DOOR} disabled={at === DOOR} onClick={() => pager.current.skip()}>
          skip
        </button>
      </div>
      <div className="intro-pages">
        <Pages built={built} />
      </div>
      <div className="intro-foot">
        <Go onClick={() => pager.current.next()}>
          <span key={word} className={at ? "intro-go is-new" : "intro-go"}>
            {word}
          </span>
        </Go>
      </div>
      <div className="intro-cast" aria-hidden="true" />
      <div className="intro-flights" aria-hidden="true" />
    </div>
  );
}
