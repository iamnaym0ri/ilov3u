// The little theatre itself: the curtain opens, one act for each piece of news (acts.jsx), swiped like pages or picked by its footlight;
// after the last one the curtain closes, and two birds bow. Its own file, so its drawings are only read when somebody asks for them.
import { useEffect, useRef, useState } from "react";
import { still } from "../../../shared/edit/motion.js";
import { haptic } from "../../../lib/native.js";
import { Painted } from "../../play/games/_solo/paint.jsx";
import { useTogether } from "../together.js";
import { Bows, NEWS } from "./acts.jsx";
import { ARCH, Arch, DRAPE, Drape, Footlight, LAMP, SIGN, Sign } from "./theatre.jsx";
import "./news.css";

const WIDE = 340;

export default function Show({ has }) {
  const [news] = useState(() => NEWS.filter((one) => !one.needs || has[one.needs]).slice(0, 6));
  const track = useRef(null);
  const stage = useRef(null);
  const house = useRef(null);
  useTogether(house); // (first the house, then who plays in it)
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false); // the curtain
  const [rounds, setRounds] = useState({}); // how often each act was asked for again
  const [played, setPlayed] = useState(() => new Set());
  const end = at === news.length;

  // The curtain waits until the first act stands behind it (its pictures are painted now), but never long.
  useEffect(() => {
    if (still()) return void setOpen(true);
    const t0 = Date.now();
    const timer = setInterval(() => {
      const waited = Date.now() - t0;
      const unpainted = stage.current?.querySelector('.set-act__scene span[aria-hidden="true"][style*="inline-block"]');
      if ((!unpainted && waited > 500) || waited > 2200) {
        clearInterval(timer);
        setOpen(true);
        haptic("light");
      }
    }, 80);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (open && !end) setPlayed((was) => (was.has(at) ? was : new Set(was).add(at)));
  }, [open, at, end]);

  const go = (n) => track.current?.scrollTo({ left: n * WIDE, behavior: still() ? "auto" : "smooth" });
  const again = (n) => {
    haptic("light");
    setRounds((was) => ({ ...was, [n]: (was[n] ?? 0) + 1 }));
  };
  return (
    <div ref={stage} className="set-show" data-open={open || undefined} data-end={end || undefined} data-sheet-no-drag="">
      <div className="set-show__house" ref={house}>
        <div className="set-show__front" aria-hidden="true">
          {["left", "right"].map((side) => (
            <span key={side} className="set-drape" data-side={side}>
              <Painted id="set:new:drape" box={DRAPE} width={156}>
                <Drape />
              </Painted>
            </span>
          ))}
          {at >= news.length - 1 && (
            <>
              <span className="set-sign">
                <Painted id="set:new:sign" box={SIGN} width={168}>
                  <Sign />
                </Painted>
                <b>the end ♡</b>
              </span>
              <span className="set-bows">
                <Bows />
              </span>
            </>
          )}
          <Painted id="set:new:arch" box={ARCH} width={WIDE} className="set-show__arch">
            <Arch />
          </Painted>
        </div>
        <div className="set-show__lights">
          {[...news, { key: "end", title: "the end" }].map(({ key, title }, n) => (
            <button key={key} type="button" aria-label={`${n + 1} of ${news.length + 1}: ${title}`} aria-current={at === n || undefined} onClick={() => go(n)}>
              {[false, true].map((lit) => (
                <span key={String(lit)} data-lit={lit || undefined}>
                  <Painted id={`set:new:lamp:${lit}`} box={LAMP} width={30}>
                    <Footlight lit={lit} />
                  </Painted>
                </span>
              ))}
            </button>
          ))}
        </div>
      </div>
      <div className="set-show__track" ref={track} onScroll={(event) => setAt(Math.max(0, Math.min(news.length, Math.round(event.currentTarget.scrollLeft / WIDE))))}>
        {news.map(({ key, title, words, Scene }, n) => (
          <section key={key} className="set-act" data-on={played.has(n) || undefined} aria-label={title}>
            <button type="button" className="set-act__scene" aria-label={`play it again: ${title}`} onClick={() => again(n)}>
              {/* (only what is next to be seen is painted) */}
              {(Math.abs(n - at) < 2 || played.has(n)) && (
                <span key={rounds[n] ?? 0} aria-hidden="true">
                  <Scene round={rounds[n] ?? 0} />
                </span>
              )}
            </button>
            <h3>{title}</h3>
            <p>{words}</p>
          </section>
        ))}
        <section className="set-act" aria-label="the end">
          <span className="set-act__scene" />
          <h3>that’s all for now</h3>
          <p>more is on its way. thank you for being here, both of you ♡</p>
        </section>
      </div>
    </div>
  );
}
