import { useEffect, useState } from "react";
import { ART } from "./art.js";
import { Drawing } from "./Feeling.jsx";

// The love link (SPEC section 5): a yarn drape between the two photos, tied in a tiny bow, with a
// ruby heart charm, in the 354 × 126 pair box (the link layer is 354 × 150 and doesn't clip). It
// plays once when the Us tab comes into view, the first time per launch or after 10 minutes or
// more away: the thread wipes, the bow ties, the heart drops, swings and beats, then it rests.
// The heart carries the lines of a thumbprint: on the Us page it opens the thumb kiss (thumb/ThumbHeart.jsx lies over it).
// Before pairing the right half is dashed, there's no bow, and the heart is half filled.

const AWAY_MS = 10 * 60 * 1000;
let lastSeen = 0;

/** Whether the link should play now (and remembers that it was seen). */
function shouldPlay(now = Date.now()) {
  const play = !lastSeen || now - lastSeen >= AWAY_MS;
  lastSeen = now;
  return play;
}

export function useLinkPlay() {
  const [play, setPlay] = useState(() => shouldPlay());
  const [run, setRun] = useState(0);
  useEffect(() => {
    const onShow = () => {
      if (document.hidden) {
        lastSeen = Date.now();
        return;
      }
      if (shouldPlay()) {
        setPlay(true);
        setRun((n) => n + 1);
      }
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      lastSeen = Date.now();
    };
  }, []);
  return { play, run, onBeat: () => setRun((n) => n + 1) };
}

const HEART = "M24 42.5C13.6 35.8 4.5 28.3 4.5 18.6 4.5 12 9.4 7 15.5 7c3.9 0 6.8 2.1 8.5 5.1C25.7 9.1 28.6 7 32.5 7 38.6 7 43.5 12 43.5 18.6c0 9.7-9.1 17.2-19.5 23.9z";

function Unpaired() {
  return (
    <svg className="us-link__kn" width="354" height="150" viewBox="0 0 354 150" aria-hidden="true" focusable="false">
      <path d="M112 66 C130 87.8, 153 94, 177 94" fill="none" stroke="var(--mat-yarn-line)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M242 66 C224 87.8, 201 94, 177 94" fill="none" stroke="var(--mat-yarn-line)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="1.2 4.4" />
      <circle cx="177" cy="95.3" r="2.4" fill="none" stroke="var(--mat-yarn-line)" strokeWidth="1.3" />
      <g transform="translate(159.88 97.6) scale(.82) translate(-3 -5.5)">
        <clipPath id="us-half-heart">
          <rect x="0" y="0" width="24" height="48" />
        </clipPath>
        <path d={HEART} fill="var(--mat-ruby)" clipPath="url(#us-half-heart)" />
        <path d={HEART} fill="none" stroke="var(--mat-ruby-line)" strokeWidth="1.4" strokeDasharray="2.4 3" opacity=".7" />
      </g>
    </svg>
  );
}

// The heart that hangs and beats, and the bow over it. (The heart is a small sheet of its own, 44 by 50 at 155, 90 of the
// layer: that the phone moves by itself.)
const [CHARM, BOW] = ART.knot.split(/(?=<g class="bowk">)/);
const HANGS = CHARM.replace('<g class="swing"><g class="drop"><g class="beat">', "").replace(/<\/g><\/g><\/g>$/, "");

/** One half of the yarn: the thread, and under it its own glow, which comes and goes. */
const Yarn = ({ side, box }) => (
  <span className={`us-link__win us-link__win--${side}`}>
    <span>
      {["us-link__glow", "us-link__yarn"].map((part) => (
        <span key={part} className={part}>
          <Drawing markup={side === "l" ? ART.linkLeft : ART.linkRight} viewBox={box} width={80} height={56} />
        </span>
      ))}
    </span>
  </span>
);

/** The link layer. `paired` false draws the waiting thread. `run` (a counter) plays it once more. */
export default function LoveLink({ paired = true, play = false, run = 0 }) {
  if (!paired)
    return (
      <div className="us-link" aria-hidden="true">
        <Unpaired />
      </div>
    );
  return (
    <div className={`us-link${play ? " is-playing" : ""}`} key={run} aria-hidden="true">
      <Yarn side="l" box="98 50 80 56" />
      <Yarn side="r" box="176 50 80 56" />
      <span className="us-link__charm swing">
        <span className="drop">
          <span className="beat">{/* (The beat on a box: on an <svg> it isn't handed to the screen everywhere.) */}
            <Drawing markup={HANGS} viewBox="155 90 44 50" width={44} height={50} />
          </span>
        </span>
      </span>
      <Drawing className="us-link__kn" markup={BOW} viewBox="0 0 354 150" width={354} height={150} />
    </div>
  );
}
