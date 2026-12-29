// Right after the store says yes: one moment (their two little ones jump, a red thread ties them together) on one page
// that says what's theirs now. Then back to the very thing they wanted, put on. Also "welcome back" after a restore, and
// "… got you both plus" when the other one bought it while this page was open. Nothing here waits on plus: it is on.
import { useEffect } from "react";
import { haptic } from "../../lib/native.js";
import { Critter } from "../me/us/critters.jsx";
import "../me/us/critters.css";
import { useUs } from "../play/games/_solo/us.jsx";
import Over from "./Over.jsx";
import { ROWS } from "./rows.jsx";
import { WELCOME } from "./words.js";
import "./paywall.css";
import "./welcome.css";

const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const BITS = [8, 17, 25, 34, 42, 57, 65, 74, 83, 92];

/** `restore`: welcome back. `from`: the partner's name, when it's their doing. `thing`: { name, art } they came for. */
export default function Welcome({ restore = false, from = null, paired = true, thing = null, leaving, onDone }) {
  const us = useUs();
  useEffect(() => {
    if (calm()) return undefined;
    const beats = [setTimeout(() => haptic("light"), 420), setTimeout(() => haptic("medium"), 900)];
    return () => beats.forEach(clearTimeout);
  }, []);
  const head = restore ? WELCOME.back : from ? WELCOME.theirs(from) : WELCOME.mine;
  const sub = from && !restore ? WELCOME.theirsSub : paired ? WELCOME.paired : WELCOME.alone;
  const done = () => {
    haptic("light");
    onDone();
  };
  return (
    <Over label={head} className="pl-hi" leaving={leaving} onClose={done}>
      <div className="pl-top">
        <div className="pl-hi__bits" aria-hidden="true">
          {BITS.map((x, n) => (
            <i key={x} style={{ left: `${x}%`, "--n": n }} data-k={n % 3} />
          ))}
        </div>
        <div className="pl-stage" aria-hidden="true">
          <span className="pl-one">
            <Critter name={us.me.critter} size={104} mood="happy" />
          </span>
          {thing?.art && <span className="pl-thing">{thing.art}</span>}
          <span className="pl-one">
            <Critter name={us.them.critter} size={104} mood="happy" flip lead={1} />
          </span>
          <svg className="pl-tie" viewBox="0 0 200 32">
            <path className="pl-tie__a" d="M4 5C34 15 66 18 100 17" />
            <path className="pl-tie__b" d="M196 5C166 15 134 18 100 17" />
            <path className="pl-tie__heart" d="M100 29.4S87.6 21.6 87.6 13.4A6.3 6.3 0 0 1 100 11.2a6.3 6.3 0 0 1 12.4 2.2c0 8.2-12.4 16-12.4 16Z" />
          </svg>
        </div>
        <div className="pl-page">
          <h2 className="pl-head">{head}</h2>
          <p className="pl-both">{sub}</p>
          <p className="pl-hi__list">{WELCOME.list}</p>
          <ul className="pl-rows">
            {ROWS.map((row, n) => (
              <li key={row.key} className="pl-row" style={{ "--n": n }}>
                <span className="pl-row__art" aria-hidden="true">
                  {row.art}
                </span>
                {row.words}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="pl-foot">
        <button type="button" className="btn btn--primary pl-join" onClick={done}>
          {WELCOME.go}
        </button>
        {thing && <p className="pl-fine pl-hi__on">{WELCOME.thing(thing.name)}</p>}
      </div>
    </Over>
  );
}
