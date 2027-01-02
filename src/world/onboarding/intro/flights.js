// What travels from one page of the slideshow to the next, up to the sign-in: the small heart that stands on each window between the two
// of them. `data-share="n"` marks it on page n and on the page after it (a thing in the middle has both: "0 1"). Each is measured once, at rest; in between, a copy of both
// flies over the pages, one fading into the other, while the real ones hide.
import { clamp, lerp, smooth } from "./swipe.js";

/** Between two pages, the part of the way it's in the air. */
const OFF = 0.15, ON = 0.85;
/** How high it jumps on its way, in points, and how far it tilts. */
const LOOKS = [
  { lift: 40, tilt: 14 },
  { lift: 54, tilt: -12 },
  { lift: 36, tilt: 10 },
  { lift: 58, tilt: -14 },
  { lift: 40, tilt: 12 },
  { lift: 52, tilt: -10 },
  { lift: 64, tilt: 10 }, // to the sign-in: they carry it there
];
/** The pictures move a little further than their page (pager.js). */
export const AHEAD = 1.16;

export function makeFlights(layer) {
  const ends = []; // [leaving, arriving] for each flight: { first, last, html, node }
  const made = [];

  /** A page's shared things, as they are in its first frame and finished. `show(state)` puts it in one. */
  function measure(page, show) {
    const from = page.querySelector(".intro-page__picture").getBoundingClientRect();
    const read = (node) => {
      const at = node.getBoundingClientRect();
      return { x: at.left + at.width / 2 - from.left, y: at.top + at.height / 2, w: at.width, h: at.height };
    };
    const shares = [...page.querySelectorAll("[data-share]")];
    show("done");
    const last = shares.map(read);
    show("ready");
    const first = shares.map(read);
    return shares.flatMap((node, i) => node.dataset.share.split(" ").map((n) => ({ n: Number(n), node, first: first[i], last: last[i] })));
  }
  function set(n, side, end) {
    (ends[n] ??= [])[side] = end;
    made[n]?.node.remove();
    made[n] = null;
  }

  /** The thing itself, with its own box and look, at the size it has on the glass. */
  function whole({ node, last }) {
    const copy = node.cloneNode(true);
    for (const one of [copy, ...copy.querySelectorAll("[data-share]")]) ["data-share", "data-whole", "data-flying"].forEach((name) => one.removeAttribute(name));
    copy.style.cssText = `position: absolute; inset: 0 auto auto 0; margin: 0; width: ${node.offsetWidth}px; height: ${node.offsetHeight}px; transform: scale(${last.w / node.offsetWidth}); transform-origin: 0 0;`;
    return copy;
  }
  function make(n) {
    const [a, z] = ends[n] ?? [];
    if (!a || !z) return null;
    const node = document.createElement("div");
    node.className = "intro-flight";
    node.innerHTML = "<i></i><i></i>";
    [a, z].forEach((end, i) => {
      if (end.node && "whole" in end.node.dataset) node.children[i].append(whole(end));
      else node.children[i].innerHTML = end.html ?? end.node.innerHTML;
    });
    layer.append(node);
    return { node, on: false, copies: [...node.children], a, z };
  }
  const put = (copy, size, x, y, w, h, r, o) => {
    copy.style.width = `${size.w}px`;
    copy.style.height = `${size.h}px`;
    copy.style.transform = `translate(${(x - size.w / 2).toFixed(2)}px, ${(y - size.h / 2).toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${(w / size.w).toFixed(4)}, ${(h / size.h).toFixed(4)})`;
    copy.style.opacity = o.toFixed(3);
  };

  /** Where flight `n` is, `f` of the way from its page to the next. */
  function at(n, f, width, finished = true) {
    const [a, z] = ends[n] ?? [];
    if (!a || !z) return null;
    const p = smooth((f - OFF) / (ON - OFF));
    const to = finished ? z.last : z.first;
    const { lift, tilt } = LOOKS[n];
    // It rides with the page it leaves at first, and with the one it joins in the end.
    return {
      p,
      to,
      x: lerp(a.last.x - f * width * AHEAD, to.x + (1 - f) * width * AHEAD, p),
      y: lerp(a.last.y, to.y, p) - lift * Math.sin(Math.PI * p),
      w: lerp(a.last.w, to.w, p),
      h: lerp(a.last.h, to.h, p),
      r: tilt * Math.sin(Math.PI * p),
    };
  }
  /** `steady(page)`: its thing is where it was measured. Returns the flight in the air, if any. */
  function follow(pos, width, steady, finished) {
    const n = Math.floor(pos), f = pos - n;
    let flying = null;
    // (The one that's over first: two flights share the thing on the page between them.)
    for (const i of [...ends.keys()].sort((a, b) => (a === n) - (b === n))) {
      const on = i === n && f > OFF && f < ON && Boolean(ends[i]?.[0] && ends[i]?.[1]) && steady(i) && steady(i + 1);
      const flight = on ? (made[i] ??= make(i)) : made[i];
      if (!flight) continue;
      if (flight.on !== on) {
        flight.on = on;
        flight.node.dataset.on = on;
        for (const end of [flight.a, flight.z]) if (end.node) on ? (end.node.dataset.flying = "true") : delete end.node.dataset.flying;
      }
      if (!on) continue;
      flying = i;
      const { p, to, x, y, w, h, r } = at(i, f, width, finished(i + 1));
      put(flight.copies[0], flight.a.last, x, y, w, h, r, 1 - smooth((p - 0.4) / 0.24));
      put(flight.copies[1], to, x, y, w, h, r, smooth((p - 0.38) / 0.24));
    }
    return flying;
  }
  /** Made before it's needed, so the first swipe has nothing to build. */
  const prepare = (n) => (made[n] ??= make(n));

  return { measure, set, at, follow, prepare, past: (f) => clamp(f) >= ON };
}
