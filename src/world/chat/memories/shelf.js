// Our memories as a story (round 7): which rows there are, on which day, and what the filter leaves. Pure: no React, no core.
// One kept thing is one row, always: two things kept never share one, however alike they are.
import { dayKey } from "../when.js";

/** Which shelf a memory sits on. */
export function shelfOf(memory) {
  if (memory.kind === "question") return "questions";
  if (memory.kind !== "message") return "letters";
  const kind = memory.snapshot.kind;
  if (kind === "image" || kind === "gif" || kind === "sticker") return "pictures";
  if (kind === "voice") return "voice";
  return "messages";
}

/** Every kept picture of a saved message (what's kept of an album, a single photo, a GIF or a sticker). */
export function picturesOf(memory) {
  const s = memory.snapshot ?? {};
  if (s.locked || !s.media) return [];
  if (Array.isArray(s.media.items)) return s.media.items.filter((item) => !memory.parts || memory.parts.includes(item.part)).map((item) => ({ ...item, type: item.type ?? "image" }));
  if (s.kind === "gif") return [{ type: "gif", ...s.media }];
  if (s.kind === "sticker") return [{ type: "sticker", ...s.media }];
  return [{ type: "image", ...s.media }];
}

/** What a memory is on the grid: "photo", "video", "voice", "question" (with both answers) or "words" (a message, a letter, a note). */
export function sortOf(memory) {
  const shelf = shelfOf(memory);
  if (shelf === "voice") return "voice";
  if (shelf === "questions") return "question";
  if (shelf !== "pictures") return "words";
  return picturesOf(memory)[0]?.type === "video" ? "video" : "photo";
}

/** Every kept picture and film on its own, the newest first, a bundle in the order it was sent: [{ key, memory, item, part, kind: "photo" | "video" }]. */
export const piecesOf = (memories) =>
  memories
    .filter((memory) => shelfOf(memory) === "pictures")
    .flatMap((memory) => picturesOf(memory).map((item) => ({ key: `${memory.parent}:${item.part ?? 0}`, memory, item, part: memory.of ? item.part : null, kind: item.type === "video" ? "video" : "photo" })));

/**
 * What's kept of a question: `{ at, set, day?, question: { key, set, words | a, b }, mine, theirs, same }`, from a card of the question game
 * (lib/ask.js) or from a day of the daily question (`set: "day"`, lib/question.js bookOf; `words(key)` gives its words). Null while it isn't
 * open, or when this phone doesn't have the question yet. `at`: when the second of them answered.
 */
export function questionSnapshot(card, words = null) {
  if (!card?.open) return null;
  const said = ({ id: _id, hearted: _hearted, ...answer }) => answer; // eslint-disable-line no-unused-vars
  const question = card.day ? { key: card.question, set: "day", words: words?.(card.question) } : card.question;
  if (!question || !(question.words || question.a)) return null;
  const at = Math.max(card.mine.at, card.theirs.at);
  return { at: new Date(at * 1000).toISOString(), set: question.set, ...(card.day ? { day: card.day } : {}), question, mine: said(card.mine), theirs: said(card.theirs), same: card.same ?? null };
}

/** When it happened: the moment it was said or written, not when it was kept. */
export const atOf = (memory) => memory.snapshot?.at ?? memory.createdAt;

// ---------- in pages (round 12) ----------

/** What's kept (lib/kept.js keptMap), the last kept first: [[id, record]]. */
export const inOrder = (kept) => [...kept].filter(([, record]) => record.newest).sort(([, a], [, b]) => (b.newest.createdAt ?? 0) - (a.newest.createdAt ?? 0) || (b.newest.place ?? 0) - (a.newest.place ?? 0));

const markOf = ([parent, { newest }]) => ({ parent, at: newest.createdAt ?? 0, place: newest.place ?? 0 });
/** Does this one come after the mark? (By when it was kept, so a mark holds although the memory it was made from is gone.) */
const isAfter = (record, mark) => {
  const { at, place } = markOf(record);
  return at < mark.at || (at === mark.at && place < mark.place);
};
/**
 * One page of them: those after the mark `after`, up to the mark `through` (read again) or `size` of them. { records, through: the mark of
 * the last one, left: how many come later, until: when the next one was kept }.
 */
export function pageOf(order, { after = null, through = null, size }) {
  const rest = after ? order.filter((record) => isAfter(record, after)) : order;
  const over = through ? rest.findIndex((record) => isAfter(record, through)) : size;
  const count = over < 0 ? rest.length : Math.min(over, rest.length);
  const records = rest.slice(0, count);
  return { records, through: through ?? (records.length ? markOf(records.at(-1)) : after), left: rest.length - count, until: rest[count]?.[1].newest.createdAt ?? null };
}
/**
 * The rows nothing can come between any more: what isn't here yet was kept before `until`, so it also happened before. `old`: the oldest
 * first; then only everything together will do.
 */
export const settled = (rows, until, old = false) => (until === null ? rows : old ? [] : rows.filter((row) => row.at > until));

// ---------- the filter ----------

export const NO_FILTER = { order: "new", from: "both", by: "both", when: "any", bundles: false };
/** What's on: the keys that aren't as they were. */
export const filterOn = (filter) => Object.keys(NO_FILTER).filter((key) => filter[key] !== NO_FILTER[key]);

const DAY = 86_400_000;
/** The Monday of the week `day` (YYYY-MM-DD) is in, as the app counts weeks everywhere. */
export function mondayOf(day) {
  const noon = Date.parse(`${day}T12:00:00Z`);
  return new Date(noon - ((new Date(noon).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}

/** Does this one stay? `me`: this person's id; `today`: YYYY-MM-DD on this phone. */
export function passes(memory, filter, { me, today }) {
  // (A question is from both of them.)
  if (filter.from !== "both" && shelfOf(memory) !== "questions" && (memory.snapshot?.sender === me) !== (filter.from === "me")) return false;
  if (filter.by !== "both") {
    const by = memory.keptBy ?? [memory.savedBy];
    if (!by.some((id) => (id === me) === (filter.by === "me"))) return false;
  }
  if (filter.bundles && !(shelfOf(memory) === "pictures" && picturesOf(memory).length > 1)) return false;
  if (filter.when === "any") return true;
  const day = dayKey(atOf(memory));
  if (filter.when === "week") return day >= mondayOf(today);
  return day.slice(0, 7) === (filter.when === "month" ? today.slice(0, 7) : filter.when);
}

/** The months that have something, the newest first: ["2026-12", …]. */
export const monthsOf = (memories) => [...new Set(memories.map((memory) => dayKey(atOf(memory)).slice(0, 7)))].sort().reverse();

// ---------- the rows and their days ----------

/**
 * The rows of one tab, in the story's order: [{ key, day, memory, kind: "pictures" | "voice" | "words" | "question", photos, films }]. A
 * bundle that has photos and films shows on both of their tabs, with only that kind.
 */
export function rowsOf(memories, tab, filter = NO_FILTER, who = {}) {
  const way = filter.order === "old" ? -1 : 1;
  const rows = [];
  for (const memory of memories) {
    if (!passes(memory, filter, who)) continue;
    const base = { key: memory.parent, day: dayKey(atOf(memory)), at: String(atOf(memory)), memory, photos: [], films: [] };
    if (shelfOf(memory) === "pictures") {
      const pieces = piecesOf([memory]);
      const photos = tab === "all" || tab === "photo" ? pieces.filter((piece) => piece.kind === "photo") : [];
      const films = tab === "all" || tab === "video" ? pieces.filter((piece) => piece.kind === "video") : [];
      if (photos.length || films.length) rows.push({ ...base, kind: "pictures", photos, films });
    } else {
      const kind = sortOf(memory);
      if (tab === "all" || tab === kind) rows.push({ ...base, kind });
    }
  }
  return rows.sort((a, b) => way * (b.at.localeCompare(a.at) || b.key.localeCompare(a.key)));
}

/** The same rows, a cluster per day: [{ day, rows }]. */
export function daysOf(rows) {
  const days = [];
  for (const row of rows) {
    if (days.at(-1)?.day !== row.day) days.push({ day: row.day, rows: [] });
    days.at(-1).rows.push(row);
  }
  return days;
}

const words = (day, options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(`${day}T12:00:00Z`)).toLowerCase();
/** A day's name and the smaller word beside it: ["yesterday", "28 december"], ["friday", "25 december"], ["20 december", "sunday"]. */
export function dayWords(day, today) {
  const ago = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${day}T12:00:00Z`)) / DAY);
  const date = words(day, { day: "numeric", month: "long", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) });
  const weekday = words(day, { weekday: "long" });
  if (ago <= 0) return ["today", date];
  if (ago === 1) return ["yesterday", date];
  return ago < 7 ? [weekday, date] : [date, weekday];
}
/** "november", with its year when it isn't this one. */
export const monthWords = (month, today) => words(`${month}-15`, { month: "long", ...(month.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) });
