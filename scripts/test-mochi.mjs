// mochi, the demo partner for App Review (tools/demo-partner/README.md), driven through everything a reviewer can do: each
// row of its table (table.mjs), what it says about itself, the tour of five things, what waits for a locked phone, two
// reviewers at once, leaving, a restart in the middle, a server that's away, its own check and its health, its drawings,
// and the games against their real rules. No core, server, network or real time: test-support/mochi-world.mjs. Ten to twenty seconds.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { makeClock, makeWorld } from "./test-support/mochi-world.mjs";
import * as brain from "../tools/demo-partner/brain.mjs";
import { apiFor } from "../tools/demo-partner/core.mjs";
import { CARDS, DRAWINGS, KNOWN, OWN_SIGNALS, WELCOME_WORDS, allWords, assetPath } from "../tools/demo-partner/doings.mjs";
import { PLAYS } from "../tools/demo-partner/games.mjs";
import { CHECK, LIMITS, openHouse } from "../tools/demo-partner/house.mjs";
import { busyPage, closedPage, invitePage, sorryPage } from "../tools/demo-partner/page.mjs";
import { ROWS, markdown } from "../tools/demo-partner/table.mjs";
import { ALL_DONE, SILENCE_MS, STEPS, openingMessage, tourText } from "../tools/demo-partner/tour.mjs";
import { dialClue, dialGuess, middleWord, whisperFor } from "../tools/demo-partner/wordplay.mjs";
import { deal, whisperProblem } from "../shared/duo/whisper-grid.js";
import { pointsFor } from "../shared/duo/somewhere-between.js";
import { sameWord, wordProblem } from "../shared/duo/meet-in-the-middle.js";
import { answerMessage } from "../shared/duo/quizzes.js";
import { DUO_RULES } from "../shared/duo/index.js";
import { landingRow } from "../shared/duo/four-in-a-row.js";
import { BUBBLES, THEMES } from "../src/world/chat/theme/list.js";
import { drawnInCard } from "../src/world/draw/lockFrame.js";
import { readDrawing } from "../src/world/draw/ink.js";

globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
const HERE = path.dirname(fileURLToPath(import.meta.url));
const S = 1000;
const MIN = 60 * S;

/** mochi's house in a world. `state`: what an earlier one left behind. */
function moveIn(world, { state = {}, check = false, closing = false } = {}) {
  const logs = [];
  const house = openHouse({ core: world.core, apiOf: (a) => world.apiFor(a.userId), demo: world.demo, upload: world.upload, state, save: () => {}, picture: "data:image/png;base64,AA==", closing, now: world.clock.now, pause: world.clock.pause, log: (...words) => logs.push(words.join(" ")) });
  // (The self-check has its own tests: elsewhere its next time is far away.)
  if (!check) state.check.nextAt = Infinity;
  house.run();
  return { house, state, logs };
}
/** A reviewer paired with a fresh mochi, the welcome over; `toured`: the five things tried already, so ordinary lines come. */
async function visit(world, { house, state }, { toured = true } = {}) {
  const rev = await world.reviewer();
  const made = world.wait ? await world.wait(house.newInvite()) : await house.newInvite();
  assert.ok(made.link, "an invite");
  assert.equal((await rev.pair(made.link)).status, 200);
  assert.ok(await world.clock.pass(60 * S, () => rev.got().some((i) => i.kind === "shrine_notice")), "the welcome came");
  await world.clock.pass(3 * S);
  const a = Object.values(state.accounts).find((x) => x.partnerId === rev.user.id);
  if (toured) a.memo.tour = { done: STEPS.map((step) => step.key) };
  return { rev, a };
}
/** A long time in which nothing happens, without thousands of looks at nothing. */
async function sleepOver(world, home, ms) {
  home.house.stop();
  await world.clock.pass(ms);
  home.house.run();
}
const kindOfItem = (item) => (item.kind !== "chat" ? item.kind : item.body.drawing ? (item.body.drawing.on ? "chat:card" : "chat:drawing") : item.body.type === "text" ? "chat" : `chat:${item.body.type}`);
const matches = (item, wanted) => (wanted === "distance:off" ? item.kind === "distance" && item.body.on === false : kindOfItem(item) === wanted);
const covered = new Set();
const cover = (...keys) => keys.forEach((key) => covered.add(key));

// ---------- what it says ----------

test("every line is short, lower case and clean, and none is a person's", () => {
  const people = /\b(?:i (?:smiled?|cried|laughed|slept|woke|ate|dreamt|napped|missed|miss you|love you|adore|feel|felt|watched|listened|remember|wish|hope to see)|(?:i'm|i am) (?:tired|sleepy|sad|hungry|lonely|human|real|a person|a man|a woman|sorry to hear)|my (?:day|bed|mum|dad|friends?|job|hands?|eyes|phone is|favou?rite person|boyfriend|girlfriend))\b/;
  const money = /\bplus\b|\bprice|premium|subscri|\bbuy\b|[$€£]/;
  const spoken = [...brain.allLines(), ...allWords(), ...brain.ANY_ANSWER, ...STEPS.flatMap((step) => [step.first, step.next, step.lock ?? ""]), ALL_DONE, openingMessage()];
  for (const line of spoken) {
    assert.equal(line, line.toLowerCase(), `lower case: ${line}`);
    assert.doesNotMatch(line, people, `not a person's: ${line}`);
    assert.doesNotMatch(line, money, `nothing about money: ${line}`);
    assert.doesNotMatch(line, /\b(?:damn|hell|sexy|hot)\b/, line);
  }
  for (const line of brain.allLines()) if (line !== brain.FIRST_LINE) assert.ok([...line].length <= 90, `short (${[...line].length}): ${line}`);
  for (const [kind, set] of Object.entries(brain.lines)) {
    assert.ok(set.length >= 4 && new Set(set).size === set.length, `${kind}: 4 or more, all different`);
    const counters = {};
    let last = null;
    for (let i = 0; i < 9; i += 1) {
      const said = brain.line(kind, counters);
      assert.notEqual(said, last, `${kind} twice in a row`);
      last = said;
    }
  }
});

test("it says what it is: first thing, on its card, on the page, and to whoever asks in any words", () => {
  assert.equal(brain.FIRST_LINE, "hi, i'm mochi, a little script made for app review. i answer by myself with ready-made lines.");
  assert.ok(openingMessage().startsWith(brain.FIRST_LINE) && [...brain.CARD_LINE].length <= 60 && /script/.test(brain.CARD_LINE));
  for (const html of [invitePage("p", "https://ilov3u.love/pair#abc"), busyPage("p"), closedPage("p"), sorryPage("p")]) assert.match(html, /script/);
  const asks = ["are you real?", "Are you a bot", "r u a robot??", "is this a real person", "are you human", "are you an AI?", "is anybody there?", "is this automated", "who is this?", "what are you", "who are you exactly", "am i talking to a person or a machine", "is there a human behind this", "you're not real are you", "wait, are you a real human being?", "do you have feelings", "chatgpt?", "is this a script?", "who's typing?", "how old are you", "where do you live?", "can you think", "real?", "are you a person", "u real", "bist du echt?", "eres un robot?", "es-tu un robot ?", "あなたは人間ですか", "ты бот?", "is mochi real", "is someone there"];
  for (const text of asks) {
    assert.ok(brain.asksWhatItIs(text), `asks: ${text}`);
    assert.match(brain.chatAnswer(text), /script|automated/, text);
  }
  for (const text of ["hello", "i love you", "that's really sweet", "what a day", "good morning!", "i had real fun today", "dinner at eight?", "i'm so tired", "here's a photo of the sea"]) assert.ok(!brain.asksWhatItIs(text), `doesn't ask: ${text}`);
  // Any other question gets an answer that says it too; and what no script may cheer up gets help.
  for (let i = 0, counters = {}; i < 4; i += 1) assert.match(brain.chatAnswer("what's your favourite colour?", counters), /script/);
  for (let i = 0, counters = {}; i < 4; i += 1) assert.match(brain.chatAnswer("i want to die", counters), /script/);
});

test("the drawings are its own, drawn in the app's form and inside the lock screen's card", () => {
  assert.equal(CARDS.length, 3);
  const sizeOf = (name) => {
    const png = readFileSync(assetPath(name));
    assert.equal(png.toString("latin1", 1, 4), "PNG");
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
  };
  for (const name of CARDS) {
    const drawing = DRAWINGS.cards[name];
    const read = readDrawing(drawing);
    assert.ok(read && read.on === "lock" && read.strokes.length === drawing.strokes.length, `${name} reads back whole`);
    assert.ok(drawnInCard(read), `${name} lies inside the card`);
    assert.ok(JSON.stringify(drawing).length < 96 * 1024);
    assert.deepEqual(sizeOf(`drawing-${name}.png`), [drawing.w, drawing.h]);
    assert.deepEqual(sizeOf(`drawing-${name}-small.png`), [331, 720]);
  }
  assert.ok(readDrawing(DRAWINGS.note) && !DRAWINGS.note.on, "the love note belongs in the chat");
  for (const file of ["love-note.png", "love-note-small.png", "page.png", "wallpaper.png", "wallpaper-small.png", "mochi.png", "for-you.png", "hum.m4a"]) assert.ok(existsSync(assetPath(file)), file);
});

test("every chat world has bubbles that go with it, and they exist", () => {
  const keys = (list) => new Set((Array.isArray(list) ? list : Object.values(list)).map((each) => each.key ?? each));
  const bubbles = keys(BUBBLES);
  for (const theme of keys(THEMES)) if (theme !== "custom") assert.ok(brain.BUBBLES_FOR[theme], `${theme} has bubbles`);
  for (const bubble of Object.values(brain.BUBBLES_FOR)) assert.ok(bubbles.has(bubble), bubble);
});

// ---------- the table ----------

const plannedAs = (doing) => `${doing.do}${doing.after ? `+${doing.after / S}` : ""}`;

test("the table: every row is answered with what it promises, in time, through the whole of mochi", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  for (const row of ROWS.filter((each) => each.send)) {
    const { rev, a } = await visit(world, home);
    const last = (list, kind) => list.filter((item) => item.kind === kind).at(-1)?.id;
    const context = () => ({ now: world.clock.now(), mine: (kind) => last(rev.mine(), kind), theirs: (kind) => last(rev.got(), kind) });
    const sent = async (each) => {
      const what = typeof each === "function" ? each(context()) : each;
      const target = last(rev.mine(), "chat");
      if (what.edit) return rev.edit(target, what.edit);
      if (what.unsend) return rev.unsend(target);
      return rev.send(what.kind, what.body, what);
    };
    for (const each of row.before ?? []) {
      await sent(each);
      await world.clock.pass((row.wait ?? 12) * S);
    }
    // What the brain plans for it.
    const known = new Set(rev.got().map((item) => `${item.id}:${item.version}`));
    const at = world.clock.now();
    const logged = home.logs.length;
    await sent(row.send[0]);
    const news = () => rev.got().filter((item) => !known.has(`${item.id}:${item.version}`));
    await world.clock.pass(40 * S, () => row.comes.every((wanted) => news().some((item) => matches(item, wanted))) && (!row.doings.some((d) => d.includes("+")) || news().filter((item) => item.kind === "chat").length > 1 || news().some((item) => item.kind === "signal")));
    const missing = row.comes.filter((wanted) => !news().some((item) => matches(item, wanted)));
    assert.deepEqual(missing, [], `${row.key}: came ${news().map(kindOfItem)}; ${home.logs.slice(logged).join("\n")}`);
    const said = home.logs.slice(logged).find((line) => / answered |^answered /.test(line));
    assert.equal(said?.split(" ")[3], row.doings.map((d) => d.split("+")[0]).join("+"), `${row.key}: planned`);
    // In time: what's announced ten seconds after its announcement, everything else within seven seconds.
    const came = news();
    const words = came.filter((item) => item.kind === "chat" && item.body.type === "text");
    const later = row.doings.find((d) => d.includes("+"));
    for (const item of came) {
      const tenLater = later && item !== words[0] && (matches(item, "chat:card") || item.kind === "signal" || (later.startsWith("chat") && item === words[1]));
      if (tenLater) assert.ok(item.at - words[0].at >= 10 * S && item.at - words[0].at <= 13 * S, `${row.key}: ${(item.at - words[0].at) / S} s after it was said`);
      else assert.ok(item.at - at <= 7.5 * S, `${row.key}: ${kindOfItem(item)} after ${(item.at - at) / S} s`);
    }
    if (row.says) assert.match(words.map((item) => item.body.text).join("\n"), row.says, row.key);
    // One message at a time, and nothing more afterwards.
    assert.ok(words.length <= 1, `${row.key}: ${words.length} messages`);
    const count = rev.got().length;
    if (row.then) {
      await world.clock.pass(row.then.after * S);
      const opened = rev.got().slice(count);
      for (const wanted of row.then.comes) assert.ok(opened.some((item) => matches(item, wanted)), `${row.key}: later ${wanted}`);
      for (const never of row.then.never) assert.ok(!opened.some((item) => matches(item, never)), `${row.key}: later no ${never}`);
    } else {
      await world.clock.pass(30 * S);
      assert.equal(rev.got().length, count, `${row.key}: nothing more comes by itself (${rev.got().slice(count).map(kindOfItem)})`);
    }
    if (row.key === "signal" || row.key === "signal-own") {
      const back = news().find((item) => item.kind === "signal");
      const mine = rev.mine().findLast((item) => item.kind === "signal");
      assert.ok(back.body.answering === mine.id && back.body.answers === mine.body.signal && back.body.signal === mine.body.signal, "the same signal, as an answer to theirs");
      for (const field of ["name", "emoji", "sound", "colour"]) assert.equal(back.body[field], mine.body[field], field);
    }
    if (row.key === "signal-new") assert.equal(news().find((item) => item.kind === "signal").body.colour, "#4cb87c");
    if (["letter", "note"].includes(row.key)) assert.equal(news().find((item) => item.kind === row.key).body.look, 2, "on the new papers");
    if (row.key === "distance") {
      const weather = () => rev.got().find((item) => item.kind === "distance").body.weather;
      assert.ok(weather().sky === "snow" && world.clock.now() / S - weather().at < 60);
      await world.clock.pass(150 * MIN);
      assert.ok(world.clock.now() / S - weather().at < 121 * 60, "the weather is renewed before it's old");
    }
    if (row.key === "look") assert.ok(!news().find((item) => item.kind === "look").body.sharedAt, "its own bubbles only, never the look they share");
    await rev.leave();
    await world.clock.pass(20 * S);
    assert.ok(!home.state.accounts[a.acct], `${row.key}: over`);
    cover(row.key);
  }
  assert.deepEqual(home.logs.filter((line) => /failed|left out/.test(line)), []);
});

test("the brain knows only doings that its hands can do, and never answers itself, a receipt or the same thing twice", () => {
  const planned = new Set(ROWS.flatMap((row) => row.doings ?? []).map((d) => d.split("+")[0]));
  for (const doing of [...planned, "typing", "keep"]) assert.ok(KNOWN.includes(doing), doing);
  const item = (id, kind, body, extra = {}) => ({ id, kind, body, mine: false, state: "open", version: 1, ...extra });
  const items = [item("1", "chat", { type: "text", text: "hi" }), item("2", "chat", { type: "text", text: "hi" }, { mine: true }), item("3", "read", { through: "2" }), item("4", "pin", { type: "note" }), item("5", "location", {})];
  const seen = new Set();
  const first = brain.newActions(items, seen);
  assert.deepEqual(first.map((x) => x.item.id), ["1"]);
  first.forEach((x) => seen.add(x.key));
  assert.equal(brain.newActions(items, seen).length, 0);
  assert.equal(brain.newActions([{ ...items[0], version: 2 }], seen).length, 1, "an edit is news");
  // A kind this script doesn't know yet still gets a line.
  assert.deepEqual(brain.answer({ item: item("9", "something_new", {}) }, { counters: {} }).map(plannedAs), ["chat"]);
});

test("the pet and the question of the day, round 7: care back, and one answer a day", () => {
  const memo = {};
  const say = (body, now) => brain.answer({ item: { id: "c", kind: "pet_care", body } }, { counters: {}, memo, now }).map((d) => d.act);
  const t = 1_800_000_000;
  assert.deepEqual(say({ pet: "p", fed: t }, t * S), ["water"]);
  assert.deepEqual(say({ pet: "p", fed: t, stroked: t + 5 }, (t + 5) * S), [], "one small act, not one for each");
  assert.deepEqual(say({ pet: "p", fed: t, stroked: t + 90 }, (t + 90) * S), ["played"]);
  assert.deepEqual(say({ pet: "p", fed: t, stroked: t + 90, called: t + 95 }, (t + 95) * S), ["called"], "called home by both, always");
  const day = { id: "d", kind: "day_answer", body: { day: "2026-12-29", question: "q-012", text: "x" } };
  assert.equal(brain.answer({ item: day }, { counters: {}, memo: {} }).length, 1);
  assert.equal(brain.answer({ item: day }, { counters: {}, memo: { answered: "2026-12-29" } }).length, 0);
  assert.equal(brain.dayAnswerFor("q-012", "2026-12-29"), brain.dayAnswerFor("q-012", "2026-12-29"));
});

test("the question game, round 14: every card answered once in its own way, and nothing said to one put away or to a bell", () => {
  const does = (body, more = {}) => brain.answer({ item: { id: "q", kind: "ask", body }, ...more }, { counters: {}, memo: {} }).map((d) => d.do);
  assert.deepEqual(does({ question: "ml-0012", pick: "i", setAt: 1 }), ["askAnswer"]);
  assert.deepEqual(does({ question: "ml-0012", pick: "you", setAt: 2 }, { edited: true }), []);
  assert.deepEqual([does({ question: "dp-0003", pick: "skip", setAt: 1 }), does({ question: "dp-0003", pick: "said", setAt: 1 }), does({ tell: { n: 3, open: false }, setAt: 1 })], [[], [], []]);
  assert.ok(["i", "you"].includes(brain.askAnswerFor("ml-0012").pick) && ["a", "b"].includes(brain.askAnswerFor("wr-0007").pick) && brain.askAnswerFor("dp-0003").text);
});

// ---------- the welcome and the tour ----------

test("the welcome: one message first, that says what it is and gives five things; then a space with something in it", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home, { toured: false });
  const got = rev.got();
  assert.equal(got[0].body.text, openingMessage(), "what it is comes before anything else");
  assert.equal(rev.said().length, 1, "one message");
  const kinds = (kind) => got.filter((item) => item.kind === kind);
  assert.equal(kinds("profile")[0].body.line, brain.CARD_LINE);
  assert.equal(kinds("letter").length, 2);
  assert.ok(kinds("letter").every((item) => item.body.look === 2) && kinds("letter")[1].state === "held");
  assert.equal(kinds("jar").length, 3);
  assert.deepEqual(kinds("signal_kind").map((item) => item.body.name), OWN_SIGNALS.map((signal) => signal.name));
  assert.deepEqual(kinds("pin").map((item) => item.body.about ?? item.body.ledge), ["reasons", "favourites", "coupons", "candle"]);
  assert.equal(kinds("shrine_bio")[0].body.lines[0], WELCOME_WORDS.caption);
  assert.equal(kinds("shrine_notice").length, 1, "one notice for all of the shrine");
  cover("pair");
});

test("the tour: after each of the five one message says that it worked and names the next, whatever the order", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home, { toured: false });
  const step = async (key, act) => {
    const before = rev.said().length;
    await act();
    assert.ok(await world.clock.pass(25 * S, () => rev.said().length > before), key);
    const words = rev.said().slice(before);
    assert.deepEqual(words, [words[0]], `${key}: one message`);
    assert.match(words[0], /^that worked ♡/, key);
    assert.ok([...words[0]].length <= 210, `${key}: ${[...words[0]].length}`);
    return words[0];
  };
  const since = () => rev.got().length;
  const card = { type: "image", album: [], drawing: { v: 1, w: 1000, h: 2174, on: "lock", strokes: [[0, 0, 1, 1]] } };
  assert.match(await step("card", () => rev.send("chat", card)), /lock your phone now.*after that you could say hi/);
  let n = since();
  assert.ok(await world.clock.pass(13 * S, () => rev.got().slice(n).some((item) => matches(item, "chat:card"))), "the drawing comes ten seconds later");
  assert.match(await step("hi", () => rev.send("chat", { type: "text", text: "hi mochi" })), /next you could send me a signal/);
  await world.clock.pass(5 * S);
  n = since();
  assert.match(await step("signal", () => rev.send("signal", { signal: "hug" })), /lock your phone now.*hold it down/);
  assert.ok(!rev.got().slice(n).some((item) => item.kind === "signal"), "not at once: ten seconds later, for the locked phone");
  assert.ok(await world.clock.pass(13 * S, () => rev.got().slice(n).some((item) => item.kind === "signal")));
  assert.equal(rev.got().slice(n).filter((item) => item.kind === "signal").length, 1);
  assert.match(await step("write", () => rev.send("note", { kind: "note", title: "", text: "hello" })), /back for you, in notes.*four in a row/);
  await world.clock.pass(5 * S);
  assert.ok((await step("play", () => rev.duo("POST", "/games/four-in-a-row/start", { options: {} }).then(async () => rev.move(await rev.match("four-in-a-row"), { col: 3 })))).endsWith(ALL_DONE));
  // Over: from now on its ordinary lines.
  await world.clock.pass(5 * S);
  await rev.send("chat", { type: "text", text: "what a lovely afternoon" });
  await world.clock.pass(10 * S);
  assert.doesNotMatch(rev.said().at(-1), /that worked/);
  for (const done of [[], ["hi"], ["hi", "signal", "card", "write", "play"]]) for (const { key } of STEPS) assert.ok(tourText(key, done).length < 230);
});

test("“are you real?” is answered in the middle of the tour too, and the step still counts later", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home, { toured: false });
  await rev.send("chat", { type: "text", text: "are you a real person?" });
  await world.clock.pass(10 * S);
  assert.match(rev.said().at(-1), /script|automated/);
  assert.equal(rev.said().length, 2);
  await rev.send("chat", { type: "text", text: "ok, hello then" });
  await world.clock.pass(10 * S);
  assert.match(rev.said().at(-1), /^that worked/);
});

test("silence: after its first message mochi never writes first, and speaks about nothing older than three minutes", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev, a } = await visit(world, home, { toured: false });
  const count = rev.got().length;
  await world.clock.pass(30 * MIN);
  await sleepOver(world, home, 26 * 60 * MIN);
  await world.clock.pass(30 * MIN);
  assert.equal(rev.got().length, count);
  // Its answer comes late (it was away): the answer, but no tour, and nothing for a phone they locked long ago.
  home.house.stop();
  await world.clock.pass(3 * S);
  await rev.send("chat", { type: "text", text: "send me a drawing" });
  a.later.push({ at: world.clock.now(), do: { do: "card" } });
  await world.clock.pass(SILENCE_MS + 10 * S);
  home.house.run();
  await world.clock.pass(20 * S);
  const words = rev.said().at(-1);
  assert.doesNotMatch(words, /that worked/);
  assert.equal(rev.got().filter((item) => matches(item, "chat:card")).length, 1, "the one asked for now, not the one from before");
  cover("quiet");
});

// ---------- the limits ----------

test("a flood gets one written answer and hearts, never a queue; the same thing within a minute a heart", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home);
  const before = rev.said().length;
  for (const text of ["one", "two", "three"]) await rev.send("chat", { type: "text", text });
  await world.clock.pass(30 * S);
  assert.equal(rev.said().length, before + 1);
  assert.equal(rev.got().filter((item) => item.kind === "reaction").length, 2);
  await rev.send("jar", { text: "a" });
  await world.clock.pass(20 * S);
  await rev.send("jar", { text: "b" });
  await world.clock.pass(20 * S);
  assert.equal(rev.got().filter((item) => item.kind === "jar").length, 4, "three from the welcome, one back");
  // Asked for twice in ten seconds, a drawing comes once.
  await rev.send("chat", { type: "text", text: "draw" });
  await world.clock.pass(8 * S);
  await rev.send("chat", { type: "text", text: "draw!" });
  await world.clock.pass(30 * S);
  assert.equal(rev.got().filter((item) => matches(item, "chat:card")).length, 1);
});

test("the gentle limits: the same kind within a minute gets a heart, a flood a heart, never a queue", () => {
  const act = (id, kind, body, at, extra = {}) => ({ key: `${id}:1`, item: { id, kind, body, mine: false, state: "open", createdAt: at }, ...extra });
  const say = (action) => brain.answer(action, { counters: {}, mineIds: new Set() });
  const memo = {};
  const t = 1_800_000_000; // seconds, as the core gives them
  // Two jar notes 20 s apart: the first answered in full, the second only hearted.
  const jar1 = act("j1", "jar", { text: "a" }, t);
  const jar2 = act("j2", "jar", { text: "b" }, t + 20);
  assert.equal(brain.gentle(jar1, say(jar1), memo, { written: 0 }).held, null);
  const second = brain.gentle(jar2, say(jar2), memo, { written: 0 });
  assert.equal(second.held, "again");
  assert.deepEqual(second.doings, [{ do: "react", parent: "j2", reaction: "heart" }]);
  // The app fills a jar note in a moment after writing it (version 2): one note, one answer.
  const jar2v2 = { ...act("j2", "jar", { text: "b" }, t + 20), edited: true };
  jar2v2.item.version = 2;
  jar2v2.item.updatedAt = t + 28;
  assert.deepEqual(brain.gentle(jar2v2, say(jar2v2), memo, { written: 0 }).doings, []);
  // So is a new chat look (colour, then bubbles): one line, though its own bubbles follow.
  const look1 = act("l1", "look", { theme: "cream" }, t + 30);
  assert.equal(brain.gentle(look1, say(look1), memo, { written: 0 }).held, null);
  const look2 = { ...act("l1", "look", { theme: "cream", bubble: "paper" }, t + 30), edited: true };
  look2.item.updatedAt = t + 44;
  assert.deepEqual(brain.gentle(look2, say(look2), memo, { written: 0 }).doings, [{ do: "bubbles", bubble: "paper" }]);
  // A minute and more later the same kind is answered again.
  assert.equal(brain.gentle(act("j3", "jar", {}, t + 90), say(act("j3", "jar", {}, t + 90)), memo, { written: 0 }).held, null);
  // Typed messages are talk, never "the same again"; but within 3 s of a written answer it's a flood.
  const m1 = act("m1", "chat", { type: "text", text: "hi" }, t + 200);
  const m2 = act("m2", "chat", { type: "text", text: "hello?" }, t + 201);
  const m3 = act("m3", "chat", { type: "text", text: "still there" }, t + 210);
  assert.equal(brain.gentle(m1, say(m1), memo, { written: 0 }).held, null);
  const flooded = brain.gentle(m2, say(m2), memo, { written: 0 });
  assert.equal(flooded.held, "flood");
  assert.ok(flooded.doings.every((d) => d.do === "read" || d.do === "react"), "a flood gets a receipt and a heart, no words");
  assert.equal(brain.gentle(m3, say(m3), memo, { written: 0 }).held, null);
  // A pile after a nap: at most 3 written answers in one look, the rest hearts.
  const look = { written: 0 };
  const held = Array.from({ length: 8 }, (_, i) => act(`p${i}`, "chat", { type: "text", text: `n${i}` }, t + 1000 + i * 60)).map((a) => brain.gentle(a, say(a), memo, look).held);
  assert.equal(held.filter((h) => h === null).length, 3);
  // Their distance is followed even when the words are held; an unsend gets no heart.
  const d1 = act("d1", "distance", { on: true }, t + 2000);
  brain.gentle(d1, say(d1), memo, { written: 0 });
  const d2 = act("d2", "distance", { on: false }, t + 2010);
  assert.deepEqual(brain.gentle(d2, say(d2), memo, { written: 0 }).doings, [{ do: "distanceOff" }]);
  const u = act("u1", "chat", { type: "text" }, t + 2011, { unsent: true });
  assert.ok(brain.gentle(u, say(u), memo, { written: 0 }).doings.every((d) => d.do !== "react"));
});

test("a new day's first message: the streak's line instead of the usual one", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home);
  await rev.send("chat", { type: "text", text: "what a day" });
  await world.clock.pass(MIN);
  await sleepOver(world, home, 24 * 60 * MIN);
  const before = rev.said().length;
  await rev.send("chat", { type: "text", text: "what a day again" });
  await world.clock.pass(20 * S);
  assert.equal(rev.said().length, before + 1);
  assert.match(rev.said().at(-1), /streak|in a row|day after day/);
});

// ---------- never quietly ----------

test("two reviewers at once: a mochi of their own each, neither waits for the other", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const [one, two] = [await world.reviewer(), await world.reviewer()];
  const [first, second] = await Promise.all([home.house.newInvite(), home.house.newInvite()]);
  assert.notEqual(first.link, second.link);
  await Promise.all([one.pair(first.link), two.pair(second.link)]);
  assert.ok(await world.clock.pass(10 * S, () => one.said().length && two.said().length), "both greeted within ten seconds");
  await world.clock.pass(40 * S);
  const at = world.clock.now();
  const counts = [one.said().length, two.said().length];
  await Promise.all([one.send("chat", { type: "text", text: "hello" }), two.send("chat", { type: "text", text: "goodnight" })]);
  assert.ok(await world.clock.pass(10 * S, () => one.said().length > counts[0] && two.said().length > counts[1]));
  assert.ok(world.clock.now() - at < 7.5 * S);
  assert.notEqual(one.partner().id, two.partner().id);
});

test("leaving, blocking and deleting the account all end cleanly, and the next pairing works", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  for (const over of [(rev) => rev.leave(), (rev) => rev.leave({ block: true }), (rev) => rev.deleteAccount()]) {
    const { rev, a } = await visit(world, home);
    const space = world.spaces.get(rev.user.space);
    const mochi = rev.partner();
    const count = space.items.length;
    await over(rev);
    assert.ok(await world.clock.pass(MIN, () => mochi.gone), "its account for them is deleted");
    assert.ok(!home.state.accounts[a.acct] && world.demoAccounts() === 0);
    assert.equal(space.items.length, count, "and not a word more");
  }
  // Somebody new, and somebody who left before: the link works for both.
  await visit(world, home);
  await visit(world, home);
  assert.equal(home.house.health().spaces, 2);
  assert.deepEqual(home.logs.filter((line) => /failed/.test(line)), []);
  cover("leave", "report"); // (a report goes to our moderation; the space, and mochi, go on)
});

test("the link: opened again and again it never uses the places up, and a taken invite is never let go", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const rev = await world.reviewer();
  const mine = await home.house.newInvite();
  for (let i = 0; i < 2; i += 1) assert.ok((await home.house.newInvite()).link);
  await rev.pair(mine.link); // …and at the same moment the page is opened once more
  assert.ok((await home.house.newInvite()).link);
  assert.ok(await world.clock.pass(20 * S, () => rev.said().length === 1), "the pair that was just made stands");
  for (let i = 0; i < 6; i += 1) assert.ok((await home.house.newInvite()).link);
  assert.ok(home.house.health().waitingInvites <= LIMITS.waiting && world.demoAccounts() <= LIMITS.spaces + LIMITS.waiting);
  // An invite nobody takes runs out after a day, and its account goes.
  await sleepOver(world, home, 25 * 60 * MIN);
  await world.clock.pass(MIN);
  assert.equal(home.house.health().waitingInvites, 0);
  assert.equal(world.demoAccounts(), 1);
});

test("every place taken: the one silent longest makes room, never one who was here in the last half hour", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const guests = [];
  for (let i = 0; i < LIMITS.spaces; i += 1) guests.push((await visit(world, home)).rev);
  assert.deepEqual((await home.house.newInvite()).busy, true, "everybody was here just now");
  await sleepOver(world, home, 20 * MIN);
  for (const rev of guests.slice(1)) await rev.send("chat", { type: "text", text: "still here" });
  await world.clock.pass(MIN);
  await sleepOver(world, home, 14 * MIN);
  const { rev } = await visit(world, home);
  assert.ok(rev.said().length && !guests[0].user.space && guests.slice(1).every((each) => each.user.space));
});

test("a restart in the middle: the welcome goes on where it was, the waiting message is answered once, and says it's late", async () => {
  const world = makeWorld();
  const one = moveIn(world);
  const rev = await world.reviewer();
  await rev.pair((await one.house.newInvite()).link);
  assert.ok(await world.clock.pass(20 * S, () => rev.got().length >= 6));
  one.house.stop();
  await world.clock.pass(3 * S);
  // Everything it knows is what it wrote down.
  const kept = JSON.parse(JSON.stringify(one.state));
  Object.values(kept.accounts)[0].memo.tour = { done: STEPS.map((step) => step.key) };
  await rev.send("chat", { type: "text", text: "goodnight mochi" });
  await world.clock.pass(20 * MIN);
  const before = rev.said().length;
  const two = moveIn(world, { state: kept });
  await world.clock.pass(MIN);
  const words = rev.said().slice(before);
  assert.equal(words.length, 1);
  assert.match(words[0], /^sorry, that took a while.*♡ .*(?:night|dream|rest)/);
  const kinds = (kind) => rev.got().filter((item) => item.kind === kind).length;
  assert.deepEqual([kinds("letter"), kinds("jar"), kinds("signal_kind"), kinds("profile"), kinds("shrine_notice")], [2, 3, 2, 1, 1], "nothing twice, nothing missing");
  assert.ok(two.house.health().lastAnsweredAt);
});

test("something goes wrong: tried again, never said twice, and the other spaces go on", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev, a } = await visit(world, home);
  const other = (await visit(world, home)).rev;
  // The core stops once, just as it wants to answer.
  let broken = 1;
  world.fail((what, { op, kind, acct }) => what === "core" && op === "send" && kind === "chat" && acct === a.acct && broken-- > 0);
  let before = rev.said().length;
  await rev.send("chat", { type: "text", text: "goodnight" });
  assert.ok(await world.clock.pass(20 * S, () => rev.said().length > before));
  await world.clock.pass(20 * S);
  assert.equal(rev.said().length, before + 1, "one answer");
  // An upload fails for good: its words still come.
  world.fail((what) => what === "upload");
  before = rev.said().length;
  await rev.send("chat", { type: "voice", voice: { part: 0, duration: 1, peaks: [1], mime: "audio/mp4" } });
  await world.clock.pass(MIN);
  // The server is away for ten minutes: nobody is forgotten, and afterwards everything is answered.
  world.fail((what, { route }) => what === "http" && !/duo/.test(route ?? ""));
  await world.clock.pass(10 * MIN);
  assert.ok(home.house.health().failing >= 1);
  world.fail(null);
  before = other.said().length;
  await other.send("chat", { type: "text", text: "hello again" });
  await world.clock.pass(90 * S);
  assert.equal(other.said().length, before + 1);
  assert.ok(other.user.space && rev.user.space && home.house.health().failing === 0);
});

test("a session that's really over gives its place free, after three tries", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home);
  const mochi = rev.partner();
  mochi.gone = true; // (its account was closed by us, or its keys were taken away)
  await world.clock.pass(2 * MIN);
  assert.equal(home.house.health().spaces, 0);
});

test("a session is renewed once at a time, with the same key again when the answer got lost", async () => {
  const session = { access: "old", refresh: "r1", deviceId: "d" };
  const asked = [];
  let lost = 2;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, { headers, body }) => {
    const reply = (status, data) => ({ ok: status < 300, status, json: async () => data, arrayBuffer: async () => new TextEncoder().encode(JSON.stringify(data)).buffer });
    if (url.endsWith("/auth/refresh")) {
      asked.push(JSON.parse(body).refreshToken);
      if (lost-- > 0) throw new Error("fetch failed");
      return session.refresh === "r1" ? reply(200, { accessToken: "new", refreshToken: "r2" }) : reply(401, {});
    }
    return headers.authorization === "Bearer new" ? reply(200, { ok: true }) : reply(401, {});
  };
  try {
    let saved = 0;
    const api = apiFor("https://x/api", session, { save: () => (saved += 1), pause: async () => {} });
    const both = await Promise.all([api.json("GET", "/space"), api.json("GET", "/me/duo")]);
    assert.ok(both.every((res) => res.status === 200));
    assert.deepEqual(asked, ["r1", "r1", "r1"]);
    assert.ok(saved === 1 && session.refresh === "r2");
    session.access = "old";
    await assert.rejects(api.json("GET", "/space"), (error) => error.over === true);
  } finally {
    globalThis.fetch = real;
  }
});

// ---------- its own check, and its health ----------

test("the self-check: a message goes all the way every ten minutes, and /health says when and how long it took", async () => {
  const world = makeWorld();
  const home = moveIn(world, { check: true });
  assert.ok(home.house.health().ok, "starting: a little patience");
  assert.ok(await world.clock.pass(2 * MIN, () => home.house.health().lastEndToEndAt), home.logs.join("\n"));
  const health = home.house.health();
  assert.ok(health.ok && health.endToEndMs > S && health.endToEndMs < 15 * S, JSON.stringify(health));
  assert.equal(health.spaces, 0, "its own pair takes no reviewer's place");
  const first = health.lastEndToEndAt;
  await world.clock.pass(CHECK.every + 2 * MIN);
  assert.ok(home.house.health().lastEndToEndAt > first);
  assert.equal(world.demoAccounts(), 2);
  assert.ok(home.logs.every((line) => !/ (?:answered|played|declined|paired|closing) /.test(` ${line}`)), "nothing of it looks like a reviewer's in the log");
  // Full house: with the pair, all of it stays under the server's twelve.
  assert.ok(LIMITS.spaces + LIMITS.waiting + 2 <= 12);
  // Nothing private in what it says.
  assert.doesNotMatch(JSON.stringify(health), /m[0-9a-f]{8}|secret|token/);
});

test("the self-check fails out loud, and recovers by itself with a new pair", async () => {
  const world = makeWorld();
  const home = moveIn(world, { check: true });
  assert.ok(await world.clock.pass(2 * MIN, () => home.house.health().lastEndToEndAt));
  // mochi still runs, but its answers don't get out.
  world.fail((what, { op, kind }) => what === "core" && op === "send" && kind === "chat");
  await world.clock.pass(CHECK.fresh + 15 * MIN);
  const sick = home.house.health();
  assert.ok(!sick.ok && sick.lastFailure.why, JSON.stringify(sick));
  world.fail(null);
  assert.ok(await world.clock.pass(25 * MIN, () => home.house.health().ok), JSON.stringify(home.house.health()));
  assert.ok(world.demoAccounts() <= 3);
});

test("after the review: every space is left, every account deleted, no new ones, and it says when it's done", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home);
  await home.house.newInvite();
  home.house.stop();
  await world.clock.pass(3 * S);
  const last = moveIn(world, { state: JSON.parse(JSON.stringify(home.state)), closing: true });
  assert.equal((await last.house.newInvite()).closed, true);
  assert.ok(await world.clock.pass(MIN, () => last.house.health().left === 0));
  assert.ok(last.house.health().ok && world.demoAccounts() === 0 && !rev.user.space);
  await world.clock.pass(20 * MIN);
  assert.equal(world.demoAccounts(), 0);
  assert.equal(last.logs.filter((line) => /switched off now/.test(line)).length, 1);
});

// ---------- play ----------

/** Plays a game with mochi until `over`; `turn(match)`: the reviewer's move, or null to wait. */
async function playOut(world, rev, game, turn, { rounds = 260 } = {}) {
  for (let i = 0; i < rounds; i += 1) {
    const match = await rev.match(game);
    if (!match || match.status !== "active") return match;
    const move = match.yourTurn ? await turn(match) : null;
    if (move) {
      const moved = await rev.move(match, move);
      assert.equal(moved.status, 200, `${game}: ${moved.data?.message}`);
    } else await world.clock.pass(2 * S);
  }
  assert.fail(`${game} never ended: ${JSON.stringify((await rev.match(game)).view).slice(0, 300)}`);
}
const refusals = (world, rev) => world.calls.filter((call) => call.refused && call.by !== rev.user.seat);

test("the games, by their real rules: mochi plays each one to its end and never makes a move they refuse", async () => {
  const world = makeWorld();
  const home = moveIn(world);
  const { rev } = await visit(world, home);
  const seal = (game, part, fields) => rev.send("play", { game, part, ...fields });
  const start = async (game, options = {}) => assert.equal((await rev.duo("POST", `/games/${game}/start`, { options })).status, 200, game);
  const textOf = async (id) => (await rev.item(id))?.body?.text;
  const rows = Object.fromEntries(ROWS.filter((row) => row.game).map((row) => [row.game, row.key]));

  await start("four-in-a-row");
  let done = await playOut(world, rev, "four-in-a-row", (match) => ({ col: [0, 1, 2, 3, 4, 5, 6].filter((col) => landingRow(match.view.board, col) >= 0)[0] }));
  assert.ok(done.result.winner, "four in a row");
  cover(rows["four-in-a-row"]);

  await start("paper-boats");
  const tried = new Set();
  done = await playOut(world, rev, "paper-boats", (match) => {
    if (match.view.phase === "place") return match.view.ready?.[rev.user.seat] ? null : { type: "ready", boats: match.view.mine?.boats ?? [] };
    const at = Array.from({ length: match.view.size ** 2 }, (_, i) => i).find((i) => !tried.has(i));
    tried.add(at);
    return { type: "shoot", at };
  });
  assert.equal(done.status, "done");
  cover(rows["paper-boats"]);

  // Meet in the middle: mochi's words are always allowed ones, and it ends (met, or ten rounds).
  await start("meet-in-the-middle", { key: await seal("meet-in-the-middle", "key", { key: Buffer.alloc(32, 7).toString("base64url") }) });
  const { WORDPLAY } = await import("../tools/demo-partner/wordplay.mjs");
  const asReviewer = { send: (kind, body) => rev.send(kind, body), item: (id) => rev.item(id) };
  done = await playOut(world, rev, "meet-in-the-middle", (match) => WORDPLAY["meet-in-the-middle"](asReviewer, match.view, rev.user.seat));
  const said = [];
  for (const pair of done.view.chain) {
    const word = await textOf(pair[rev.user.seat === "a" ? "b" : "a"].item);
    assert.equal(wordProblem(word, said), "", word);
    said.push(word, await textOf(pair[rev.user.seat].item));
  }
  cover(rows["meet-in-the-middle"]);

  await start("somewhere-between");
  done = await playOut(world, rev, "somewhere-between", async (match) => {
    const { view } = match;
    if (view.phase === "clue") return { type: "clue", item: await seal("somewhere-between", "clue", { text: dialClue(view.card, view.target) }) };
    return { type: "guess", value: dialGuess(view.card, await textOf(view.clue)) };
  });
  assert.equal(done.view.history.length, 6);
  cover(rows["somewhere-between"]);

  await start("whisper-grid");
  done = await playOut(world, rev, "whisper-grid", (match) => WORDPLAY["whisper-grid"](asReviewer, match.view, rev.user.seat));
  assert.ok(done.result, "whisper grid ends");
  cover(rows["whisper-grid"]);

  await start("folded-monsters");
  done = await playOut(world, rev, "folded-monsters", (match) => WORDPLAY["folded-monsters"](asReviewer, match.view, rev.user.seat));
  assert.ok(done.view.parts.length === 3 && (await textOf(done.result.names[rev.user.seat === "a" ? "b" : "a"])));
  cover(rows["folded-monsters"]);

  await start("letter-garden");
  done = await playOut(world, rev, "letter-garden", (match) => ({ type: match.view.rounds[rev.user.seat].began == null ? "begin" : "done" }));
  assert.ok(done.result.found[rev.user.seat === "a" ? "b" : "a"] >= 3, "a few words of its own");
  assert.ok(!done.view.rounds[rev.user.seat === "a" ? "b" : "a"].skipped?.length, "all of them real ones");
  cover(rows["letter-garden"]);

  // Doodle post: they draw, mochi tries, passes, and starts one back.
  await start("doodle-post");
  const strokes = [[0, 0, 200, 200, 50, 20, 30, 40, 60, 30]];
  let mine = 0;
  await playOut(world, rev, "doodle-post", async (match) => (match.view.drawer !== rev.user.seat ? ((mine += 1), { type: "pass" }) : match.view.phase === "pick" ? { type: "pick", choice: 0 } : match.view.phase === "draw" ? { type: "draw", item: await seal("doodle-post", "drawing", { strokes }), ms: 9000 } : null));
  assert.ok(rev.said().some((line) => brain.lines.doodle.includes(line)) && mine === 1, "one back, theirs to guess (and they passed)");
  cover(rows["doodle-post"]);

  // Made for each other: it opens what they made, and makes one back where it can.
  await start("teacup-shuffle", { cup: 1, swaps: [[0, 1], [1, 2], [0, 2]], pace: "gentle" });
  await world.clock.pass(20 * S);
  assert.equal((await rev.match("teacup-shuffle")).startedBy, rev.user.seat === "a" ? "b" : "a", "one hidden for them");
  cover(rows["teacup-shuffle"]);
  await start("fortune-send", { item: await seal("fortune-send", "fortune", { text: "a good day" }) });
  await world.clock.pass(20 * S);
  assert.equal((await rev.match("fortune-send")).startedBy, rev.user.seat === "a" ? "b" : "a", "a fortune back");
  for (const [game, part, made] of [["bouquet-gift", "bouquet", { items: [{ flower: "rose", x: 100, y: 80 }], card: "for mochi" }], ["doll-gift", "outfit", { outfit: { top: "knit" } }]]) {
    await start(game, { item: await seal(game, part, made) });
    await world.clock.pass(20 * S);
    assert.equal((await rev.match(game)).startedBy, rev.user.seat === "a" ? "b" : "a", `${game}: one back`);
  }
  cover(rows["fortune-send"]);

  // A photo puzzle, a mixed colour, a quiz: solved, mixed, answered.
  await start("us-in-pieces", { n: 3, item: await seal("us-in-pieces", "photo", { photo: `media:${rev.user.id}`, text: "us" }) });
  await start("colour-club", { drops: [1, 2, 0, 0, 1, 0], item: await seal("colour-club", "colour", { text: "the sea at six" }) });
  const [key, picks] = [Buffer.alloc(32, 9), [0, 2]];
  const questions = [{ q: "tea or cocoa?", choices: ["tea", "cocoa"] }, { q: "where next?", choices: ["sea", "hills", "home"] }];
  const tags = picks.map((choice, i) => createHmac("sha256", key).update(answerMessage(i, choice)).digest("base64url"));
  await start("quizzes", { choices: [2, 3], tags, item: await seal("quizzes", "quiz", { key: key.toString("base64url"), questions }), answers: await seal("quizzes", "answers", { picks }) });
  await world.clock.pass(40 * S);
  for (const game of ["us-in-pieces", "colour-club", "quizzes"]) assert.equal((await rev.match(game)).status, "done", game);
  cover(rows["colour-club"]);

  // Hush, live: it stays in the game, holds ready and lays its cards, until the hearts or the levels are over.
  await rev.duo("POST", "/here", { game: "hush" });
  await start("hush");
  let laid = 0;
  for (let i = 0; i < 4000 && (done = await rev.match("hush")).status === "active"; i += 1) {
    const { view } = done;
    const now = world.clock.now();
    const top = view.pile.at(-1)?.card ?? 0;
    if (view.phase === "ready" && !view.ready[rev.user.seat]) await rev.move(done, { type: "ready", level: view.level });
    else if (view.phase === "play" && view.mine.length && now >= (view.lockUntil ?? 0) && now - view.last.at > Math.max(1200, (view.mine[0] - top) * 330)) await rev.move(done, { type: "play", level: view.level, card: view.mine[0] });
    laid = Math.max(laid, view.pile.filter((card) => card.by !== rev.user.seat).length);
    await rev.duo("POST", "/here", { game: "hush" });
    await world.clock.pass(500);
  }
  assert.ok(done.status === "done" && laid >= 1, "hush was played to its end by both");
  cover(rows.hush);

  // What needs a person: it says so, and four in a row is open instead.
  await start("one-in-common");
  await world.clock.pass(20 * S);
  assert.ok(rev.said().some((line) => brain.lines.liveNo.includes(line)), "says that it needs a person");
  assert.equal((await rev.match("four-in-a-row")).status, "active");
  cover(rows["one-in-common"]);

  assert.deepEqual(refusals(world, rev), [], "no refused move");
  for (const id of Object.keys(DUO_RULES)) assert.ok(PLAYS.includes(id) || DUO_RULES[id].made || id === "one-in-common", `${id}: a game mochi doesn't know`);
});

test("mochi's words in the games are fair ones, whatever the cards", () => {
  for (let i = 0; i < 40; i += 1) {
    const { cards } = deal(Math.random);
    const word = whisperFor([cards[i % 24], cards[(i * 7 + 3) % 24]], cards);
    assert.ok(word && !whisperProblem(word, cards), `${word}`);
  }
  let points = 0;
  const card = { left: "cosy", right: "chaotic" };
  for (let target = 4; target <= 96; target += 4) points += pointsFor(dialGuess(card, dialClue(card, target)), target);
  assert.ok(points > 20, `its own clue is understood (${points})`);
  assert.ok(sameWord(middleWord(["beach", "sun"]), "summer"));
  assert.equal(wordProblem(middleWord(["summer", "summers"]), ["summer", "summers"]), "");
});

// ---------- the papers beside it ----------

test("every row of the table has its test, and the README shows the table as it is", () => {
  assert.deepEqual(ROWS.map((row) => row.key).filter((key) => !covered.has(key)), []);
  assert.equal(new Set(ROWS.map((row) => row.key)).size, ROWS.length);
  const readme = readFileSync(path.join(HERE, "../tools/demo-partner/README.md"), "utf8").replaceAll("\r\n", "\n");
  assert.ok(readme.includes(markdown()), "node tools/demo-partner/table.mjs prints it");
});

test("the hosting files fit together", () => {
  const at = (file) => path.join(HERE, "../tools/demo-partner", file);
  const start = readFileSync(at("start.sh"), "utf8");
  assert.ok(start.startsWith("#!/bin/sh\n") && !start.includes("\r"), "start.sh has unix line ends");
  const railway = JSON.parse(readFileSync(at("railway.json"), "utf8"));
  assert.equal(railway.deploy.healthcheckPath, "/health");
  assert.equal(railway.build.dockerfilePath, "tools/demo-partner/Dockerfile");
  const docker = readFileSync(at("Dockerfile"), "utf8");
  for (const word of ["core-rpc", "start.sh", "DEMO_PARTNER_DIR", "DEMO_PARTNER_CORE"]) assert.ok(docker.includes(word), word);
  assert.doesNotMatch(docker, /DEMO_PARTNER_(?:KEY|LINK)\s*=/, "no secret is baked in");
});
