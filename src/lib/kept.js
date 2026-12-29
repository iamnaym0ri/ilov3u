// What's kept in our memories (round 6), out of the sealed `memory` items. Pure: no React, no core.
// A memory points at what it keeps: { parent }. Of a bundle of pictures it may keep only some: { parent, only: [part, …] }
// (a phone from before shows the whole bundle). `out`: what this person took off their own shelf although the other one keeps
// it: `true` (all of it) or parts. Either of them can keep a thing: it stands on the shelf once, with what either kept.
const numbers = (value) => (Array.isArray(value) ? value.filter(Number.isInteger) : null);
const bodyOf = (item) => (typeof item?.body === "string" ? JSON.parse(item.body) : (item?.body ?? {}));

const blank = (parent) => ({ parent, all: false, only: new Set(), mine: { all: false, only: new Set() }, theirs: { all: false, only: new Set() }, out: new Set(), gone: false, own: [], newest: null });

/** Every kept thing: Map(its id → { all, only, out, gone, own: this person's memory items, newest }). What nobody keeps any more isn't in it. */
export function keptMap(items) {
  const map = new Map();
  for (const item of items) {
    if (item?.kind !== "memory" || item.state !== "open") continue;
    const { parent, only, out } = bodyOf(item);
    if (!parent) continue;
    if (!map.has(parent)) map.set(parent, blank(parent));
    const kept = map.get(parent);
    const side = item.mine ? kept.mine : kept.theirs;
    const some = numbers(only);
    if (some) some.forEach((part) => side.only.add(part));
    else side.all = true;
    if (item.mine) {
      kept.own.push(item);
      if (out === true) kept.gone = true;
      else numbers(out)?.forEach((part) => kept.out.add(part));
    }
    if ((some === null || some.length) && (item.place ?? 0) >= (kept.newest?.place ?? -1)) kept.newest = item;
  }
  for (const [parent, kept] of map) {
    kept.all = kept.mine.all || kept.theirs.all;
    kept.only = new Set([...kept.mine.only, ...kept.theirs.only]);
    // (What this person has again wins over what they once took off.)
    if (kept.mine.all || kept.mine.only.size) kept.gone = false;
    if (!hasAny(kept)) map.delete(parent);
  }
  return map;
}
const hasAny = (kept) => !kept.gone && (kept.all || [...kept.only].some((part) => !kept.out.has(part)));

/** Is this picture of a bundle (or, without `part`, any of it) on the shelf? */
export const isKept = (kept, part = null) => Boolean(kept) && !kept.gone && (part === null ? true : (kept.all || kept.only.has(part)) && !kept.out.has(part));
/** Which of `parts` are on the shelf. */
export const keptOf = (kept, parts) => parts.filter((part) => isKept(kept, part));

/**
 * The body of this person's own memory item after a change, or null when there's nothing left to say.
 * `items`: all memory items of that thing. `parts`: which pictures (null: all of it); `of`: every part there is.
 */
export function changedBody(items, parent, { keep = true, parts = null, of = null } = {}) {
  const kept = blank(parent);
  for (const item of items) {
    const { only, out } = bodyOf(item);
    const side = item.mine ? kept.mine : kept.theirs;
    const some = numbers(only);
    if (some) some.forEach((part) => side.only.add(part));
    else side.all = true;
    if (!item.mine) continue;
    if (out === true) kept.gone = true;
    else numbers(out)?.forEach((part) => kept.out.add(part));
  }
  const every = of ?? parts ?? [];
  const theirsHas = kept.theirs.all || kept.theirs.only.size > 0;
  if (!parts || !every.length) return keep ? { parent } : theirsHas ? { parent, only: [], out: true } : null;
  const mine = new Set(kept.mine.all ? every : kept.mine.only);
  const theirs = new Set(kept.theirs.all ? every : kept.theirs.only);
  const out = new Set(kept.gone && !mine.size ? theirs : kept.out);
  for (const part of parts) {
    if (keep) {
      mine.add(part);
      out.delete(part);
    } else {
      mine.delete(part);
      if (theirs.has(part)) out.add(part);
    }
  }
  const only = every.filter((part) => mine.has(part));
  const off = [...out].filter((part) => theirs.has(part)).sort((a, b) => a - b);
  if (only.length === every.length) return { parent };
  if (!only.length && !off.length) return null;
  return { parent, only, ...(off.length ? { out: off } : {}) };
}
