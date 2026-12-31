// Plays an envelope's act: where each of its parts is at a second. The very maths of the notification's card (ScenePlayer.swift, SceneTrack),
// so an envelope opens the same way in both. A track is a list of [second, value, way there].

/** How far along a cubic-bezier way is at x (0..1). */
export function ease([x1, y1, x2, y2], x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  let [lo, hi, s] = [0, 1, x];
  for (let i = 0; i < 24; i++) {
    if (at(x1, x2, s) < x) lo = s;
    else hi = s;
    s = (lo + hi) / 2;
  }
  return at(y1, y2, s);
}

export const WAYS = {
  line: [0, 0, 1, 1], in: [0.5, 0, 0.9, 0.5], out: [0.16, 0.7, 0.3, 1], soft: [0.45, 0, 0.16, 1], glide: [0.36, 0, 0.12, 1],
  pop: [0.34, 1.5, 0.6, 1], rise: [0.42, 0, 0.6, 1], come: [0.4, 0, 0.2, 1], even: [0.45, 0, 0.55, 1],
};

/** A track's value at the second `t`; `rest` where there's no track. */
export function track(keys, t, rest) {
  if (keys === undefined) return rest;
  if (!Array.isArray(keys)) return keys;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [end, value, way] = keys[i];
    const [start, from] = keys[i - 1];
    if (t < end) return way ? from + (value - from) * ease(WAYS[way], (t - start) / (end - start)) : from;
  }
  return keys.at(-1)[1];
}

/** One part at the second `t`: how it's moved, turned and grown round its pivot, and how see-through it is. */
export function partAt(act, name, t) {
  const own = act?.parts?.[name] ?? {};
  const get = (key, rest) => track(own[key], t, rest);
  const both = get("scale", 1);
  return { x: get("x", 0), y: get("y", 0), rotate: get("rotate", 0), scaleX: both * get("scaleX", 1), scaleY: both * get("scaleY", 1), opacity: get("opacity", 1), z: own.z === undefined ? undefined : Math.round(get("z", 0)) };
}
/** The same as an SVG transform, round `pivot` (in the box's units). */
export const placed = (p, [px, py]) => `translate(${(px + p.x).toFixed(3)} ${(py + p.y).toFixed(3)}) rotate(${p.rotate.toFixed(3)}) scale(${Math.max(p.scaleX, 0.001).toFixed(4)} ${Math.max(p.scaleY, 0.001).toFixed(4)}) translate(${-px} ${-py})`;

// ---------- the parts of one envelope, for the app ----------

const [LINING, BOTTOM] = [2, [100, 146]];
/** Where the two halves of the wax are cut, seen from its middle. */
export const HALVES = {
  "half-a": "0,-23 1.8,-23 -1.8,-13.6 3.2,-4.2 -2.3,4.3 2.3,13.7 -.5,24 -25,24 -25,-23",
  "half-b": "1.8,-23 25,-23 25,24 -.5,24 2.3,13.7 -2.3,4.3 3.2,-4.2 -1.8,-13.6",
};
/** Every part an envelope is made of, from the back to the front: `{ name, Part, z, pivot }`. (The wax isn't one of them.) */
export function partsOf(env, act) {
  const turns = { lining: env.hinge, flap: env.hinge, closer: env.closerAt ?? [100, 98] };
  const parts = [["back", env.Back, 1], ["lining", env.Lining, LINING], ["pocket", env.Pocket, 4], ["flap", env.Flap, 5], ["closer", env.Closer, 6]].filter(([, Part]) => Part).map(([name, Part, z]) => ({ name, Part, z, pivot: turns[name] ?? BOTTOM }));
  for (const [name, { Part, z, pivot }] of Object.entries(env.more ?? {})) parts.push({ name, Part, z, pivot: pivot ?? BOTTOM });
  return parts.map((part) => ({ ...part, pivot: act?.parts?.[part.name]?.pivot ?? part.pivot })).sort((a, b) => a.z - b.z);
}
/** A part's z as a z-index: those know no halves. (The paper: deep(3), or deep(7) once it's in front.) */
export const deep = (z) => Math.round(z * 10);
/** The second in which the last part of an act comes to rest. */
export function endOf(act) {
  let end = 0;
  for (const tracks of Object.values(act.parts)) for (const [key, keys] of Object.entries(tracks)) if (key !== "pivot" && Array.isArray(keys)) end = Math.max(end, keys.at(-1)[0]);
  return end;
}
/** How far an open flap leans back while its envelope lies in the list, */
export const LEAN = 0.42;
/** and what leans back with it: its lining, if that turns over, and what's on it. */
export const leans = (act, name) => Boolean(act.parts.lining?.scaleY) && (name === "lining" || name.startsWith("stars-"));
/** Whether a part can be seen at the second `t`. */
export const seenAt = (act, name, t) => {
  const p = partAt(act, name, t);
  return p.opacity > 0.01 && Math.abs(p.scaleX) > 0.01 && Math.abs(p.scaleY) > 0.01;
};
