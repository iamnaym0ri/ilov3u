// The magnifying glass over the page: two fingers move it live, by a transform only; once it rests, the page is laid and
// painted anew for how it's seen now, sharp (Easel.jsx), in the same frame in which the transform goes.
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MOST, WHOLE, shiftOf } from "./lens.js";
import { GO, glide, place } from "./glide.js";

const same = (a, b) => a.z === b.z && a.x === b.x && a.y === b.y;

/** `node()`: what's moved. `moving(on)`: it begins to move, or lies still. `said(z)`: how close it is now. Answers { view, seen(), … }. */
export function useLens({ node, moving, said }) {
  const [view, setView] = useState(WHOLE); // as it's painted
  const it = useRef(null);
  it.current ??= { rest: WHOLE, seen: WHOLE, going: false, run: 0 };
  it.current.rest = view;
  const own = useRef(null);
  own.current = { node, moving, said };
  const lens = useRef(null);
  lens.current ??= {
    seen: () => it.current.seen,
    /** Live, under the fingers. */
    show(next) {
      const now = it.current;
      now.run += 1;
      if (!now.going) {
        now.going = true;
        own.current.moving(true);
      }
      now.seen = next;
      place(own.current.node(), { transform: shiftOf(next, now.rest) });
      own.current.said(next.z);
    },
    /** Here it stays. */
    rest(next) {
      const now = it.current;
      now.run += 1;
      const was = now.going;
      now.going = false;
      now.seen = next;
      own.current.said(next.z);
      if (same(next, now.rest)) place(own.current.node(), {});
      else flushSync(() => setView(next)); // (the layout effect paints it and calls `laid`)
      if (was) own.current.moving(false);
    },
    /** It goes there softly. Resolves once it's there, or something else took over. */
    async go(next, ms = 280) {
      const now = it.current;
      if (same(next, now.seen)) return void lens.current.rest(next);
      if (!now.going) {
        now.going = true;
        own.current.moving(true);
      }
      const run = (now.run += 1);
      now.gliding = run;
      own.current.said(next.z);
      await glide(own.current.node(), { transform: shiftOf(next, now.rest) }, { ms, ease: GO });
      if (run === now.run) lens.current.rest(next);
    },
    /** A finger is there while it still glides: it stays where it is that moment. */
    halt() {
      const now = it.current;
      if (!now.going || now.gliding !== now.run) return;
      const m = new DOMMatrix(getComputedStyle(own.current.node()).transform);
      const z = now.rest.z * m.a;
      lens.current.rest(z < 1.02 ? WHOLE : { z: Math.min(MOST, z), x: m.e + now.rest.x * m.a, y: m.f + now.rest.y * m.a });
    },
    laid: () => place(own.current.node(), {}),
  };
  return { view, ...lens.current };
}
