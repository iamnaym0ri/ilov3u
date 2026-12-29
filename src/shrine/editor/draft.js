// What someone has changed in the shrine's editor and not saved yet (shrine v3): one draft, six parts, each
// compared with the shrine as it was when the editor opened. `viewOf` lays the draft over the shrine, so the
// live shrine in the editor and the saved one are drawn from the same data; `saveDraft` writes it.
import { useMemo, useRef, useState } from "react";
import { shrinkImage } from "../../lib/uploads.js";
import { mediaUrl } from "../../lib/media.js";
import { songPlayable } from "./songs.js";
import { BIO_LINES_MAX, CROP_DEFAULT, PIN_ABOUT, clipToKeep, isDay, linesOfKind, nameWords } from "../../../shared/shrine.js";
import { plainLetters } from "../../../shared/plainLetters.js";
import { placeLine } from "../stage/Stage.jsx";
import { dayOf, whenLine, whenOf } from "../stage/pins/words.js";
import { DOODLE } from "./doodle.js";

export const PARTS = ["photo", "name", "caption", "pins", "song", "backdrop"];

/**
 * The kinds of pin, in the picker's order (round 3: fifteen, in five small groups), and what each asks for.
 *   `name`   its name under its small picture; `label`: in full
 *   `form`   how it's written (PinFields.jsx): "lines", or "letters" (when, and what's inside), "day" (a date and what
 *            for), "one" (a single line), "photo", "strip" (two to four photos), "ink" (a pad to draw on)
 *   `many`   there may be more than one on the board
 *   `shown`  what the live board shows until something is written, where one example line isn't enough
 */
export const PIN_KINDS = [
  { key: "reasons", group: "words", form: "lines", name: "reasons", label: "reasons i love you", ask: "a reason you love them", next: "another reason", help: "they show one at a time, a tap for the next" },
  { key: "says", group: "words", form: "lines", name: "they say", label: "things they say", ask: "just five more minutes", next: "something else they say", help: "in their own words" },
  { key: "openwhen", group: "words", form: "letters", name: "open when", label: "open when", ask: "you miss me", inside: "same moon, love. i’m looking at it too.", next: "another letter", help: "only the “when” shows until they open it", shown: { items: ["you miss me:", "you can’t sleep:"] } },
  { key: "favourites", group: "them", form: "lines", name: "favourites", label: "favourites", ask: "flower: tulips", next: "another favourite", help: "their flower, snack, song, place" },
  { key: "amazing", group: "them", form: "lines", name: "amazing at", label: "amazing at", ask: "making pancakes", next: "something else", help: "a few words each: every line is a sticker" },
  { key: "cheer", group: "them", form: "lines", name: "cheer up", label: "how to cheer them up", ask: "soup and a blanket", next: "another thing that helps", help: "you can tick them off on the shrine" },
  { key: "wishlist", group: "them", form: "lines", name: "wishlist", label: "little wishlist", ask: "a day by the sea", next: "another wish", help: "they can add wishes of their own" },
  { key: "firsts", group: "ours", form: "lines", name: "our firsts", label: "our firsts", ask: "first date: the little bakery", next: "another first", help: "the first date, the first trip, the first “i love you”" },
  { key: "countdown", group: "ours", form: "day", many: true, name: "countdown", label: "counting down", ask: "i see you again", help: "a page comes off every day", shown: { days: 24, items: ["i see you again"] } },
  { key: "places", group: "ours", form: "lines", name: "our places", label: "our places", ask: "the little bakery", next: "another place", help: "two to six names. we draw the map", shown: { items: ["the little bakery", "our bench", "home"] } },
  { key: "coupons", group: "playful", form: "lines", name: "coupons", label: "love coupons", ask: "one long hug", next: "another coupon", help: "they hold one down to use it up", shown: { items: ["one long hug", "breakfast in bed"] } },
  { key: "scratch", group: "playful", form: "one", many: true, name: "scratch card", label: "scratch card", ask: "one free kiss, any time", help: "they rub the silver off to read it" },
  { key: "drawing", group: "playful", form: "ink", many: true, name: "a drawing", label: "a little drawing", help: "it draws itself again for them", shown: { ink: DOODLE } },
  { key: "photo", group: "photos", form: "photo", many: true, name: "polaroid", label: "polaroid", ask: "a few words under it", help: "a photo, with a few words" },
  { key: "strip", group: "photos", form: "strip", many: true, name: "photo booth", label: "photo booth", ask: "a few words under them", help: "two to four photos", shown: { photos: [] } },
];
export const PIN_GROUPS = [["words", "words"], ["them", "them"], ["ours", "ours"], ["playful", "playful"], ["photos", "photos"]].map(([key, label]) => ({ key, label }));
export const kindOf = (pin) => (pin.type === "photo" ? "photo" : pin.about);
const kindIs = (key) => PIN_KINDS.find((k) => k.key === key);
const isKind = (pin) => PIN_KINDS.some((k) => k.key === kindOf(pin));

/** Lines as they're kept: no empty ones, plain letters, `most` at most. */
export const cleanLines = (lines, most) => lines.map((l) => plainLetters(String(l)).trim()).filter(Boolean).slice(0, most);
/** A pin's own: as many and as long as its kind keeps; a letter's two halves tidied. */
export const linesFor = (key, lines) => cleanLines(key === "openwhen" ? lines.map((l) => whenLine(whenOf(l))) : lines, linesOfKind(key).most);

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
    name: { name: shrine.look.name ?? "", font: shrine.look.font, colour: shrine.look.colour, effect: shrine.look.effect ?? "plain", nameLine: shrine.look.nameLine ?? "thread", story: shrine.look.story ?? "favourite", storyText: shrine.look.storyText ?? "", hint: false },
    caption: { lines: captionLines(shrine.bio), at: 0, hint: false },
    // `adds`: { id, kind, ...heldBy's fields, file, src }; `edits`: { [pin id]: those that were touched }.
    pins: { adds: [], edits: {}, removes: [], on: null, at: 0, hint: false },
    // `add`: a song's body; `from`: the older one of this shrine it was picked from; `clips`: by song id.
    // `links`: the new song's own in the other services; `linked`: the ones already there, by song id.
    song: { add: null, from: null, clip: null, clips: {}, links: null, linked: {}, off: false },
    // `air`: what drifts through it ("none", as every shrine so far: the backdrop's own).
    backdrop: { key: shrine.look.background, air: shrine.look.animation ?? "none", file: null, kind: shrine.look.backdrop?.kind ?? null, src: shrine.look.backdrop ? mediaUrl(shrine.look.backdrop.media, "full") : null },
  };
}

const linesOf = (pin) => (pin.items.length ? pin.items : pin.text ? [pin.text] : []);
/** What a pin holds, in the shape the editor writes in: `shots` are `{ key, ref?, file?, src }`. */
export const heldBy = (pin) => ({
  lines: pin ? linesOf(pin) : [""],
  text: pin?.text ?? "",
  date: pin?.date ?? "",
  shots: (pin?.photos ?? []).map((ref) => ({ key: ref, ref, src: mediaUrl(ref, "thumb") })),
  ink: pin?.ink ?? [],
});
let fresh = 0;
/** A new one nobody has written on. (`seed`: how a map's land lies, from the first moment to the last.) */
export const blankPin = (kind) => ({ id: `new-${kind}-${(fresh += 1)}`, kind, ...heldBy(null), file: null, src: null, ...(kind === "places" ? { seed: Math.floor(Math.random() * 10_000) } : {}) });
/** Whether a kind has what it can't be without: words, a day, a photo, a line drawn. */
const enough = (key, held) =>
  ({ photo: () => Boolean(held.file), countdown: () => isDay(held.date), strip: () => held.shots.length > 0, drawing: () => held.ink.length > 0 })[key]?.() ?? linesFor(key, held.lines).length > 0;
/** A new pin counts once it says or shows something. */
const addReady = (add) => enough(add.kind, add);
/** Nothing was done with it at all: it's let go without a word when they go on to another. */
export const untouched = (add) => !addReady(add) && !add.text.trim() && !linesFor(add.kind, add.lines).length;
const editChanged = (pin, edit) => {
  const key = kindOf(pin);
  const was = heldBy(pin);
  return Object.keys(edit).some((what) =>
    what === "lines" ? !same(linesFor(key, edit.lines), linesFor(key, was.lines)) : what === "text" ? edit.text.trim() !== was.text.trim() : what === "shots" ? !same(edit.shots.map((s) => s.key), was.shots.map((s) => s.key)) : !same(edit[what], was[what]),
  );
};

/** Which parts hold a change (their small red dot, and whether save has anything to do). */
export function changedParts(shrine, start, draft) {
  const { photo: p, name: n, pins, song, backdrop: b } = draft;
  const hadPhoto = Boolean(shrine.hero);
  return {
    // A frame alone, with no photo yet, has nowhere to be kept: it goes with the first photo.
    photo: Boolean(p.file) || (p.down && hadPhoto) || (hadPhoto && !p.down && (p.frame !== start.photo.frame || !same(p.crop, start.photo.crop))),
    name: n.name.trim() !== start.name.name.trim() || n.font !== start.name.font || n.colour !== start.name.colour || n.effect !== start.name.effect || !same(nameWords(n), nameWords(start.name)),
    caption: !same(cleanLines(draft.caption.lines, BIO_LINES_MAX), cleanLines(start.caption.lines, BIO_LINES_MAX)),
    pins: pins.adds.some(addReady) || pins.removes.length > 0 || Object.entries(pins.edits).some(([id, edit]) => { const pin = shrine.pins.find((x) => x.id === id); return pin && editChanged(pin, edit); }),
    song: Boolean(song.add) || (song.off && shrine.songs.some((s) => s.mine)) || Object.entries(song.clips).some(([id, clip]) => !same(clip, shrine.songs.find((s) => s.id === id)?.clip ?? null)) || Object.entries(song.linked ?? {}).some(([id, links]) => !same(links, shrine.songs.find((s) => s.id === id)?.links ?? null)),
    backdrop: b.key !== start.backdrop.key || Boolean(b.file) || b.air !== start.backdrop.air,
  };
}

/** The song the shrine would play now, with its part: `{ ...song, clip }` or null. */
export function songOf(shrine, song) {
  if (song.off) return null;
  if (song.add) return { ...song.add, id: "new", clip: song.clip, ...(song.links ? { links: song.links } : {}) };
  const kept = shrine.songs.find((s) => s.mine);
  return kept ? { ...kept, clip: song.clips[kept.id] ?? kept.clip, links: kept.id in (song.linked ?? {}) ? song.linked[kept.id] : (kept.links ?? null) } : null;
}

/** The pins as the board would show them: what's there, with the changes and the new ones laid over it. `showing`: they're being changed now. */
export function pinsOf(shrine, pins, showing = true) {
  const kept = shrine.pins
    .filter((pin) => !pins.removes.includes(pin.id))
    .map((pin) => {
      const edit = pins.edits[pin.id];
      if (!edit) return pin;
      if (kindOf(pin) === "photo") return { ...pin, text: edit.text };
      return {
        ...pin,
        ...(edit.lines ? { text: "", items: linesFor(kindOf(pin), edit.lines) } : {}),
        ...(edit.date !== undefined ? { date: isDay(edit.date) ? edit.date : null } : {}),
        ...(edit.shots ? { photos: edit.shots.map((shot) => shot.ref ?? shot.src) } : {}),
        ...(edit.ink ? { ink: edit.ink } : {}),
      };
    });
  // A new one nobody has written on yet shows faintly, with an example on it, so it's clear what it will be.
  const added = pins.adds.filter((add) => addReady(add) || (showing && add.id === pins.on)).map((add) => {
    const ghost = !addReady(add);
    const { ask, shown = {} } = kindIs(add.kind);
    const written = add.kind === "photo" ? [] : linesFor(add.kind, add.lines);
    const day = new Date();
    day.setDate(day.getDate() + (shown.days ?? 0));
    return {
      id: add.id, mine: true, type: add.kind === "photo" ? "photo" : "note", about: PIN_ABOUT.includes(add.kind) ? add.kind : null,
      items: written.length || !ghost ? written : add.kind === "photo" ? [] : (shown.items ?? (ask && add.kind !== "strip" ? [ask] : [])),
      text: add.kind === "photo" ? add.text : "", photo: add.src, done: [], tilt: -1.5, reactions: [], comments: [], ghost,
      ...(add.kind === "countdown" ? { date: isDay(add.date) ? add.date : dayOf(day) } : {}),
      ...(add.kind === "strip" ? { photos: add.shots.map((shot) => shot.src) } : {}),
      ...(add.kind === "drawing" ? { ink: ghost ? shown.ink : add.ink } : {}),
      ...(add.kind === "places" ? { seed: add.seed } : {}),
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
    /** `looking`: nothing is changed by it (another pin is chosen), so what was undone can still come back. */
    set(part, change, looking = false) {
      setDraft((d) => ({ ...d, [part]: { ...d[part], ...(typeof change === "function" ? change(d[part]) : change) } }));
      if (!looking) setAside((a) => (a[part] ? { ...a, [part]: null } : a));
    },
    back(part) {
      setAside((a) => ({ ...a, [part]: draft[part] }));
      // (The pin that was being changed stays the chosen one, if it was there before.)
      const on = part === "pins" && first.pins.some((pin) => pin.id === draft.pins.on) ? { on: draft.pins.on } : {};
      setDraft((d) => ({ ...d, [part]: { ...start[part], ...on } }));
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
const cleanPhoto = async (file, edge = 1800) => {
  const clean = await shrinkImage(file, edge, 0.86);
  return { file: clean, size: await sizeOf(clean) };
};
/** A strip's photos: the new ones cleaned, those that are there already as they are. (They're small: less will do.) */
const cleanShots = (shots) => Promise.all(shots.map((shot) => (shot.ref ? { ref: shot.ref } : cleanPhoto(shot.file, 1200))));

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
  if (changed.name) Object.assign(look, { name: draft.name.name.trim() || null, font: draft.name.font, colour: draft.name.colour, effect: draft.name.effect, nameLine: draft.name.nameLine, story: draft.name.story, storyText: draft.name.storyText });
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
      const key = kindOf(pin);
      const change = {};
      if (edit.lines) {
        change.items = linesFor(key, edit.lines);
        // A line ticked off stays ticked when another one moves.
        const before = linesOf(pin);
        if (pin.done?.length) change.done = pin.done.map((i) => change.items.indexOf(before[i])).filter((i) => i >= 0).sort((x, y) => x - y);
      }
      if (edit.ink) change.ink = edit.ink;
      if (isDay(edit.date)) change.date = edit.date;
      if (key === "photo") run(actions.editPin(id, { text: plainLetters(edit.text).trim() }));
      // Every line taken out, every photo, every stroke: the pin goes, as an empty one would say nothing.
      else if (!enough(key, { ...heldBy(pin), ...edit })) run(actions.removePin(id));
      else if (edit.shots) run(cleanShots(edit.shots).then((shots) => actions.editPin(id, { ...change, shots })));
      else run(actions.editPin(id, change));
    }
    for (const add of adds.filter(addReady)) {
      if (add.kind === "photo") run(cleanPhoto(add.file).then(({ file, size }) => actions.addPin({ type: "photo", text: add.text.trim(), file, size })));
      else {
        const pin = { type: "note", about: add.kind, items: linesFor(add.kind, add.lines) };
        if (add.kind === "strip") run(cleanShots(add.shots).then((shots) => actions.addPin({ ...pin, shots })));
        else run(actions.addPin({ ...pin, ...(add.kind === "countdown" ? { date: add.date } : {}), ...(add.kind === "drawing" ? { ink: add.ink } : {}), ...(add.kind === "places" ? { seed: add.seed } : {}) }));
      }
    }
  }
  if (changed.song) {
    const { add, from, clip, clips, links, linked = {}, off } = draft.song;
    const mine = shrine.songs.filter((s) => s.mine);
    // No song means none: an older one mustn't step forward in its place.
    if (off) for (const song of mine) run(actions.removeSong(song.id));
    else if (add) {
      if (from) run(actions.removeSong(from));
      run(actions.addSong({ ...add, ...(clip && songPlayable(add) ? { clip: clipToKeep(clip) } : {}), ...(links ? { links } : {}) }));
    } else {
      for (const [id, part] of Object.entries(clips)) run(actions.setSongClip(id, clipToKeep(part)));
      for (const [id, own] of Object.entries(linked)) if (!same(own, mine.find((s) => s.id === id)?.links ?? null)) run(actions.setSongLinks(id, own));
    }
  }
  return Promise.all(jobs);
}
