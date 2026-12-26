// Notes, letters and the jar as the core keeps them (phase 4a): sealed items, opened on this phone.
// This turns the core's items into the shapes the section has always drawn (MailHome, Reveals,
// Papers, write/), so the screens stay the source app's and only the data path changed. Pure:
// no React, no core; scripts/test-mail-items.mjs runs it.
//
// The item kinds and their JSON (inside the ciphertext; the server sees none of it):
//   note      { title, text, kind: "note" | "update" | "surprise", colour?, paper?, font?, look?, stickers? }
//   letter    { title, text, kind: "birthday" | "open_when" | "note", openWhen?, whenKey?, paper?,
//               seal?, font?, signature?, addins?, look?, stickers? }   (2l, round 3: shared/letters.js)
//   jar       { jar: owner's user id, text, feelings: [...] }
//   reaction  { parent, reaction: "heart" | one emoji }   one per person per item
//   opened    { parent }                                   the reader opened (or drew) it
// A scheduled note or a dated letter is held by its `visibleAt` (seconds) until then. On the
// partner's phone a held item has no kind and no body; a dated letter alone carries a teaser,
// `{ kind: "letter", opensAt }` (owner, 9 Dec): it shows as a sealed envelope with its date, while
// a scheduled note or a jar note shows nothing until its time.
import { jarLabel, cleanFeelings } from "../../../shared/jar.js";
import { cleanAddins, cleanStickers, fontOf, noteColourOf, noteFontOf, notePaperOf, sealOf } from "../../../shared/letters.js";

export const KIND = Object.freeze({ note: "note", letter: "letter", jar: "jar", reaction: "reaction", opened: "opened" });
const CHILD = new Set([KIND.reaction, KIND.opened]);

/** The plain line every delete says (decision 7). */
export const DELETE_LINE = "It goes from both phones and from the server. Screenshots can’t be undone.";

const iso = (seconds) => (seconds == null ? null : new Date(seconds * 1000).toISOString());
const alive = (item) => item && item.state !== "deleted" && item.state !== "viewed";
const bodyOf = (item) => (item?.body && typeof item.body === "object" ? item.body : {});
const newestFirst = (key) => (a, b) => String(b[key] ?? "").localeCompare(String(a[key] ?? ""));
/** An item's kind: its own once it can be read, else a held dated letter's teaser. */
const kindOf = (item) => item.kind ?? (item.state === "held" && item.teaser?.kind === KIND.letter ? KIND.letter : null);

/**
 * Each parent's marks: `{ mine: { reaction, reactionId, openedAt }, theirs: { … } }`, from the live
 * reaction and opened items pointing at it.
 */
export function marksOf(items = []) {
  const marks = new Map();
  const of = (parent) => {
    if (!marks.has(parent)) marks.set(parent, { mine: { reaction: null, reactionId: null, openedAt: null }, theirs: { reaction: null, reactionId: null, openedAt: null } });
    return marks.get(parent);
  };
  for (const item of items) {
    if (!alive(item) || item.state !== "open" || !CHILD.has(item.kind)) continue;
    const body = bodyOf(item);
    if (typeof body.parent !== "string") continue;
    const side = of(body.parent)[item.mine ? "mine" : "theirs"];
    if (item.kind === KIND.reaction && body.reaction) {
      side.reaction = body.reaction;
      side.reactionId = item.id;
    } else if (item.kind === KIND.opened) {
      side.openedAt = side.openedAt ?? iso(item.createdAt);
    }
  }
  return marks;
}
const NONE = { mine: { reaction: null, reactionId: null, openedAt: null }, theirs: { reaction: null, reactionId: null, openedAt: null } };

/** Held for its time: the partner can't read it yet (the writer always can). */
const heldAt = (item, now) => item.state === "held" || Boolean(item.visibleAt && item.visibleAt * 1000 > now);

/** A letter as the section draws it. The reader's marks: the partner's on mine, mine on theirs. */
export function letterOf(item, marks = NONE, now = Date.now()) {
  const body = bodyOf(item);
  const reader = item.mine ? marks.theirs : marks.mine;
  const locked = heldAt(item, now);
  const readable = item.mine || (!locked && item.state === "open");
  return {
    id: item.id,
    kind: body.kind ?? "note",
    author: "giver",
    from: item.mine ? "me" : "partner",
    // A held letter from the partner is still sealed here: its title too (only its date shows).
    title: readable ? (body.title ?? "") : "a sealed letter",
    openWhen: readable ? (body.openWhen ?? null) : null,
    // 2l: the open-when topic (shared/letters.js OPEN_WHEN), the paper, wax seal, handwriting and
    // add-ins the writer chose. The topic shows on the envelope before it's opened (it's how the
    // reader knows when to open it); the rest only once it can be read.
    whenKey: readable && typeof body.whenKey === "string" ? body.whenKey : null,
    paper: body.paper ?? null,
    seal: readable ? sealOf(body.seal) : "heart",
    font: readable ? fontOf(body.font) : "hand",
    addins: readable ? cleanAddins(body.addins) : {},
    // round 3: laid out as the writer saw it (2), or as every letter before; and what's stuck on it.
    look: readable && body.look === 2 ? 2 : null,
    stickers: readable ? cleanStickers(body.stickers) : [],
    unlockAt: iso(item.visibleAt ?? item.teaser?.opensAt ?? null),
    openedAt: reader.openedAt,
    createdAt: iso(item.createdAt),
    reaction: reader.reaction,
    locked,
    body: readable ? (body.text ?? "") : null,
    // How its writer signed it (sealed in the letter, phase 4c); null: their profile's.
    signature: readable && typeof body.signature === "string" && body.signature.trim() ? body.signature.trim().slice(0, 40) : null,
    version: item.version,
  };
}

/** A little note as the section draws it. */
export function noteOf(item, marks = NONE) {
  const body = bodyOf(item);
  const reader = item.mine ? marks.theirs : marks.mine;
  return {
    id: item.id,
    kind: body.kind ?? "note",
    from: item.mine ? "me" : "partner",
    title: body.title ?? "",
    body: body.text ?? "",
    colour: noteColourOf(body.colour),
    // round 3: the paper it's really on, its hand, its layout and its stickers (shared/letters.js noteBody).
    paper: notePaperOf(body.paper, body.colour),
    font: noteFontOf(body.font),
    look: body.look === 2 ? 2 : null,
    stickers: cleanStickers(body.stickers),
    at: iso(item.visibleAt ?? item.createdAt),
    openedAt: reader.openedAt,
    reaction: reader.reaction,
    link: null,
    version: item.version,
  };
}

/** A jar note on its paper, signed by whoever filled the jar. */
export function jarNoteOf(item, signature = "your partner") {
  const body = bodyOf(item);
  const feelings = cleanFeelings(body.feelings);
  return { id: item.id, theme: feelings[0] ?? "love", label: jarLabel(feelings), text: body.text ?? "", feelings, byline: `— ${signature}` };
}

/** The writer's view of a note in the partner's jar: waiting for its morning, in the jar, or read. */
export function jarWrittenOf(item, marks = NONE, now = Date.now()) {
  const body = bodyOf(item);
  const feelings = cleanFeelings(body.feelings);
  const read = Boolean(marks.theirs.openedAt);
  return {
    id: item.id,
    text: body.text ?? "",
    feelings,
    label: jarLabel(feelings),
    status: read ? "read" : heldAt(item, now) ? "waiting" : "in_jar",
    releaseAt: iso(item.visibleAt),
    createdAt: iso(item.createdAt),
    reader: { pulls: read ? 1 : 0, reaction: marks.theirs.reaction },
  };
}

/**
 * Everything the section shows, from the core's items: the letters and notes the partner sent
 * (`letters`, `notes`), the ones this person sent (`written`, `sent`, and `upcoming` while held),
 * the notes they put in the partner's jar (`jarWritten`), and `unread` (letters and notes). `jarSince`: how long the
 * oldest note in this person's own jar has waited without being drawn (only a time, never the note).
 */
export function mailOf(items = [], { now = Date.now() } = {}) {
  const marks = marksOf(items);
  const markOf = (id) => marks.get(id) ?? NONE;
  const parents = items.filter((item) => alive(item) && !CHILD.has(item.kind) && (item.mine || item.state === "open" || item.state === "held"));
  const letters = [];
  const written = [];
  const notes = [];
  const sent = [];
  const upcoming = [];
  const jarWritten = [];
  let jarSince = null;
  for (const item of parents) {
    const kind = kindOf(item);
    if (kind === KIND.letter) (item.mine ? written : letters).push(letterOf(item, markOf(item.id), now));
    else if (kind === KIND.note) {
      if (!item.mine) {
        if (item.state === "open") notes.push(noteOf(item, markOf(item.id)));
      } else (heldAt(item, now) ? upcoming : sent).push(noteOf(item, markOf(item.id)));
    } else if (kind === KIND.jar && item.mine) jarWritten.push(jarWrittenOf(item, markOf(item.id), now));
    else if (kind === KIND.jar && item.state === "open" && !markOf(item.id).mine.openedAt) {
      const since = iso(item.visibleAt ?? item.createdAt);
      if (since && (!jarSince || since < jarSince)) jarSince = since;
    }
  }
  letters.sort(newestFirst("createdAt"));
  written.sort(newestFirst("createdAt"));
  notes.sort(newestFirst("at"));
  sent.sort(newestFirst("at"));
  upcoming.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  jarWritten.sort(newestFirst("createdAt"));
  const unread = notes.filter((note) => !note.openedAt).length + letters.filter((letter) => !letter.locked && !letter.openedAt).length;
  return { letters, written, notes, sent, upcoming, jarWritten, unread, jarSince };
}

/** The item for `id`, with this person's marks applied as if `change` happened (an instant reaction). */
export function withReaction(items = [], parent, reaction, { id = `pending-${parent}` } = {}) {
  const mineNow = items.find((item) => alive(item) && item.mine && item.kind === KIND.reaction && bodyOf(item).parent === parent);
  const rest = items.filter((item) => item !== mineNow);
  if (!reaction) return rest;
  const base = mineNow ?? { id, kind: KIND.reaction, mine: true, state: "open", version: 1, createdAt: Math.floor(Date.now() / 1000), visibleAt: null };
  return [...rest, { ...base, body: { parent, reaction } }];
}

/** The owner's local day (YYYY-MM-DD), for the jar's "today's note". */
export const localDay = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
