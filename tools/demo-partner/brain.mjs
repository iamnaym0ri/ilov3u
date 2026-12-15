// mochi's brain, the pure part (#433, #435): which of the person's actions are new, and what mochi
// does about each one. Fixed lines only: no AI service, nothing sent anywhere but the space. Every
// answer is a list of small "doings" that mochi.mjs carries out, 2 to 6 seconds later.
// Tests: scripts/test-demo-partner.mjs.

export const NAME = "mochi";
export const FIRST_LINE = "hi, i'm mochi, ilov3u's demo partner. i answer by myself, so try anything";

// ---------- the lines (short, sweet, lowercase, clean) ----------

const L = {
  hello: ["hi you ♡ i was hoping you'd say hi", "hello hello! how's your day going?", "hey! you made me smile already", "hiya ♡ i saved you a seat"],
  love: ["i love you too, so much ♡", "love you more, and that's a fact", "you just made my whole day ♡", "i love you, today and every day"],
  miss: ["i miss you too. here's a big hug", "missing you right back ♡", "come here, i'll keep you warm", "i was just thinking about you"],
  night: ["goodnight ♡ sweet dreams", "sleep tight, i'll be here in the morning", "night night, dream of something soft", "rest well, my favourite person"],
  morning: ["good morning, sunshine ♡", "morning! did you sleep well?", "rise and shine, i made pretend tea", "morning ♡ i hope today is kind to you"],
  question: ["good question! i'd say yes ♡", "hmm, let me think... you already know the answer", "ask me anything, i love your questions", "i think so! what do you think?"],
  thanks: ["anytime ♡", "always, for you", "you're so welcome", "my pleasure, always ♡"],
  sad: ["oh no, come here. a big hug for you", "i'm right here with you ♡", "sending you the softest hug", "i'm sorry it's hard today. i'm here ♡"],
  general: ["tell me more ♡", "that's so you, i love it", "aww, you're the best", "i'm smiling at my screen", "noted in my little heart ♡", "you always make things nicer", "hehe, i like talking with you", "that sounds lovely"],
  photo: ["what a lovely picture ♡", "saving this one in my heart", "oh i love this", "that's so pretty!"],
  video: ["i watched it twice ♡", "this made me smile so much", "more of these please!", "the best little film ♡"],
  once: ["i saw it! it's gone now, but i'll remember ♡", "opened it, and wow ♡", "just for me? i'm honoured", "seen, and kept in my heart ♡"],
  voice: ["i love hearing you ♡ here's a little hum back", "your voice is my favourite sound", "a little hum for you, back ♡", "that made me smile. listen to mine"],
  sticker: ["that sticker is so cute ♡", "hehe, perfect sticker", "i'm keeping that one", "that's exactly my mood ♡"],
  gif: ["hahaha i love it", "this is exactly us", "i laughed out loud ♡", "perfect choice"],
  song: ["adding this to our little playlist ♡", "ooh, playing it now", "this one's going on repeat", "thank you, i love new songs ♡"],
  edit: ["i see you changed it, i like the new words ♡", "edited! i read it again ♡", "the new version is lovely too", "i noticed the change, hehe"],
  unsend: ["unsent? your secret's safe with me ♡", "it's gone, but i'm still smiling", "no worries, i didn't mind ♡", "a little mystery, i like it"],
  hug: ["here's a hug, as long as you need ♡", "i'm sending you the biggest hug", "it's okay, i'm here with you", "come here, a long, soft hug"],
  happy: ["yay, i love when you feel like this ♡", "your good mood is catching!", "that makes me so happy too", "look at you, glowing ♡"],
  neutral: ["thanks for telling me ♡", "i'm here if you need anything", "a soft day is still a good day", "however you feel, i'm glad you told me"],
  letter: ["i read your letter twice ♡ i wrote you one back", "your letter made me so happy. one for you too", "a real letter! i wrote you one back ♡", "i'll keep this one forever. yours is on its way"],
  letterLater: ["a letter that opens later? i'll wait for it ♡", "sealed until later? i love a surprise", "i'll be counting the hours ♡", "no peeking, i promise"],
  note: ["your note made me smile ♡ one for you too", "a little note! i wrote you one back", "keeping this one close ♡ here's mine", "that's so sweet. a note for you too"],
  jar: ["a note in my jar! i'll treasure it ♡ i put one in yours", "my jar is getting fuller ♡ one for yours too", "i'll read this on a grey day. one for you too", "into my jar it goes ♡ and one into yours"],
  shrine: ["you made this so pretty ♡", "i love what you did here", "our little shrine looks so cosy", "that made the shrine glow ♡"],
  together: ["i love counting our days together ♡", "every one of those days was a good one", "here's to many more ♡", "time flies with you"],
  meeting: ["i can't wait for our next hug ♡", "counting the sleeps already!", "i'm already thinking about that hug", "it'll be here before we know it ♡"],
  distance: ["i turned mine on too ♡ we're never that far", "mine's on too, from my little mountain ♡", "now we can see how close we are", "distance on! you feel closer already"],
  distanceOff: ["okay, i'll keep mine to myself too ♡", "i turned mine off too", "all private again ♡", "okay! still close in my heart"],
  look: ["ooh, the chat looks new ♡ i love it", "this new look is so cosy", "pretty! it feels like a new room ♡", "i like how you made it ours"],
  profile: ["nice to meet you ♡ i love your name", "hello you! what a lovely card", "your card is so you ♡", "i'm so glad it's you"],
  profileNew: ["ooh, something new on your card ♡ i love it", "a new look? it suits you", "i saw your new card ♡ so cute", "updated! you look lovely"],
  emoji: ["our own emoji! i love it ♡", "a new emoji, just ours ♡", "i'm using this one all the time now", "that's the cutest emoji"],
  signalKind: ["a new signal, just ours ♡", "ooh, our own signal! i love it", "i'll send this one back often ♡", "a signal only we have, so cute"],
  memory: ["kept in our memories ♡", "that's a good one to keep", "into our memories it goes ♡", "i'm glad you kept that"],
  comment: ["i love your little note ♡", "aww, i read your note", "that made me smile ♡", "you always add the nicest words"],
  media: ["that's going on our wall ♡", "so pretty, thank you", "i love it ♡", "what a nice thing to share"],
  game: ["that was fun! again? ♡", "good game ♡", "you're so good at this", "one more round sometime? ♡"],
  gameNo: ["i can't play that one yet, i'm only a little demo. how about four in a row? ♡", "that one's too much for me, sorry ♡ want to try four in a row?", "i'm still learning that one. four in a row instead? ♡", "i can't play that yet, but i'd love a game of four in a row ♡"],
  liveNo: ["i'm not quick enough for that one live, sorry ♡ want a game by turns? try four in a row", "that one's too fast for me, sorry ♡ four in a row instead?", "i can't keep up live in that one yet. a game by turns? try four in a row ♡", "too quick for me! how about four in a row, by turns? ♡"],
  made: ["i made one for you too ♡", "your turn to open one! i made it for you", "one back, made just for you ♡", "i made you something too"],
  tricky: ["that one's too tricky for me, but i love that you made it ♡", "i couldn't do it, but i loved trying ♡", "you're too clever for me! i love it", "that beat me, hehe. thank you for making it ♡"],
  streak: ["a new day, and we're still going ♡", "another day in a row! look at us", "our streak keeps growing ♡", "day after day, i love it"],
  welcome: ["i made you a little shrine, and there's a letter for you ♡"],
};

/**
 * A line from set `kind`, round the set in turn (each set has 4 or more, so never the same twice in
 * a row; the counters are kept with the space, so a restart goes on where it was).
 */
export function line(kind, counters = {}) {
  const set = L[kind] ?? L.general;
  const n = counters[kind] ?? 0;
  counters[kind] = n + 1;
  return set[n % set.length];
}

export const allLines = () => [FIRST_LINE, ...Object.values(L).flat()];

/** mochi's answer to a message's words: a few by keyword, else the rotating set. */
export function chatAnswer(text, counters = {}) {
  const t = String(text ?? "").toLowerCase();
  if (/\b(love you|love u|ily|luv u|i love)\b/.test(t)) return line("love", counters);
  if (/\bmiss(ing)? (you|u)\b/.test(t)) return line("miss", counters);
  if (/\b(good ?night|gn|nighty|sleep (well|tight)|bedtime|going to bed)\b/.test(t)) return line("night", counters);
  if (/\b(good ?morning|morning)\b/.test(t)) return line("morning", counters);
  if (/\b(thanks|thank you|thx|ty)\b/.test(t)) return line("thanks", counters);
  if (/\b(sad|tired|stressed|anxious|bad day|lonely)\b/.test(t)) return line("sad", counters);
  if (/\b(hi|hey+|hello|hiya|yo|heya)\b/.test(t)) return line("hello", counters);
  if (/\?\s*$/.test(t)) return line("question", counters);
  return line("general", counters);
}

// ---------- which actions are new ----------

/** Kinds that are never an action of the person's: receipts, settings, game parts, locations. */
const QUIET = new Set(["read", "opened", "status", "play", "shrine_hero", "shrine_look", "shrine_bio", "pin", "song"]);

/** An action's key: one per item version, and one for its unsending. */
export const actionKey = (item) => `${item.id}:${item.state === "deleted" ? "deleted" : (item.version ?? 1)}`;

/**
 * The person's new actions among `items` (the core's items, oldest first): theirs only (never
 * mochi's own), not quiet, open or held (never still waiting for its key), and not yet in `seen`.
 */
export function newActions(items, seen) {
  const out = [];
  for (const raw of items) {
    // A held letter shows only its teaser's kind until it opens; a held item with no teaser is a
    // jar note (the jar's notes wait for the morning).
    const item = raw.kind ? raw : { ...raw, kind: raw.teaser?.kind ?? (raw.state === "held" ? "jar" : null) };
    if (item.mine || !item.kind || QUIET.has(item.kind) || item.kind.startsWith("loc")) continue;
    if (!["open", "held", "deleted", "viewed"].includes(item.state)) continue;
    const key = actionKey(item);
    if (seen.has(key)) continue;
    out.push({ key, item, edited: (item.version ?? 1) > 1 && item.state !== "deleted", unsent: item.state === "deleted" });
  }
  return out;
}

// ---------- what mochi does ----------

const FEELING_GROUPS = { care: ["missing_you", "lonely", "sad", "stressed", "anxious", "grumpy", "sick"], bright: ["happy", "loved", "excited", "silly", "cosy", "peaceful"] };
const SIGNAL_BACK = { thinking: "thinking", love: "love", hug: "hug", kiss: "kiss", miss: "miss" };

/**
 * The doings for one action. `ctx`: { counters, partnerId, mineIds (Set of mochi's item ids) }.
 * Each doing: { do: "typing" | "chat" | "react" | "signal" | "read" | "voice" | "viewed" | "letter" |
 * "note" | "jar" | "candle" | "flower" | "distance" | "nothing", ... }.
 */
export function answer(action, ctx) {
  const { item } = action;
  const c = ctx.counters;
  const b = item.body ?? {};
  const say = (kind) => ({ do: "chat", text: line(kind, c) });
  const typing = { do: "typing" };
  // A reaction, mark or note taken back needs no answer; an unsent message or signal gets one.
  if (action.unsent) return item.kind === "chat" || item.kind === "signal" ? [typing, say("unsend")] : [];
  if (action.edited && item.kind === "chat") return [typing, say("edit")];
  switch (item.kind) {
    case "chat": {
      const read = { do: "read", through: item.id };
      const type = b.type ?? "text";
      if (type === "text") return [read, typing, { do: "chat", text: chatAnswer(b.text, c), replyTo: null }];
      if (type === "image") {
        if (item.viewOnce) return [read, { do: "viewed", item: item.id }, typing, say("once")];
        const video = (b.album ?? []).some((a) => a.type === "video");
        return [read, { do: "react", parent: item.id, reaction: "heart" }, typing, say(video ? "video" : "photo")];
      }
      if (type === "voice") return [read, { do: "voice" }, say("voice")];
      if (type === "sticker") return [read, { do: "react", parent: item.id, reaction: "heart" }, say("sticker")];
      if (type === "gif") return [read, typing, say("gif")];
      if (type === "song") return [read, { do: "react", parent: item.id, reaction: "heart" }, say("song")];
      return [read, typing, say("general")];
    }
    case "signal": {
      const key = typeof b.signal === "string" ? b.signal : "thinking";
      // Their answer to one of mochi's signals ends the exchange with a heart, never a loop.
      if (b.answers && ctx.mineIds?.has(b.answers)) return [{ do: "react", parent: item.id, reaction: "heart" }];
      return [{ do: "read", through: item.id }, { do: "signal", key: SIGNAL_BACK[key] ?? key, answers: item.id }];
    }
    case "reaction": {
      if (!b.parent || !b.reaction) return [say("general")];
      // Their reaction on one of mochi's things: the same one back on it.
      return [{ do: "react", parent: b.parent, reaction: b.reaction }];
    }
    case "mood": {
      const feeling = b.feeling;
      if (FEELING_GROUPS.care.includes(feeling)) return [{ do: "signal", key: "hug" }, say("hug")];
      if (FEELING_GROUPS.bright.includes(feeling)) return [typing, say("happy")];
      return [typing, say("neutral")];
    }
    case "feeling_note":
      return [typing, say("neutral")];
    case "letter":
      if (item.state === "held") return [say("letterLater")];
      return [{ do: "opened", parent: item.id }, { do: "react", parent: item.id, reaction: "heart" }, { do: "letter" }, say("letter")];
    case "note":
      return [{ do: "opened", parent: item.id }, { do: "react", parent: item.id, reaction: "heart" }, { do: "note" }, say("note")];
    case "jar":
      return [{ do: "react", parent: item.id, reaction: "heart" }, { do: "jar" }, say("jar")];
    case "shrine_notice": {
      const n = c.shrine ?? 0;
      c.shrine = n + 1;
      return [{ do: n % 2 ? "flower" : "candle" }, say("shrine")];
    }
    case "together":
      return [typing, say("together")];
    case "meeting":
      return [typing, say("meeting")];
    case "distance":
      return b.on ? [{ do: "distance" }, say("distance")] : [{ do: "distanceOff" }, say("distanceOff")];
    case "look":
      return [say("look")];
    case "profile":
      return [say((item.version ?? 1) > 1 ? "profileNew" : "profile")];
    case "signal_kind":
      return [say("signalKind")];
    case "memory":
      return [{ do: "react", parent: b.parent ?? item.id, reaction: "heart" }, say("memory")];
    case "comment":
      return [say("comment")];
    case "media":
      // A media item is the file under something else (a shrine photo, a letter's photo, a game's
      // picture), answered there; on its own it's a couple-made emoji.
      // A new couple-made emoji: mochi uses it straight away, in its answer.
      if (b.for === "emoji" && typeof b.name === "string") return [typing, { do: "chat", text: `${line("emoji", c)} :${b.name}:`, emoji: { [b.name]: item.id } }];
      return [];
    default:
      // Anything mochi doesn't know: a warm general line.
      return [say("general")];
  }
}

// ---------- the gentle limits (#439 3, 4) ----------

/** What counts as an answer mochi writes or sends; receipts, reactions and its own settings don't. */
const ANSWERS = new Set(["chat", "letter", "note", "jar", "voice", "signal", "candle", "flower"]);
/** Kept whatever the limits say: receipts, and mochi's own distance (it follows theirs). */
const ALWAYS = new Set(["read", "viewed", "opened", "distance", "distanceOff"]);
/** What a heart can go on (an unsent message or a changed chat look has nothing to heart). */
const HEARTABLE = new Set(["chat", "signal", "letter", "note", "jar", "memory", "comment", "mood"]);
export const AGAIN_MS = 60_000;
export const WRITE_GAP_MS = 3_000;
export const WRITTEN_PER_LOOK = 3;

/**
 * "The same kind of thing" for the minute's rule; a typed message is talk, never the same again.
 * An edited message is an edit; any other edited thing is its own kind again (the app writes a jar
 * note or a new chat look and fills it in a moment later: one thing, answered once).
 */
export function kindOf(action) {
  const { item } = action;
  if (action.unsent) return "unsend";
  if (action.edited && item.kind === "chat") return "edit";
  if (item.kind === "chat") {
    const type = item.body?.type ?? "text";
    return type === "text" ? null : `chat:${type}`;
  }
  return item.kind ?? null;
}

const msOf = (at) => (at > 1e12 ? at : at * 1000);

/**
 * One action's doings under the gentle limits: the same kind of thing again within a minute, a
 * written answer within 3 seconds (their clock) of the last one, or past 3 written answers in one
 * look (a flood, or a pile after a nap), gets a heart instead, or nothing. So there's never a queue
 * that goes on answering for minutes. `memo` ({ kindAt, writtenFor }) is kept with the space;
 * `look` ({ written }) is this look's own count. Returns { doings, held: null | "again" | "flood" }.
 */
export function gentle(action, doings, memo, look = { written: 0 }) {
  if (!doings.some((d) => ANSWERS.has(d.do))) return { doings, held: null };
  // When it happened: an edit or an unsend keeps its message's first time, so its own counts.
  const at = msOf(action.item.updatedAt ?? action.item.createdAt ?? 0);
  const kind = kindOf(action);
  memo.kindAt ??= {};
  const again = kind !== null && Math.abs(at - (memo.kindAt[kind] ?? -Infinity)) < AGAIN_MS;
  const flood = Math.abs(at - (memo.writtenFor ?? -Infinity)) < WRITE_GAP_MS || look.written >= WRITTEN_PER_LOOK;
  if (!again && !flood) {
    if (kind !== null) memo.kindAt[kind] = at;
    memo.writtenFor = at;
    look.written += 1;
    return { doings, held: null };
  }
  const kept = doings.filter((d) => ALWAYS.has(d.do) || (d.do === "react" && !action.edited));
  const hearted = kept.some((d) => d.do === "react" && d.parent === action.item.id);
  // A newer version of something just answered needs no second heart.
  const canHeart = HEARTABLE.has(action.item.kind) && !action.unsent && !action.edited;
  return { doings: hearted || !canHeart ? kept : [...kept, { do: "react", parent: action.item.id, reaction: "heart" }], held: again ? "again" : "flood" };
}

/** A new day's first message from them, while the streak goes on: one extra soft line. */
export const streakLine = (counters) => line("streak", counters);
export const lines = L;
