// "photo booth" (round 3): two to four photos on one strip, hung from a clip. Touched, it swings, and the booth flashes
// again, one window after another; at rest the light goes down it once in a while.
import { useRef, useState } from "react";
import { mediaUrl } from "../../../lib/media.js";
import { haptic } from "../../../lib/native.js";
import { play, turns } from "../items/motion.js";
import { useStir } from "./stir.js";

/** Two birds in the booth, for a window that has no photo yet (`n`: which face they make). */
export function Birds({ n = 0 }) {
  const bird = (tone, flip, up, eyes) => (
    <g transform={flip ? "translate(100 0) scale(-1 1)" : undefined}>
      <g transform={`translate(0 ${up})`} stroke={`var(--i-${tone}-4)`} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M20 90V52a17 17 0 0 1 34-1c0 5 1 8 4 14V90Z" fill={`var(--i-${tone}-2)`} />
        <path d="M27 90V70c6-3 17-3 22 0v20Z" fill={`var(--i-${tone}-1)`} stroke="none" />
        <path d="M53 49.5l7 3-7 3.5Z" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" />
        {eyes === "shut" ? <path d="M41 50.5q3 2.6 6 0" fill="none" /> : <circle cx="44" cy="49.5" r="1.9" fill={`var(--i-${tone}-4)`} stroke="none" />}
      </g>
    </g>
  );
  const pose = [[0, 0, "open", "open"], [3, -3, "shut", "open"], [-1, -1, "shut", "shut"], [-4, 3, "open", "shut"]][n % 4];
  return (
    <svg className="pin-strip__birds" viewBox="0 0 100 75" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {bird("lilac", false, pose[0], pose[2])}
      {bird("red", true, pose[1], pose[3])}
      {n % 4 === 2 && <path d="M50 30c-5-3.6-7.3-6.2-7.3-9.1a3.8 3.8 0 0 1 7.3-1.4 3.8 3.8 0 0 1 7.3 1.4c0 2.9-2.3 5.5-7.3 9.1Z" fill="var(--i-red-2)" />}
    </svg>
  );
}

function Shot({ src, n }) {
  const [failed, setFailed] = useState(null);
  return (
    <span className="pin-strip__shot" data-none={!src || undefined}>
      {src && failed !== src ? <img src={src} alt="" onError={() => setFailed(src)} decoding="async" draggable={false} /> : !src ? <Birds n={n} /> : null}
      <i className="pin-strip__flash" />
    </span>
  );
}

export function Strip({ pin, name, spot }) {
  const root = useRef(null);
  const shots = pin.photos?.length ? pin.photos.map((ref) => mediaUrl(ref, "thumb")) : [null, null, null];
  const flash = (bright, apart) => root.current?.querySelectorAll(".pin-strip__flash").forEach((one, i) => play(one, [{ opacity: 0 }, { opacity: bright, offset: 0.12 }, { opacity: bright * 0.5, offset: 0.3 }, { opacity: 0 }], { duration: 620, delay: i * apart, easing: "ease-out" }));
  useStir(root, () => (flash(0.34, 240), play(root.current, turns([0, 1, -0.7, 0.4, 0]), { duration: 2600 })));
  const words = pin.items[0] ?? "";
  return (
    <figure
      ref={root}
      className="shrine-pin shrine-pin--strip"
      {...spot}
      data-lively="own"
      style={{ "--tilt": `${(pin.tilt || 1) > 0 ? 0.7 : -0.7}deg` }}
      onClick={() => (haptic("light"), flash(0.95, 170), play(root.current, turns([0, 2.4, -1.8, 1.1, -0.5, 0]), { duration: 1500 }))}
      role="group"
      aria-label={`photo booth: ${shots.length} photos of ${name}${words ? `, ${words}` : ""}`}
    >
      <svg className="pin-strip__clip" viewBox="0 0 34 26" aria-hidden="true" focusable="false">
        <path className="is-wire" d="M12.5 11V5a4.5 4.5 0 0 1 9 0v6" />
        <path className="is-clip" d="M5.5 11h23l3.5 11.5a1.5 1.5 0 0 1-1.5 1.9H3.5A1.5 1.5 0 0 1 2 22.5Z" />
        <path className="is-shine" d="M8 14.5h14" />
      </svg>
      {shots.map((src, i) => (
        <Shot key={i} src={src} n={i} />
      ))}
      {words && <figcaption>{words}</figcaption>}
    </figure>
  );
}
