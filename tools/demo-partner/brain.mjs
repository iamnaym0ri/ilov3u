// mochi's brain, the pure part: which of the person's actions are new, and what mochi does about each
// one. Fixed lines only: no AI service, nothing sent anywhere but the space. mochi is openly a script and
// says so: in its first message, on its name card, and whenever somebody asks, in any words (lines.mjs).
// Every answer is a list of small "doings" that doings.mjs carries out 2 to 6 seconds later, or later
// still for one that waits for a locked phone (`after`, ms). What mochi answers to what is one table
// (table.mjs), and the tests go through it row by row.
import { comfortFor, usFeeling } from "../../shared/feelings.js";
import { line, topicOf } from "./lines.mjs";
import { LOCK_MS, isCard, tourStep } from "./tour.mjs";

export * from "./lines.mjs";
export { LOCK_MS, isCard };

// ---------- which actions are new ----------

/** Kinds that are never an action of the person's: receipts, settings, game parts, a shrine's pieces (their notice comes too). */
const QUIET = new Set(["read", "opened", "status", "play", "shrine_hero", "shrine_look", "shrine_bio", "song", "location"]);
/** A page kept in the sketchbook: a drawing pin that hangs on no board. */
export const isPage = (item) => item?.kind === "pin" && item.body?.type === "drawing" && !item.body.about && !item.body.ledge && item.body.board === false;
export const isLoveNote = (item) => item?.kind === "chat" && Boolean(item.body?.drawing) && !isCard(item);

/** An action's key: one per item version, one for its unsending, and one for while it's still sealed. */
export const actionKey = (item) => `${item.id}:${item.state === "deleted" ? "deleted" : item.state === "held" ? "held" : (item.version ?? 1)}`;

/**
 * The person's new actions among `items` (the core's, oldest first): theirs only, not quiet, open or held, not yet in
 * `seen`. `woke`: it was sealed until its time, was answered then, and has opened now.
 */
export function newActions(items, seen) {
  const out = [];
  for (const raw of items) {
    // A held letter shows only its teaser's kind until it opens; a held item without one is a jar note or a
    // little note for later: both wait in the same way.
    const item = raw.kind ? raw : { ...raw, kind: raw.teaser?.kind ?? (raw.state === "held" ? "jar" : null) };
    if (item.mine || !item.kind || QUIET.has(item.kind) || item.kind.startsWith("loc")) continue;
    if (item.kind === "pin" && !isPage(item)) continue;
    if (!["open", "held", "deleted", "viewed"].includes(item.state)) continue;
    const key = actionKey(item);
    if (seen.has(key)) continue;
    out.push({ key, item, edited: (item.version ?? 1) > 1 && item.state !== "deleted", unsent: item.state === "deleted", woke: item.state !== "held" && seen.has(`${item.id}:held`) });
  }
  return out;
}

// ---------- what mochi does ----------

/** The parts of a name card somebody sees: the card also changes by itself (what their phone allows), and that's no news. */
const SEEN_ON_CARD = ["name", "picture", "line", "ring", "critter", "stance", "nameLook", "address", "signature"];
export function cardLook(body = {}) {
  let hash = 5381;
  for (const char of JSON.stringify(SEEN_ON_CARD.map((field) => body[field] ?? null))) hash = (hash * 33 + char.codePointAt(0)) >>> 0;
  return hash.toString(36);
}

/** Bubbles that go with a chat world (each world of theme/list.js has its own; the older themes take one that suits). */
export const BUBBLES_FOR = Object.freeze({ lilac: "lovey", white: "cloud", cream: "paper", dark: "gothic", love: "lovey", sky: "cloud", gingham: "gingham", letter: "airmail", crochet: "crochet", linen: "stitched", pressed: "flowers", denim: "buttons", quilt: "stitched", space: "space", cats: "cats", arcade: "arcade", ocean: "ocean", dino: "dino", cassette: "cassette", magic: "magic", forest: "forest", ghosts: "ghosts", bakery: "bakery", berries: "berries", aurora: "aurora" });

/** What looks after a pet back: something else than what was just done. */
const CARE_BACK = { fed: "water", water: "stroked", stroked: "played", played: "stroked" };
const CARE = ["called", "fed", "water", "played", "stroked"];

/**
 * mochi's own preset answers to the question of a day. `BY_KEY`: for questions that have a key (question/BRIEF.md: they're
 * still being written; add a line here when they are); any other gets one that suits every question and says what it is.
 */
export const BY_KEY = Object.freeze({});
export const ANY_ANSWER = Object.freeze([
  "my ready-made answer to everything: somewhere cosy, with snacks and you ♡",
  "i'm a script, so i asked my list of lines. it says: strawberries.",
  "ready-made answer number three: whatever you wrote, but with a blanket ♡",
  "a script has no past, but i'd pick the one with the picnic in it.",
  "my line for this one: the small things, like a good morning message.",
  "i have six answers and this is the nicest: together, and not in a hurry ♡",
]);
export function dayAnswerFor(question, day = "") {
  if (Object.hasOwn(BY_KEY, question)) return BY_KEY[question];
  let sum = 0;
  for (const char of `${question}${day}`) sum += char.charCodeAt(0);
  return ANY_ANSWER[sum % ANY_ANSWER.length];
}

/** mochi's answer to a card of the question game (src/lib/ask.js): a vote or a side by the card's number, else one of the lines above. */
export function askAnswerFor(question) {
  const [set, place] = String(question).split("-");
  const sides = { ml: ["i", "you"], tt: ["a", "b"], wr: ["a", "b"] }[set];
  return sides ? { pick: sides[Number(place) % 2] } : { text: dayAnswerFor(question) };
}

/** The same signal back, as the app sends one: its key and, for one of their own, its name, emoji, sound and colour. */
function sameSignal(body, extra) {
  const named = typeof body.name === "string" && body.name ? Object.fromEntries(["name", "emoji", "sound", "colour"].filter((field) => body[field]).map((field) => [field, body[field]])) : {};
  return { do: "signal", key: body.signal, ...named, ...extra };
}

/**
 * The doings for one action. `ctx`: { counters, mineIds (Set of mochi's item ids), memo (kept with the space), now (ms) }.
 * A doing: { do, ..., after? (ms), must? (never held back by the limits) }; doings.mjs knows them all.
 */
export function answer(action, ctx) {
  const { item } = action;
  const c = ctx.counters;
  const memo = (ctx.memo ??= {});
  const now = ctx.now ?? Date.now();
  const b = item.body ?? {};
  const say = (kind) => ({ do: "chat", text: line(kind, c) });
  const typing = { do: "typing" };
  const heart = { do: "react", parent: item.id, reaction: "heart" };
  // A reaction, a mark or a pin taken back needs no answer; an unsent message or signal gets one.
  if (action.unsent) return item.kind === "chat" || item.kind === "signal" ? [typing, say("unsend")] : [];
  // Something sealed that was answered when it came has opened now: only its mark and a heart, no words.
  if (action.woke) return [...(item.kind === "letter" || item.kind === "note" ? [{ do: "opened", parent: item.id }] : []), heart];
  if (action.edited && item.kind === "chat") return [typing, say("edit")];
  switch (item.kind) {
    case "chat": {
      const read = { do: "read", through: item.id };
      const type = b.type ?? "text";
      if (isCard(item)) return [heart, say("cardBack"), { do: "card", after: LOCK_MS }];
      if (isLoveNote(item)) return [read, heart, { do: "loveNote" }, say("loveNote")];
      if (type === "text") {
        const topic = topicOf(b.text);
        const said = { ...say(topic), ...(topic === "what" || topic === "serious" ? { must: true } : {}) };
        const then = { cardAsked: { do: "card", after: LOCK_MS }, signalAsked: { do: "own", after: LOCK_MS }, letterAsked: { do: "letter" } }[topic];
        return [read, typing, said, ...(then ? [then] : [])];
      }
      if (type === "image") {
        if (item.viewOnce) return [read, { do: "viewed", item: item.id }, typing, say("once")];
        const video = (b.album ?? []).some((a) => a.type === "video");
        return [read, heart, typing, say(video ? "video" : "photo")];
      }
      if (type === "voice") return [read, { do: "voice" }, say("voice")];
      if (type === "sticker") return [read, heart, say("sticker")];
      if (type === "gif") return [read, typing, say("gif")];
      if (type === "song") return [read, heart, say("song")];
      return [read, typing, say("general")];
    }
    case "signal": {
      const key = typeof b.signal === "string" ? b.signal : "thinking";
      // Their answer to one of mochi's signals ends the exchange with a heart, never a loop.
      if ([b.answering, b.answers].some((id) => id && ctx.mineIds?.has(id))) return [heart];
      return [{ do: "read", through: item.id }, sameSignal({ ...b, signal: key }, { answers: key, answering: item.id })];
    }
    case "signal_kind":
      // A signal they designed: the first one of it comes from mochi, in its own colour.
      return action.edited ? [] : [sameSignal({ ...b, signal: item.id })];
    case "reaction":
      // Their reaction on one of mochi's things: the same one back on it.
      return b.parent && b.reaction ? [{ do: "react", parent: b.parent, reaction: b.reaction }] : [];
    case "mood": {
      memo.moodAt = now;
      const comfort = comfortFor(b.feeling);
      if (comfort) return [{ do: "comfort", comfort: comfort.key }, say("hug")];
      return [typing, say(usFeeling(b.feeling)?.group === "bright" ? "happy" : "neutral")];
    }
    case "feeling_note":
      // The app sends it a minute after the feeling itself, which was answered already.
      return now - (memo.moodAt ?? 0) < 10 * 60_000 ? [] : [typing, say("neutral")];
    case "letter":
      if (item.state === "held") return [say("letterLater")];
      return [{ do: "opened", parent: item.id }, heart, { do: "letter" }, say("letter")];
    case "note":
      return [{ do: "opened", parent: item.id }, heart, { do: "note" }, say("note")];
    case "jar":
      return [...(item.state === "held" ? [] : [heart]), { do: "jar" }, say("jar")];
    case "shrine_notice": {
      if (b.type === "coupon") return [typing, say("coupon")];
      const n = c.shrine ?? 0;
      return [{ do: n % 2 ? "flower" : "candle" }, say("shrine")];
    }
    case "pin":
      // A page in the sketchbook: a heart and a little note on it, and once a page of mochi's own beside it.
      if (action.edited) return [];
      return [heart, { do: "comment", parent: item.id, text: line("page", c) }, ...(memo.paged ? [] : [{ do: "page" }])];
    case "together":
      return b.cleared ? [] : [typing, say("together")];
    case "meeting":
      return b.cleared ? [] : [typing, say("meeting")];
    case "milestone":
      return action.edited ? [] : [...(memo.day ? [] : [{ do: "day" }]), say("ownDay")];
    case "us_title":
      return b.cleared ? [] : [typing, say("usTitle")];
    case "distance":
      // It's written again whenever their weather changes: only the switch itself is news.
      if (memo.distance === Boolean(b.on)) return [];
      memo.distance = Boolean(b.on);
      return b.on ? [{ do: "distance" }, say("distance")] : [{ do: "distanceOff" }, say("distanceOff")];
    case "screen_wish":
      return [{ do: "wallpaper" }, say("wallpaper")];
    case "screen":
      return action.edited ? [] : [typing, say("screen")];
    case "look": {
      const theme = b.theme ?? "lilac";
      const same = memo.theme === theme;
      memo.theme = theme;
      return [...(same ? [] : [{ do: "bubbles", bubble: BUBBLES_FOR[theme] ?? "lovey" }]), say("look")];
    }
    case "profile": {
      const look = cardLook(b);
      const before = memo.card;
      memo.card = look;
      return before === undefined || before === look ? [] : [say("profileNew")];
    }
    case "memory":
      return [heart0(b.parent), ...(memo.kept || !memo.firstChat ? [] : [{ do: "keep", parent: memo.firstChat }]), say("memory")].filter(Boolean);
    case "comment":
      return [say("comment")];
    case "media":
      // A media item is the file under something else, answered there; on its own it's an emoji the two of them made,
      // and mochi uses it straight away.
      if (b.for === "emoji" && typeof b.name === "string") return [typing, { do: "chat", text: `${line("emoji", c)} :${b.name}:`, emoji: { [b.name]: item.id } }];
      return [];
    // Round 7's, for when the features are out (README.md "when the feature is out"):
    case "pet":
      return [{ do: "care", pet: item.id, act: "stroked" }, say("pet")];
    case "pet_care": {
      const before = memo.care ?? {};
      memo.care = Object.fromEntries(CARE.map((act) => [act, Number(b[act]) || 0]));
      const did = CARE.find((act) => memo.care[act] > (before[act] ?? 0));
      // It ran off and one of them called: it only comes home when both do.
      if (did === "called") return [{ do: "care", pet: b.pet, act: "called" }];
      if (!did || now - (memo.careAt ?? 0) < AGAIN_MS) return [];
      memo.careAt = now;
      return [{ do: "care", pet: b.pet, act: CARE_BACK[did] }];
    }
    case "day_answer":
      return action.edited || memo.answered === b.day ? [] : [{ do: "dayAnswer", day: b.day, question: b.question }];
    case "ask":
      // (One put away, talked about or changed needs no answer, and a bell only says how many there were.)
      return action.edited || !b.question || b.pick === "skip" || b.pick === "said" ? [] : [{ do: "askAnswer", question: b.question }];
    case "streak_fix":
      return [say("streakFix")];
    default:
      // Something newer than this script: a warm general line rather than nothing.
      return action.edited ? [] : [say("general")];
  }
}
const heart0 = (parent) => (parent ? { do: "react", parent, reaction: "heart" } : null);

/**
 * What mochi does about one action, the tour's part in it: when it was one of the five things to try, the line it would
 * have said becomes the tour's ("that worked ♡ next you could …"), so there's one message, never two.
 */
export function plan(action, ctx) {
  const doings = answer(action, ctx);
  const step = tourStep(action, ctx);
  if (!step) return doings;
  if (doings.some((d) => d.must)) return doings; // ("are you real?" is always answered first)
  step.take();
  // What comes back in ten seconds, for the locked phone, comes instead of at once.
  const kept = doings.filter((d) => d.do !== "chat" && d.do !== "typing" && !(step.later && (d.do === step.later.do || (step.later.do === "own" && d.do === "signal"))));
  return [...kept, { do: "typing" }, { do: "chat", text: step.text, must: true }, ...(step.later ? [step.later] : [])];
}

// ---------- the gentle limits ----------

/** What counts as an answer mochi writes or sends; receipts, reactions and its own settings don't. */
const ANSWERS = new Set(["chat", "letter", "note", "jar", "voice", "signal", "comfort", "own", "candle", "flower", "card", "loveNote"]);
/** Kept whatever the limits say: receipts, and what follows theirs. */
const ALWAYS = new Set(["read", "viewed", "opened", "distance", "distanceOff", "bubbles", "wallpaper", "dayAnswer", "askAnswer", "care"]);
/** What a heart can go on (an unsent message or a changed chat look has nothing to heart). */
const HEARTABLE = new Set(["chat", "signal", "letter", "note", "jar", "comment", "mood"]);
export const AGAIN_MS = 60_000;
/** Sooner again: a card (somebody may have missed the first one landing) and the same signal. */
const AGAIN_SOONER = 15_000;
export const WRITE_GAP_MS = 3_000;
export const WRITTEN_PER_LOOK = 3;

/**
 * "The same kind of thing" for the minute's rule; a typed message is talk, never the same again, and every signal is its own.
 * An edited message is an edit; any other edited thing is its own kind again (the app writes a jar note or a new chat look
 * and fills it in a moment later: one thing, answered once).
 */
export function kindOf(action) {
  const { item } = action;
  if (action.unsent) return "unsend";
  if (action.edited && item.kind === "chat") return "edit";
  if (isCard(item)) return "card";
  if (isLoveNote(item)) return "love-note";
  if (item.kind === "chat") {
    const type = item.body?.type ?? "text";
    return type === "text" ? null : `chat:${type}`;
  }
  if (item.kind === "signal") return `signal:${item.body?.signal}`;
  return item.kind ?? null;
}

const msOf = (at) => (at > 1e12 ? at : at * 1000);

/**
 * One action's doings under the gentle limits: the same kind of thing again within a minute, a written answer within 3
 * seconds (their clock) of the last one, or past 3 written answers in one look (a flood, or a pile after a restart), gets a
 * heart instead, or nothing. So there's never a queue that goes on answering for minutes. What `must` be said (a step of
 * the tour, "i'm a script") always is. `memo` is kept with the space; `look` ({ written }) is this look's own count.
 * Returns { doings, held: null | "again" | "flood" }.
 */
export function gentle(action, doings, memo, look = { written: 0 }) {
  if (!doings.some((d) => ANSWERS.has(d.do))) return { doings, held: null };
  // When it happened: an edit or an unsend keeps its message's first time, so its own counts.
  const at = msOf(action.item.updatedAt ?? action.item.createdAt ?? 0);
  const kind = kindOf(action);
  memo.kindAt ??= {};
  const wait = kind === "card" || kind?.startsWith("signal:") ? AGAIN_SOONER : AGAIN_MS;
  const again = kind !== null && Math.abs(at - (memo.kindAt[kind] ?? -Infinity)) < wait;
  const flood = Math.abs(at - (memo.writtenFor ?? -Infinity)) < WRITE_GAP_MS || look.written >= WRITTEN_PER_LOOK;
  if (doings.some((d) => d.must) || (!again && !flood)) {
    if (kind !== null) memo.kindAt[kind] = at;
    memo.writtenFor = at;
    look.written += 1;
    return { doings, held: null };
  }
  const kept = doings.filter((d) => ALWAYS.has(d.do) || (d.do === "react" && !action.edited));
  const hearted = kept.some((d) => d.do === "react" && d.parent === action.item.id);
  // A newer version of something just answered needs no second heart.
  const canHeart = HEARTABLE.has(action.item.kind) && action.item.state !== "held" && !action.unsent && !action.edited;
  return { doings: hearted || !canHeart ? kept : [...kept, { do: "react", parent: action.item.id, reaction: "heart" }], held: again ? "again" : "flood" };
}

/** A new day's first message from them, while the streak goes on: said instead of the usual line, never beside it. */
export const streakLine = (counters) => line("streak", counters);
