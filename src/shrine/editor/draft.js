// What someone has changed in the shrine's editor and not saved yet (shrine v3): one draft, six parts, each
// compared with the shrine as it was when the editor opened. `viewOf` lays the draft over the shrine, so the
// live shrine in the editor and the saved one are drawn from the same data; `saveDraft` writes it.
import { useMemo, useRef, useState } from "react";
import { shrinkImage } from "../../lib/uploads.js";
import { mediaUrl } from "../../lib/media.js";
import { songPlayable } from "./songs.js";
import { ABOUT_ITEMS_MAX, BIO_LINES_MAX, CROP_DEFAULT, PIN_ABOUT, clipToKeep } from "../../../shared/shrine.js";
import { plainLetters } from "../../../shared/plainLetters.js";
import { placeLine } from "../stage/Stage.jsx";

export const PARTS = ["photo", "name", "caption", "pins", "song", "backdrop"];

/** The kinds of pin, in the board's order, and what each asks for (request 445 B1: eight). */
export const PIN_KINDS = [
  { key: "reasons", label: "reasons i love you", ask: "a reason you love them", next: "another reason", help: "they show one at a time, a tap for the next" },
  { key: "favourites", label: "favourites", ask: "flower: tulips", next: "another favourite", help: "their flower, snack, song, place" },
  { key: "amazing", label: "amazing at", ask: "making pancakes", next: "something else", help: "a few words each: every line is a sticker" },
  { key: "says", label: "things they say", ask: "just five more minutes", next: "something else they say", help: "in their own words" },
  { key: "cheer", label: "how to cheer them up", ask: "soup and a blanket", next: "another thing that helps", help: "you can tick them off on the shrine" },
  { key: "wishlist", label: "little wishlist", ask: "a day by the sea", next: "another wish", help: "they can add wishes of their own" },
  { key: "firsts", label: "our firsts", ask: "first date: the little bakery", next: "another first", help: "the first date, the first trip, the first “i love you”" },
  { key: "photo", label: "polaroid", ask: "a few words under it", help: "a photo, with a few words" },
];
export const kindOf = (pin) => (pin.type === "photo" ? "photo" : pin.about);
const isKind = (pin) => PIN_KINDS.some((k) => k.key === kindOf(pin));

/** Lines as they're kept: no empty ones, plain letters, `most` at most. */
export const cleanLines = (lines, most) => lines.map((l) => plainLetters(String(l)).trim()).filter(Boolean).slice(0, most);

/** The caption's lines, then (request 445 B1) an older caption's place and date folded in, so nothing is lost. */
export function captionLines(bio) {
  const lines = [...(bio?.lines ?? [])];
  const where = placeLine(bio);
  if (where && lines.length < BIO_LINES_MAX) lines.push(where);
  return lines;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** The shrine as it was when the editor opened, in the draft's shape. */
export function draftOf(shrine) {
  return {
    photo: { file: null, src: shrine.hero ? mediaUrl(shrine.hero.photo, "full") : null, frame: shrine.hero?.frame ?? "plain", crop: shrine.hero?.crop ?? { ...CROP_DEFAULT }, down: false },
    name: { name: shrine.look.name ?? "", font: shrine.look.font, colour: shrine.look.colour, effect: shrine.look.effect ?? "plain", hint: false },
    caption: { lines: captionLines(shrine.bio), at: 0, hint: false },
    // `adds`: { id, kind, lines, text, file, src }; `edits`: { [pin id]: { lines } or { text } }.
    pins: { adds: [], edits: {}, removes: [], on: null, at: 0, hint: false },
    // `add`: a song's body; `from`: the older one of this shrine it was picked from; `clips`: by song id.
    song: { add: null, from: null, clip: null, clips: {}, off: false },
    // `air`: what drifts through it ("none", as every shrine so far: the backdrop's own).
    backdrop: { key: shrine.look.background, air: shrine.look.animation ?? "none", file: null, kind: shrine.look.backdrop?.kind ?? null, src: shrine.look.backdrop ? mediaUrl(shrine.look.backdrop.media, "full") : null },
  };
}

const linesOf = (pin) => (pin.items.length ? pin.items : pin.text ? [pin.text] : []);
/** A new pin counts once it says or shows something. */
const addReady = (add) => (add.kind === "photo" ? Boolean(add.file) : cleanLines(add.lines, 1).length > 0);
const editChanged = (pin, edit) => (kindOf(pin) === "photo" ? edit.text.trim() !== (pin.text ?? "").trim() : !same(cleanLines(edit.lines, ABOUT_ITEMS_MAX), cleanLines(linesOf(pin), ABOUT_ITEMS_MAX)));

/** Which parts hold a change (their small red dot, and whether save has anything to do). */
export function changedParts(shrine, start, draft) {
  const { photo: p, name: n, pins, song, backdrop: b } = draft;
  const hadPhoto = Boolean(shrine.hero);
  return {
    // A frame alone, with no photo yet, has nowhere to be kept: it goes with the first photo.
    photo: Boolean(p.file) || (p.down && hadPhoto) || (hadPhoto && !p.down && (p.frame !== start.photo.frame || !same(p.crop, start.photo.crop))),
    name: n.name.trim() !== start.name.name.trim() || n.font !== start.name.font || n.colour !== start.name.colour || n.effect !== start.name.effect,
    caption: !same(cleanLines(draft.caption.lines, BIO_LINES_MAX), cleanLines(start.caption.lines, BIO_LINES_MAX)),
    pins: pins.adds.some(addReady) || pins.removes.length > 0 || Object.entries(pins.edits).some(([id, edit]) => { const pin = shrine.pins.find((x) => x.id === id); return pin && editChanged(pin, edit); }),
    song: Boolean(song.add) || (song.off && shrine.songs.some((s) => s.mine)) || Object.entries(song.clips).some(([id, clip]) => !same(clip, shrine.songs.find((s) => s.id === id)?.clip ?? null)),
    backdrop: b.key !== start.backdrop.key || Boolean(b.file) || b.air !== start.backdrop.air,
  };
}

/** The song the shrine would play now, with its part: `{ ...song, clip }` or null. */
export function songOf(shrine, song) {
  if (song.off) return null;
  if (song.add) return { ...song.add, id: "new", clip: song.clip };
  const kept = shrine.songs.find((s) => s.mine);
  return kept ? { ...kept, clip: song.clips[kept.id] ?? kept.clip } : null;
}

/** The pins as the board would show them: what's there, with the changes and the new ones laid over it. `showing`: they're being changed now. */
export function pinsOf(shrine, pins, showing = true) {
  const kept = shrine.pins
    .filter((pin) => !pins.removes.includes(pin.id))
    .map((pin) => {
      const edit = pins.edits[pin.id];
      if (!edit) return pin;
      return kindOf(pin) === "photo" ? { ...pin, text: edit.text } : { ...pin, text: "", items: cleanLines(edit.lines, ABOUT_ITEMS_MAX) };
    });
  // A new one nobody has written on yet shows faintly, with an example on it, so it's clear what it will be.
  const added = pins.adds.filter((add) => addReady(add) || (showing && add.id === pins.on)).map((add) => {
    const ghost = !addReady(add);
    const kind = PIN_KINDS.find((k) => k.key === add.kind);
    return {
      id: add.id, mine: true, type: add.kind === "photo" ? "photo" : "note", about: PIN_ABOUT.includes(add.kind) ? add.kind : null,
      items: add.kind === "photo" ? [] : ghost ? [kind.ask] : cleanLines(add.lines, ABOUT_ITEMS_MAX),
      text: add.kind === "photo" ? add.text : "", photo: add.src, done: [], tilt: -1.5, reactions: [], comments: [], ghost,
    };
  });
  return [...kept, ...added];
}

/** A quiet word under the pencil: the pins this person can change, in the board's order. */
export const minePins = (shrine) => shrine.pins.filter((pin) => pin.mine && isKind(pin));

/**
 * The draft as state. `set(part, change)` lays a change over one part; `back(part)` puts that part back as it
 * was and keeps what it held, so `again(part)` can return it (a look at before and after).
 */
export function useDraft(shrine, kept = null) {
  const start = useMemo(() => draftOf(shrine), []); // eslint-disable-line react-hooks/exhaustive-deps
  const first = useRef(shrine).current;
  const [draft, setDraft] = useState(() => (kept ? { ...start, ...kept } : start));
  const [aside, setAside] = useState({});
  const changed = useMemo(() => changedParts(first, start, draft), [first, start, draft]);
  return {
    shrine: first,
    start,
    draft,
    changed,
    aside,
    dirty: PARTS.some((part) => changed[part]),
    set(part, change) {
      setDraft((d) => ({ ...d, [part]: { ...d[part], ...(typeof change === "function" ? change(d[part]) : change) } }));
      setAside((a) => (a[part] ? { ...a, [part]: null } : a));
    },
    back(part) {
      setAside((a) => ({ ...a, [part]: draft[part] }));
      setDraft((d) => ({ ...d, [part]: start[part] }));
    },
    again(part) {
      if (!aside[part]) return;
      setDraft((d) => ({ ...d, [part]: aside[part] }));
      setAside((a) => ({ ...a, [part]: null }));
    },
  };
}

// ---------- saving ----------
const sizeOf = async (file) => {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close?.();
    return { mime: file.type || "image/jpeg", width, height };
  } catch {
    return { mime: file.type || "image/jpeg" };
  }
};
/** A photo redrawn on the phone (its location and camera data gone) before it's sealed. */
const cleanPhoto = async (file) => {
  const clean = await shrinkImage(file, 1800, 0.86);
  return { file: clean, size: await sizeOf(clean) };
};

/**
 * Everything changed, written at once: each shows on the shrine straight away and goes up behind it, in
 * order; what fails is undone and told, with a retry (lib/optimistic.js).
 */
export function saveDraft({ shrine, draft, changed, actions }) {
  const jobs = [];
  const run = (job) => jobs.push(Promise.resolve(job).catch(() => {}));
  const p = draft.photo;
  if (changed.photo) {
    if (p.down && !p.file) run(actions.clearHero());
    else if (p.file) run(cleanPhoto(p.file).then(({ file, size }) => actions.setHero({ file, size, frame: p.frame, crop: p.crop })));
    else if (shrine.hero) run(actions.setHero({ photo: shrine.hero.photo, frame: p.frame, crop: p.crop }));
  }
  const look = {};
  if (changed.name) Object.assign(look, { name: draft.name.name.trim() || null, font: draft.name.font, colour: draft.name.colour, effect: draft.name.effect });
  const b = draft.backdrop;
  if (changed.backdrop && !b.file && b.key !== shrine.look.background) look.background = b.key;
  if (changed.backdrop && b.air !== (shrine.look.animation ?? "none")) look.animation = b.air;
  if (Object.keys(look).length) run(actions.setLook(look));
  if (changed.backdrop && b.file) {
    const ready = b.kind === "photo" ? cleanPhoto(b.file) : Promise.resolve({ file: b.file, size: { mime: b.file.type } });
    run(ready.then(({ file, size }) => actions.setBackdrop({ file, kind: b.kind, size })));
  }
  if (changed.caption) run(actions.setBio(cleanLines(draft.caption.lines, BIO_LINES_MAX)));
  if (changed.pins) {
    const { adds, edits, removes } = draft.pins;
    for (const id of removes) run(actions.removePin(id));
    for (const [id, edit] of Object.entries(edits)) {
      const pin = shrine.pins.find((x) => x.id === id);
      if (!pin || removes.includes(id) || !editChanged(pin, edit)) continue;
      if (kindOf(pin) === "photo") run(actions.editPin(id, { text: plainLetters(edit.text).trim() }));
      else {
        const items = cleanLines(edit.lines, ABOUT_ITEMS_MAX);
        // Every line taken out: the pin goes, as an empty one would say nothing.
        if (!items.length) run(actions.removePin(id));
        else {
          // A line ticked off stays ticked when another one moves.
          const before = linesOf(pin);
          const done = (pin.done ?? []).map((i) => items.indexOf(before[i])).filter((i) => i >= 0).sort((x, y) => x - y);
          run(actions.editPin(id, { items, ...(pin.done?.length ? { done } : {}) }));
        }
      }
    }
    for (const add of adds.filter(addReady)) {
      if (add.kind === "photo") run(cleanPhoto(add.file).then(({ file, size }) => actions.addPin({ type: "photo", text: add.text.trim(), file, size })));
      else run(actions.addPin({ type: "note", about: add.kind, items: cleanLines(add.lines, ABOUT_ITEMS_MAX) }));
    }
  }
  if (changed.song) {
    const { add, from, clip, clips, off } = draft.song;
    const mine = shrine.songs.filter((s) => s.mine);
    // No song means none: an older one mustn't step forward in its place.
    if (off) for (const song of mine) run(actions.removeSong(song.id));
    else if (add) {
      if (from) run(actions.removeSong(from));
      run(actions.addSong({ ...add, ...(clip && songPlayable(add) ? { clip: clipToKeep(clip) } : {}) }));
    } else for (const [id, part] of Object.entries(clips)) run(actions.setSongClip(id, clipToKeep(part)));
  }
  return Promise.all(jobs);
}
