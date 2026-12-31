import { envelopeOf } from "./paint.js";
import { LEAN, endOf, leans, partAt, placed, seenAt } from "./play.js";

// How an envelope lies still in the list: closed ("shut"), or open with its letter standing in it, what of it is behind the letter ("back")
// and what is before it ("front"). In the list these are finished pictures (public/envelopes/, their places in lyingBoxes.js): Safari draws
// a drawing anew each time it comes into sight, and a list of them can't be scrolled smoothly. lab/lying.mjs makes the pictures from what's
// here; after a change to an envelope it has to run again (scripts/test-envelopes-lying.mjs says so).

export const VIEWS = { note: ["shut"], letter: ["shut", "back", "front"] };

const flat = (env) => `translate(0 ${env.hinge[1]}) scale(1 ${LEAN}) translate(0 ${-env.hinge[1]})`;
const moved = (p) => p.x || p.y || p.rotate || p.scaleX !== 1 || p.scaleY !== 1;

/** On which part each thing of theirs lies, and goes with it: `{ flap: ["you"], pocket: ["stamp", "stickers", "reaction"] }`, unless the envelope says otherwise (`spots.on`). */
export const marksOn = (env) => {
  const body = env.Pocket ? "pocket" : "back";
  const on = { you: "flap", stamp: body, stickers: body, reaction: body, ...env.spots?.on };
  const by = {};
  for (const [what, name] of Object.entries(on)) (by[name] ??= []).push(what);
  return by;
};

/** The parts of a view, each as it lies there, from back to front in layers: a new one after each part that bears something of theirs. */
export function layersOf(kind, paper, which) {
  const { env, act, parts } = envelopeOf(kind, paper);
  const open = which !== "shut", t = open ? endOf(act) : 0, marks = kind === "letter" ? marksOn(env) : {};
  const layers = [[]];
  for (const part of parts
    .map((one) => ({ ...one, at: partAt(act, one.name, t) }))
    .filter(({ name, z, at }) => seenAt(act, name, t) && (!open || (at.z ?? z) > 3 === (which === "front")))
    .sort((a, b) => (a.at.z ?? a.z) - (b.at.z ?? b.z))) {
    layers.at(-1).push(part);
    if (marks[part.name]) layers.push([]);
  }
  if (!layers.at(-1).length) layers.pop();
  return { env, marks, layers, lies: ({ name, pivot, at }) => ({ transform: `${open && leans(act, name) ? flat(env) : ""} ${moved(at) ? placed(at, pivot) : ""}`.trim() || undefined, opacity: at.opacity < 1 ? at.opacity : undefined }) };
}

/** A layer as a drawing, for the picture that's made of it. */
export const drawingOf = ({ lies }, layer) => layer.map((part) => <g key={part.name} {...lies(part)}><part.Part id={`e-${part.name}`} /></g>);
/** What a layer's picture is called: "letter-sea-shut0". */
export const nameOf = (kind, paper, which, i) => `${kind}-${paper}-${which}${i}`;
