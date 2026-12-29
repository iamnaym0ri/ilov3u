// mochi's house: every space it keeps, from a fresh invite to the day it's over. A visit to the review link gets a mochi of
// its own; each space is looked at on its own, so one reviewer's answers never hold another's up. What it keeps is on disk
// after every step, so a restart goes on where it was. And it checks itself: a pair of its own accounts writes to each other
// through everything a reviewer's message goes through, and /health says when that last worked.
// Everything it touches (core, API, clock, disk) is handed in, so scripts/test-mochi.mjs can drive it without any of them.
import { randomBytes, randomUUID } from "node:crypto";
import { CARD_LINE, NAME, WRITE_GAP_MS, gentle, lateLine, line, lines, newActions, plan, streakLine, topicOf } from "./brain.mjs";
import { WELCOME_WORDS, assetPath, carryOut, dayOf, leave, letterFor } from "./doings.mjs";
import { playTurns } from "./games.mjs";
import { openingMessage, silent, tourPlayed } from "./tour.mjs";
import { pump } from "./core.mjs";
import { todayBody } from "../../shared/checkin.js";

/** The server keeps 12 demo accounts at most (server/routes/demo.js): 6 spaces, 3 waiting invites, 2 for the self-check. */
export const LIMITS = Object.freeze({ spaces: 6, waiting: 3, invitesPerDay: 60, days: 14, quietMs: 30 * 60_000 });
export const POLL_MS = 2000;
const LOOK_AT_SPACE_MS = 10_000;
/** Later than this, an answer says that it's late; and what was meant for ten seconds later isn't sent any more. */
const LATE_MS = 10 * 60_000;
const DUE_MS = 3 * 60_000;
const WEATHER_MS = 2 * 3_600_000;
export const CHECK = Object.freeze({ every: 10 * 60_000, again: 60_000, patience: 45_000, fresh: 30 * 60_000, start: 4 * 60_000, giveUp: 3 });

const msOf = (at) => (at > 1e12 ? at : at * 1000);
const between = (lo, hi) => lo + Math.random() * (hi - lo);

/**
 * `parts`: { core (core.mjs startCore), apiOf (account) → { json, raw }, demo (route, body) → { status, data }, upload (acct's
 * api, file, extras) → a media entry, presenceOf (account) → { keep, close }, dirOf (acct), wipe (acct), state, save (now?),
 * picture (data URL), now, pause, log, closing (the review is over: every space is left, every account deleted, no new ones) }.
 */
export function openHouse(parts) {
  const { core, apiOf, demo, upload, presenceOf = () => null, dirOf = (acct) => acct, wipe = () => {}, state, save, picture, now = Date.now, pause, log = () => {}, closing = false } = parts;
  state.accounts ??= {};
  state.invites ??= {};
  state.check ??= {};
  // (Written by an older mochi: what it didn't keep yet.)
  for (const a of Object.values(state.accounts)) for (const [field, empty] of [["seen", []], ["counters", {}], ["mine", {}], ["games", {}], ["later", []], ["memo", {}]]) a[field] ??= empty;
  const startedAt = now();
  let lastTickAt = null;
  const accounts = () => Object.values(state.accounts);
  const guests = () => accounts().filter((a) => !a.check);

  /** The self-check's own pair is one word in the log ("own-pair:answered"): scripts/ios-flow.mjs counts " answered " there. */
  const tell = (a, what, ...words) => log(a.check ? `own-pair:${what.replaceAll(" ", "-")}` : what, a.acct, ...words);

  const opened = new Set();
  core.onRestart?.(() => opened.clear());
  const locks = new Map();
  /** One thing at a time per account (the core's outbox and the answers share it). */
  function withAccount(acct, task) {
    const run = (locks.get(acct) ?? Promise.resolve()).then(task, task);
    locks.set(acct, run.catch(() => {}));
    return run;
  }

  async function open(a) {
    if (opened.has(a.acct)) return;
    await core.call("open", { acct: a.acct, dir: dirOf(a.acct), storeKey: a.storeKey });
    opened.add(a.acct);
  }
  async function drive(a) {
    await open(a);
    await pump(core, a.acct, apiOf(a));
  }
  /** One space's hands (doings.mjs). */
  function handsOf(a) {
    const op = async (name, args) => {
      await open(a);
      const result = await core.call(name, { acct: a.acct, ...args });
      await drive(a);
      return result;
    };
    const send = (kind, body, { media = null, visibleAt = null } = {}) => op("send", { kind, body, media, visibleAt });
    return {
      a,
      now,
      pause,
      op,
      send,
      post: (route, body) => apiOf(a).json("POST", route, body),
      upload: (file, extras) => upload(apiOf(a), file, extras),
      /** mochi's own one-per-person item, edited forward. */
      async setOwn(name, kind, body) {
        if (a.mine[name]) await op("edit", { item: a.mine[name], body });
        else a.mine[name] = await send(kind, body);
        save();
      },
    };
  }

  // ---------- a visit: a fresh invite ----------

  async function newAccount(extra = {}) {
    const res = await demo("sign-in", { device: { platform: "web", label: NAME } });
    if (res.status !== 201) throw Object.assign(new Error(`the server gave no demo account (${res.status})`), { full: res.status === 429 });
    const s = res.data;
    const a = { acct: `m${s.userId.slice(0, 8)}`, userId: s.userId, storeKey: randomBytes(32).toString("base64"), createdAt: now(), session: { access: s.accessToken, refresh: s.refreshToken, deviceId: s.deviceId }, seen: [], counters: {}, mine: {}, games: {}, later: [], memo: { tour: { done: [] } }, ...extra };
    state.accounts[a.acct] = a;
    save(true); // (an account the server has and mochi forgot would hold one of the twelve places for ever)
    await withAccount(a.acct, async () => {
      await open(a);
      await core.call("signup", { acct: a.acct, account: a.userId, device: a.session.deviceId });
      await drive(a);
    });
    return a;
  }
  async function inviteFrom(a) {
    return withAccount(a.acct, async () => {
      const invite = await core.call("invite", { acct: a.acct, card: { name: NAME, picture, line: CARD_LINE } });
      const put = await apiOf(a).json("POST", "/invites", { id: invite.inviteId, card: invite.card, offer: invite.offer });
      if (put.status !== 201) throw new Error(`POST /invites answered ${put.status}`);
      a.invite = { id: invite.inviteId, expiresAt: put.data?.expiresAt ?? new Date(now() + 86_400_000).toISOString() };
      save(true);
      return invite.link;
    });
  }

  let door = Promise.resolve();
  /** One visitor at a time through the door, so two at once can't take the same place. { link } or { busy: true }. */
  function newInvite() {
    const run = door.then(async () => {
      if (closing) return { closed: true, why: "closed for good" };
      const today = dayOf(now());
      if ((state.invites[today] ?? 0) >= LIMITS.invitesPerDay) return { busy: true, why: "enough invites for today" };
      // A page opened again (or a link preview) mustn't use the places up: the oldest waiting invite goes. One that was
      // just taken isn't waiting any more, though: it's looked at first.
      for (;;) {
        const waiting = guests().filter((a) => !a.pairedAt).sort((x, y) => x.createdAt - y.createdAt);
        if (waiting.length < LIMITS.waiting) break;
        const oldest = waiting[0];
        await withAccount(oldest.acct, async () => {
          if (!oldest.pairedAt) await checkPairing(oldest).catch(() => null);
          if (!oldest.pairedAt && state.accounts[oldest.acct]) await forget(oldest, "a newer invite");
        });
        if (!oldest.pairedAt && state.accounts[oldest.acct]) return { busy: true, why: "an old invite can't be let go" };
      }
      // All places taken: whoever has been silent longest gives theirs up, but never one who was here just now.
      const paired = guests().filter((a) => a.pairedAt);
      if (paired.length >= LIMITS.spaces) {
        const quiet = paired.sort((x, y) => (x.heardAt ?? x.pairedAt) - (y.heardAt ?? y.pairedAt))[0];
        if (now() - (quiet.heardAt ?? quiet.pairedAt) < LIMITS.quietMs) return { busy: true, why: "every place is in use" };
        await withAccount(quiet.acct, () => leaveSpace(quiet, "silent the longest, and a new reviewer came"));
        if (state.accounts[quiet.acct]) return { busy: true, why: "a quiet space can't be let go" };
      }
      const a = await newAccount();
      let link;
      try {
        link = await inviteFrom(a);
      } catch (error) {
        await withAccount(a.acct, () => forget(a, "its invite failed")).catch(() => null);
        throw error;
      }
      state.invites = { [today]: (state.invites[today] ?? 0) + 1 };
      save();
      log("invite made", a.acct);
      return { link };
    });
    door = run.catch(() => null);
    return run.catch((error) => {
      if (!error.full) throw error;
      return { busy: true, why: error.message };
    });
  }

  // ---------- pairing, and the welcome ----------

  async function checkPairing(a) {
    const space = await apiOf(a).json("GET", "/space");
    const reply = space.data?.pairing?.reply;
    if (!reply) {
      if (space.status === 200 && a.invite && Date.parse(a.invite.expiresAt) < now()) await forget(a, "the invite ran out");
      return;
    }
    await open(a);
    // (Stopped halfway the last time? Then the core has used its invite already, and only the rest is left.)
    await core.call("finishPairing", { acct: a.acct, reply }).catch((error) => (/no invite/i.test(error.message) ? null : Promise.reject(error)));
    await drive(a);
    const after = await apiOf(a).json("GET", "/space");
    a.partnerId = after.data?.space?.partner?.id ?? null;
    if (!a.partnerId) throw new Error("paired, but the space doesn't say with whom yet");
    // What came with the join (their card, their settings) is how they are, not something they did.
    await core.call("sync", { acct: a.acct });
    await drive(a);
    for (const action of newActions(await core.call("items", { acct: a.acct }), new Set(a.seen))) {
      a.seen.push(action.key);
      note(a, action.item);
    }
    a.pairedAt = now();
    a.heardAt = now();
    a.welcomed = 0;
    save(true);
    tell(a, "paired");
  }
  /** What the brain compares later things with: their card, their chat look, whether their distance is on. */
  function note(a, item) {
    if (["profile", "look", "distance"].includes(item.kind)) plan({ item }, { counters: {}, memo: a.memo, now: now(), mineIds: new Set() });
  }

  /** The space as they find it, one small step at a time. The first is what mochi is; the self-check's pair needs no more. */
  const WELCOME = [
    (h) => h.send("chat", { type: "text", text: openingMessage(), clientId: randomUUID() }),
    async (h) => {
      if (!h.a.mine.profile) h.a.mine.profile = await h.send("profile", { name: NAME, picture, line: CARD_LINE });
    },
    async (h) => {
      if (!h.a.mine.mood) h.a.mine.mood = await h.send("mood", todayBody({ feeling: "happy", battery: 8 }, { day: dayOf(now()), zone: "UTC", now: now() }));
    },
    (h) => carryOut(h, { do: "ownSignals" }),
    (h) => h.send("letter", letterFor(WELCOME_WORDS.letter)),
    (h) => h.send("letter", letterFor(WELCOME_WORDS.tomorrow), { visibleAt: Math.floor(now() / 1000) + 86_400 }),
    ...WELCOME_WORDS.jar.map((text) => (h) => h.send("jar", { jar: h.a.partnerId, text, feelings: [] })),
    // A small shrine for them: flowers in a crochet frame (mochi has no picture of them, so no face), a caption, three
    // pins and a lit candle; one notice for all of it.
    async (h) => {
      const file = await h.upload(assetPath("for-you.png"), { role: "full", mime: "image/png", part: 0, width: 384, height: 384 });
      const photo = await h.send("media", {}, { media: { files: [file] } });
      await h.send("shrine_hero", { photo: `media:${photo}`, frame: "crochet", focus: "center", setAt: now() });
    },
    (h) => h.send("shrine_bio", { lines: [WELCOME_WORDS.caption] }),
    ...["reasons", "favourites", "coupons"].map((about) => (h) => h.send("pin", { type: "note", about, items: [...WELCOME_WORDS[about]], setAt: now() })),
    (h) => leave(h, "candle", { quiet: true }),
    (h) => h.send("shrine_notice", { part: "shrine", count: 6, setAt: now() }),
  ];
  async function welcome(a) {
    const hands = handsOf(a);
    const steps = a.check ? WELCOME.slice(0, 2) : WELCOME;
    while ((a.welcomed ?? steps.length) < steps.length) {
      try {
        await steps[a.welcomed](hands);
      } catch (error) {
        // Tried again on the next look; what the core refuses three times is left out, so the rest still comes.
        a.stuck = (a.stuck ?? 0) + 1;
        if (a.stuck < 3) throw error;
        log("a part of the welcome was left out", a.acct, a.welcomed, error.message);
      }
      a.stuck = 0;
      a.welcomed += 1;
      save();
      // Whoever says hi while the rest is still on its way doesn't wait for it.
      if (a.welcomed < steps.length) await answerNew(a);
    }
  }

  // ---------- answers ----------

  /** What waits for a locked phone, sent when its ten seconds are over. */
  async function sendDue(a) {
    for (const due of [...(a.later ?? [])]) {
      if (due.at > now()) continue;
      a.later.splice(a.later.indexOf(due), 1);
      save();
      if (now() - due.at > DUE_MS) {
        tell(a, "too late for", due.do.do);
        continue;
      }
      await carryOut(handsOf(a), due.do);
      tell(a, "sent as said", due.do.do);
    }
  }
  const waitingFor = (a) => Math.min(...(a.later ?? []).map((due) => due.at));

  async function answerNew(a) {
    await sendDue(a);
    await core.call("sync", { acct: a.acct });
    await drive(a);
    await answerAll(a, await core.call("items", { acct: a.acct }));
  }

  /** What mochi does about `action`: { key, doings, held, done } (`done`: how many of them are out). */
  function decide(a, action, mineIds, thisLook) {
    const { item } = action;
    const at = msOf(item.updatedAt ?? item.createdAt ?? 0);
    const text = item.kind === "chat" && !action.edited && !action.unsent && (item.body?.type ?? "text") === "text" ? item.body?.text : null;
    if (text != null) a.memo.firstChat ??= item.id;
    const planned = plan(action, { counters: a.counters, memo: a.memo, now: now(), mineIds });
    // A new day's first message keeps the streak company: said instead of the usual line, never beside it.
    const theirs = item.kind === "chat" ? a.lastTheirDay : null;
    if (item.kind === "chat") a.lastTheirDay = dayOf(at);
    if (text != null && theirs && theirs === dayOf(at - 86_400_000) && ["general", "hello", "morning"].includes(topicOf(text))) {
      const said = planned.find((d) => d.do === "chat" && !d.must);
      if (said) said.text = streakLine(a.counters);
    }
    // The gentle limits: the same kind again within a minute, or a flood, gets a heart.
    const { doings, held } = gentle(action, planned, a.memo, thisLook);
    if (now() - at > LATE_MS && !held && !thisLook.sorry) {
      const words = doings.find((d) => d.do === "chat" && d.text && !d.after);
      if (words) {
        words.text = lateLine(words.text);
        thisLook.sorry = true;
      }
    }
    return { key: action.key, doings, held, done: 0, tries: 0 };
  }

  async function answerAll(a, items) {
    const mineIds = new Set(items.filter((i) => i.mine).map((i) => i.id));
    const thisLook = { written: 0, sorry: false };
    const hands = handsOf(a);
    for (const action of newActions(items, new Set(a.seen))) {
      const { item } = action;
      const at = msOf(item.updatedAt ?? item.createdAt ?? 0);
      a.heardAt = Math.max(a.heardAt ?? 0, Math.min(at, now()));
      // Decided once and written down: what failed or was cut short goes on where it stopped, and nothing is said twice.
      const going = a.doing?.key === action.key ? a.doing : (a.doing = decide(a, action, mineIds, thisLook));
      save();
      const { doings, held } = going;
      if (!held && doings.length && !going.done) {
        await pause(between(1000, 2500));
        const since = now() - (a.wroteAt ?? 0);
        if (since < WRITE_GAP_MS) await pause(WRITE_GAP_MS - since);
      }
      while (going.done < doings.length) {
        const { after, ...doing } = doings[going.done];
        try {
          if (after) {
            // Asked for twice, it still comes once.
            if (!a.later.some((due) => due.do.do === doing.do)) a.later.push({ at: now() + after, do: doing });
          } else await carryOut(hands, doing);
        } catch (error) {
          going.tries += 1;
          save();
          if (error.over || going.tries < 3) throw error; // (again on the next look)
          tell(a, "left out after three tries", item.kind, doing.do, error.message);
        }
        going.tries = 0;
        going.done += 1;
        save();
      }
      if (!held && doings.length) a.wroteAt = now();
      if (doings.length) state.lastAnsweredAt = new Date(now()).toISOString();
      a.seen.push(action.key);
      a.doing = null;
      tell(a, "answered", item.kind, doings.map((d) => d.do).join("+") || "nothing", held ? `(${held}: a heart at most)` : "");
      save();
      await sendDue(a);
    }
  }

  // ---------- each look at a space ----------

  async function look(a) {
    if (!state.accounts[a.acct]) return;
    if (closing) return a.pairedAt ? leaveSpace(a, "the review is over") : forget(a, "the review is over");
    if (!a.pairedAt) return checkPairing(a).then(() => (a.pairedAt && state.accounts[a.acct] ? look(a) : null));
    await open(a);
    const st = await core.call("status", { acct: a.acct });
    let closed = st.closed || st.removed;
    if (!closed && now() - (a.spaceAt ?? 0) > LOOK_AT_SPACE_MS) {
      const space = await apiOf(a).json("GET", "/space");
      a.spaceAt = now();
      closed = space.status === 200 && (!space.data?.space || space.data.space.status !== "active");
    }
    // They left, blocked mochi or deleted their account: nothing is said, and nothing of it stays.
    if (closed) return forget(a, "the space closed");
    if (now() - a.pairedAt > LIMITS.days * 86_400_000) return leaveSpace(a, `${LIMITS.days} days`);
    // Here, like a partner with the app open: the chat header says "active".
    if (!a.check) presenceOf(a)?.keep();
    if (a.check === "tester") return core.call("sync", { acct: a.acct }).then(() => drive(a));
    await answerNew(a);
    await welcome(a);
    if (a.check) return;
    // Distance stays on: its weather is made up afresh every two hours, its spot is shared again well before a day is over.
    if (a.distanceAt && now() - a.distanceAt > WEATHER_MS) await carryOut(handsOf(a), { do: "distance" });
    // The games every 3 seconds (by the clock: a look can take longer), every look while a live one is on.
    if (a.fastGames || now() - (a.gamesAt ?? 0) > 3000) {
      a.gamesAt = now();
      const hands = handsOf(a);
      a.fastGames = await playTurns({
        api: apiOf(a),
        memory: a,
        lines,
        now,
        line: (kind) => line(kind, a.counters),
        send: hands.send,
        item: (id) => core.call("item", { acct: a.acct, item: id }),
        say: (text) => hands.send("chat", { type: "text", text, clientId: randomUUID() }),
        /** The last of the five things to try: said once, after mochi's first move. */
        tour() {
          if (silent(a.heardAt ?? 0, now())) return null;
          const step = tourPlayed(a.memo);
          step?.take();
          return step?.text ?? null;
        },
        log: (what) => log(what, a.acct),
      });
      save();
    }
  }

  /** mochi leaves a space of its own accord, as the app's "leave" does. */
  async function leaveSpace(a, why) {
    await open(a)
      .then(() => core.call("close", { acct: a.acct, block: false }))
      .then(() => drive(a))
      .catch(() => null);
    return forget(a, why);
  }
  /** A space that's over (left, blocked, deleted, 14 days, an invite never taken): its demo account goes, and all it kept. */
  async function forget(a, why) {
    tell(a, "closing", why);
    if (!a.pairedAt && a.invite?.id) await apiOf(a).json("DELETE", `/invites/${a.invite.id}`).catch(() => null);
    const res = await demo("delete", { userId: a.userId }).catch(() => null);
    if (!res || (res.status !== 200 && res.status !== 404)) return; // (again on the next look)
    await core.call("drop", { acct: a.acct }).catch(() => null);
    presenceOf(a)?.close();
    opened.delete(a.acct);
    delete state.accounts[a.acct];
    save(true);
    wipe(a.acct);
  }

  // ---------- the self-check ----------

  const pair = () => ({ mochi: accounts().find((a) => a.check === "mochi"), tester: accounts().find((a) => a.check === "tester") });
  /** Two accounts of mochi's own, paired as a reviewer pairs: one is an ordinary mochi, the other one tries it. */
  async function makePair() {
    for (const a of accounts().filter((x) => x.check)) await withAccount(a.acct, () => leaveSpace(a, "a new self-check"));
    if (accounts().some((a) => a.check)) throw new Error("the old self-check can't be let go");
    const mochi = await newAccount({ check: "mochi" });
    const link = await inviteFrom(mochi);
    const tester = await newAccount({ check: "tester" });
    await withAccount(tester.acct, async () => {
      const id = await core.call("inviteIdOf", { link });
      const found = await apiOf(tester).json("GET", `/invites/${id}`);
      if (found.status !== 200) throw new Error(`its own invite answered ${found.status}`);
      const reply = await core.call("acceptInvite", { acct: tester.acct, link, offer: found.data.offer });
      const accepted = await apiOf(tester).json("POST", `/invites/${id}/accept`, { reply });
      if (accepted.status !== 200) throw new Error(`accepting its own invite answered ${accepted.status}`);
      await drive(tester);
      Object.assign(tester, { pairedAt: now(), partnerId: mochi.userId });
      save(true);
    });
  }
  const theirs = async (a) => {
    await core.call("sync", { acct: a.acct });
    await drive(a);
    return (await core.call("items", { acct: a.acct })).filter((i) => !i.mine && i.kind === "chat" && i.state === "open");
  };
  /** One message all the way: sealed, sent, opened by mochi, answered, and the answer opened. Throws when it doesn't come. */
  async function checkOnce() {
    let { mochi, tester } = pair();
    if (!mochi || !tester || !tester.pairedAt || now() - tester.pairedAt > (LIMITS.days - 1) * 86_400_000) {
      await makePair();
      ({ mochi, tester } = pair());
    }
    const began = now();
    // First what mochi says by itself after pairing, then the answer to a message.
    const ask = async (enough) => {
      while (now() - began < CHECK.patience * 2) {
        if (await withAccount(tester.acct, async () => enough(await theirs(tester)))) return;
        await pause(POLL_MS);
      }
      throw new Error("no answer came");
    };
    await ask((items) => items.length > 0);
    const known = new Set((await withAccount(tester.acct, () => theirs(tester))).map((i) => i.id));
    const sent = now();
    await withAccount(tester.acct, () => handsOf(tester).send("chat", { type: "text", text: "a check: does an answer come?", clientId: randomUUID() }));
    await ask((items) => items.some((i) => !known.has(i.id)));
    return now() - sent;
  }
  let checking = false;
  async function selfCheck() {
    const c = state.check;
    if (checking || (c.nextAt ?? 0) > now()) return;
    checking = true;
    try {
      const took = await checkOnce();
      Object.assign(c, { okAt: now(), tookMs: took, fails: 0, why: null, nextAt: now() + CHECK.every });
      log("self-check: an answer came in", took, "ms");
    } catch (error) {
      c.fails = (c.fails ?? 0) + 1;
      Object.assign(c, { failedAt: now(), why: error.message, nextAt: now() + CHECK.again * Math.min(10, c.fails) });
      log("self-check failed", c.fails, error.message);
      // Perhaps only its own pair is broken: a new one after three.
      if (c.fails % CHECK.giveUp === 0) for (const a of accounts().filter((x) => x.check)) await withAccount(a.acct, () => leaveSpace(a, "the self-check failed")).catch(() => null);
    } finally {
      checking = false;
      save();
    }
  }

  // ---------- the loop, and how it is ----------

  const looking = new Set();
  /** One round: every space gets a look that isn't having one. Returns how long to wait for the next. */
  let emptied = false;
  function tick() {
    lastTickAt = now();
    for (const a of accounts()) {
      if (looking.has(a.acct) || (a.restUntil ?? 0) > now()) continue;
      looking.add(a.acct);
      withAccount(a.acct, () => look(a))
        .then(
          () => {
            a.fails = 0;
            a.restUntil = 0;
          },
          async (error) => {
            // Longer and longer between two tries, a minute at most: the server may be down for a while.
            a.fails = (a.fails ?? 0) + 1;
            a.restUntil = now() + Math.min(60_000, 1000 * 2 ** a.fails);
            log("look failed", a.fails, a.acct, error.message);
            // Its session is over for good (three times the same answer): it can't come back, so its place is given free.
            if (error.over && a.fails >= 3) await withAccount(a.acct, () => forget(a, "its session is over")).catch(() => null);
          },
        )
        .finally(() => looking.delete(a.acct));
    }
    if (closing) {
      if (!accounts().length && !emptied) log("everything is closed and deleted: mochi can be switched off now");
      emptied = !accounts().length;
      return POLL_MS;
    }
    selfCheck();
    const soonest = Math.min(...accounts().filter((a) => !a.fails).map(waitingFor)) - now();
    return Math.max(200, Math.min(accounts().some((a) => a.fastGames) ? 700 : POLL_MS, soonest));
  }
  let running = false;
  async function run() {
    running = true;
    while (running) await pause(tick());
  }

  const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
  /** How it is, with nothing private. `ok`: it's looking after its spaces, and an answer came all the way not long ago. */
  function health() {
    const c = state.check;
    const awake = lastTickAt !== null && now() - lastTickAt < 60_000;
    const fresh = Boolean(c.okAt) && now() - c.okAt < CHECK.fresh;
    const starting = now() - startedAt < CHECK.start;
    return {
      ok: awake && (closing || fresh || starting),
      ...(closing ? { closing: true, left: accounts().length } : {}),
      startedAt: iso(startedAt),
      lastTickAt: iso(lastTickAt),
      lastAnsweredAt: state.lastAnsweredAt ?? null,
      lastEndToEndAt: iso(c.okAt),
      endToEndMs: c.tookMs ?? null,
      lastFailure: c.why ? { at: iso(c.failedAt), why: c.why } : null,
      spaces: guests().filter((a) => a.pairedAt).length,
      places: LIMITS.spaces,
      waitingInvites: guests().filter((a) => !a.pairedAt).length,
      failing: accounts().filter((a) => (a.fails ?? 0) >= 3).length,
    };
  }

  return { newInvite, tick, run, stop: () => (running = false), health, look: (a) => withAccount(a.acct, () => look(a)), selfCheck };
}
