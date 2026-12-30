// What the report screen calls each item a person can pick (src/world/me/AccountScreens.jsx).
// The core hands an item's sealed files over as `files` (CorePlugin.item); a photo or video says so
// even when its message has no words (phase 6a: it showed as its kind, "chat").

/**
 * lists/100 A6 (the legal audit's gap 4): what a person would report, and only that: messages (with
 * their photos, videos and voice notes), notes, letters, jar notes, shrine pins, songs and comments.
 * Reactions, read marks, moods and game pieces never crowd them out of the list.
 */
export const REPORTABLE_KINDS = Object.freeze(["chat", "note", "letter", "jar", "pin", "song", "comment", "shrine_bio", "shrine_hero"]);
/** How many the report screen shows at first, and how many more each time the end comes into view. */
export const REPORT_PAGE = 30;
/** The most items a report names (routes/safety.js) and the most files it carries (lib/reports.js). */
export const REPORT_ITEMS_MAX = 50;
export const REPORT_FILES_MAX = 20;

/**
 * The partner's items a report can pick, newest first: open, theirs, of a reportable kind. `keep`:
 * an id that must be there (the message the report was opened from), wherever it falls.
 */
export function reportableItems(items = [], { keep = null } = {}) {
  return items
    .filter((item) => !item.mine && item.state === "open" && REPORTABLE_KINDS.includes(item.kind))
    .sort((a, b) => b.createdAt - a.createdAt || (b.id === keep) - (a.id === keep));
}

/**
 * Request 409: the couple-made emoji the picked messages use go with them (their pictures, as a
 * photo would), named after the picked items, at most REPORT_ITEMS_MAX in all.
 */
export function withTheirEmoji(pickedIds, items = []) {
  const byId = new Map(items.map((item) => [item.id, item]));
  const out = [...pickedIds];
  for (const id of pickedIds) {
    const map = byId.get(id)?.body?.emoji;
    if (!map || typeof map !== "object") continue;
    for (const emojiId of Object.values(map)) if (typeof emojiId === "string" && !out.includes(emojiId)) out.push(emojiId);
  }
  return out.slice(0, REPORT_ITEMS_MAX);
}

/** What an item without words of its own is called. */
const KIND_WORDS = Object.freeze({
  chat: "a message",
  note: "a little note",
  letter: "a letter",
  jar: "a note from the jar",
  pin: "something on a shrine",
  song: "a song",
  comment: "a comment",
  shrine_bio: "the words at the top of a shrine",
  shrine_hero: "the picture at the top of a shrine",
});

/** The line the report screen shows for an item: its words, "a photo or video", or what it is. */
export function reportItemLabel(item) {
  const body = item?.body ?? {};
  const text = typeof body.text === "string" ? body.text : typeof body.body === "string" ? body.body : typeof body.name === "string" ? body.name : typeof body.title === "string" ? body.title : "";
  if (text) return text.slice(0, 80);
  if (item?.files?.length) return "a photo or video";
  return KIND_WORDS[item?.kind] ?? "an item";
}

/**
 * What a report carries, line by line, for the screen's "what's sent" list (phase 6b): the person
 * reporting (their account goes with it), who they report, the reason, the picked items with their
 * keys (photos and videos sealed again on the phone) and the note. Nothing goes until they tap send.
 */
export function reportSummary({ reasonLabel = null, picked = 0, note = "", myName = null, partnerName = null } = {}) {
  const lines = [
    `you, as the person reporting${myName ? ` (${myName})` : ""}: your account goes with it`,
    `who you’re reporting: ${partnerName || "your partner"}’s account`,
    `what happened: ${reasonLabel ?? "pick one above"}`,
    picked ? `${picked} picked ${picked === 1 ? "item" : "items"}, each with its key; photos and videos sealed again on this phone` : "no messages, photos or letters picked",
  ];
  if (String(note ?? "").trim()) lines.push("your note");
  return lines;
}
