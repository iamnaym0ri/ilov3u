// A small world for mochi's tests (scripts/test-mochi.mjs), without the core, the server, a network or real time: people
// with accounts, spaces with items in the core's form, invites, and the games refereed by their own rules (shared/duo). Each
// body is checked as the core checks it (core/crates/ilov3u-core/src/items.rs), so a body the real core refuses fails here.
// Time only passes when a test says so, and never while something is still going on.
import { randomUUID } from "node:crypto";
import { DUO_RULES } from "../../shared/duo/index.js";
import { checkDrawing } from "../../shared/duo/drawing.js";
import { SEATS, other, plainView } from "../../shared/duo/kit.js";
import { PLAY_PARTS } from "../../shared/duo/sealed.js";
import * as doodle from "../../shared/duo/doodle-post.js";
import * as monsters from "../../shared/duo/folded-monsters.js";

/** What a phone checks a game's drawing with before it goes. */
const MOVE_LIMITS = { "doodle-post": { height: doodle.SIDE, limits: doodle.LIMITS }, "folded-monsters": { height: monsters.PANEL, limits: monsters.LIMITS } };

// ---------- time ----------

export function makeClock(start = Date.parse("2026-12-29T10:00:00Z")) {
  let t = start;
  let timers = [];
  const still = async () => {
    for (let i = 0; i < 3; i += 1) await new Promise((r) => setImmediate(r));
  };
  return {
    now: () => t,
    pause: (ms) => new Promise((resolve) => timers.push({ at: t + Math.max(0, ms), resolve })),
    /** Lets `ms` go by; `until ()`: stops as soon as it's true. Answers whether it was. */
    async pass(ms, until = null) {
      const end = t + ms;
      for (;;) {
        await still();
        if (until?.()) return true;
        const next = timers.reduce((best, each) => (!best || each.at < best.at ? each : best), null);
        if (!next || next.at > end) break;
        timers = timers.filter((each) => each !== next);
        t = Math.max(t, next.at);
        next.resolve();
      }
      t = end;
      await still();
      return Boolean(until?.());
    },
  };
}

// ---------- the core's checks ----------

const chars = (v) => (typeof v === "string" ? [...v].length : 0);
const int = Number.isInteger;
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "");
const isKey = (v) => /^[a-z0-9-]{1,24}$/.test(v ?? "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isRef = (v) => typeof v === "string" && v.startsWith("media:") && UUID.test(v.slice(6));
const CHILDREN = new Set(["reaction", "opened", "memory", "comment"]);
const SOUNDS = ["thinking", "morning", "hug", "kiss", "miss", "night", "water"];
const must = (ok, why) => {
  if (!ok) throw Object.assign(new Error(why), { core: true });
};
const named = (b) => must(chars(b.name) >= 1 && chars(b.name) <= 40 && chars(b.emoji) >= 1 && chars(b.emoji) <= 16 && SOUNDS.includes(b.sound ?? "thinking"), "a named signal has a name, an emoji and a sound");
const CHECKS = {
  chat(b, media) {
    must(["text", "image", "gif", "sticker", "voice", "song"].includes(b.type), "a message is text, image, gif, sticker, voice or song");
    must(chars(b.text) <= 4000 && (b.type !== "text" || chars(b.text) > 0), "a message needs words");
    if (b.drawing) {
      must(b.type === "image" && Array.isArray(b.drawing.strokes) && b.drawing.strokes.length > 0 && JSON.stringify(b.drawing).length <= 96 * 1024, "a drawing is its strokes on a picture");
      must(b.drawing.on === undefined || ["lock", "home"].includes(b.drawing.on), "a drawing is on a lock or a home screen");
    }
    if (b.type === "song") must(/^https:\/\//.test(b.song?.url ?? "") && Object.keys(b.song).join() === "url", "a song card holds its link and nothing else");
    if (b.type === "voice") must(media?.files?.length === 1 && b.voice.peaks.every((p) => p >= 0 && p <= 1), "a voice note has its file and its bars");
  },
  signal: (b) => (b.name === undefined ? must(chars(b.signal) >= 1, "a signal has its key") : named(b)),
  signal_kind: named,
  pin(b) {
    must(["photo", "note", "song", "memory", "drawing"].includes(b.type) && chars(b.text) <= 400, "a pin is a photo, note, song, memory or drawing");
    if (["coupons", "openwhen"].includes(b.about)) must(b.type === "note" && b.items?.length >= 1 && b.items.length <= 8 && b.items.every((line) => line.trim() && chars(line) <= 400), "that isn't a whole pin");
    if (b.photo) must(isRef(b.photo), "a pin's picture is a sealed one");
  },
  shrine_hero: (b) => must(isRef(b.photo), "a picture is a sealed one"),
  shrine_bio: (b) => must(Array.isArray(b.lines), "a caption has lines"),
  comment: (b) => must(typeof b.parent === "string" && chars(b.text) >= 1 && chars(b.text) <= 300, "a comment needs words and what it's on"),
  shrine_notice(b) {
    must(["hero", "pin", "song", "look", "bio", "shrine"].includes(b.part), "a notice names the part that changed");
    must((b.part === "shrine") === (b.count !== undefined) && (b.count === undefined || (int(b.count) && b.count >= 2 && b.count <= 999)), "a batch of changes says how many");
  },
  mood: (b) => must(isDay(b.day) && chars(b.mood) >= 1 && chars(b.mood) <= 40 && int(b.energy) && b.energy >= 0 && b.energy <= 4 && chars(b.note) <= 280, "a check-in"),
  distance: (b) => must(typeof b.on === "boolean", "distance's on or off"),
  screen: (b) => must(["lock", "home"].includes(b.which), "a screen is the lock or the home screen"),
  milestone: (b) => must(chars(b.title) >= 1 && chars(b.title) <= 120 && isDay(b.date) && chars(b.charm) <= 40, "a milestone has a title, a day and a charm"),
  us_title: (b) => must(int(b.setAt) && (b.cleared === true || chars(b.text) <= 24), "the profile's name"),
  play: (b) => must(isKey(b.game) && PLAY_PARTS.includes(b.part) && chars(b.text) <= 200 && JSON.stringify(b).length <= 64 * 1024, "a game's part"),
  pet: (b) => must(["dog", "cat"].includes(b.species) && isKey(b.breed) && isKey(b.collar) && chars(b.name) >= 1 && chars(b.name) <= 12 && int(b.setAt), "a pet"),
  pet_care: (b) => must(UUID.test(b.pet) && int(b.setAt) && ["fed", "water", "stroked", "played", "called"].every((act) => b[act] === undefined || (int(b[act]) && b[act] >= 0)), "a pet's care"),
  day_answer: (b) => must(isDay(b.day) && isKey(b.question) && chars(b.text) >= 1 && chars(b.text) <= 500 && int(b.setAt), "an answer to a day's question"),
  ask: (b) => must(int(b.setAt) && (b.tell === undefined ? isKey(b.question) && (b.pick !== undefined || b.text !== undefined) && (b.pick === undefined || ["i", "you", "a", "b", "skip", "said"].includes(b.pick)) && (b.text === undefined || (chars(b.text) >= 1 && chars(b.text) <= 500)) : int(b.tell?.n) && b.tell.n >= 1 && b.tell.n <= 50 && typeof b.tell.open === "boolean" && [b.question, b.pick, b.text].every((v) => v === undefined)), "an answer in the question game, or its bell"),
  streak_fix: (b) => must(b.days?.length >= 1 && b.days.length <= 3 && b.days.every(isDay) && int(b.setAt), "a mended streak"),
  memory: (b) => must(typeof b.parent === "string", "a memory points at what it keeps"),
  jar: (b) => must(typeof b.text === "string", "a jar note"),
};

// ---------- the world ----------

export function makeWorld({ clock = makeClock(), maxDemo = 12 } = {}) {
  const people = new Map(); // userId → { id, demo, gone, space, seat }
  const accts = new Map(); // acct → userId (the core's open accounts)
  const secrets = new Map(); // link → invite id
  const invites = new Map();
  const spaces = new Map();
  const blocks = new Set();
  const calls = []; // every request and core call, for the tests
  /** What goes wrong on purpose: `(what, detail) => true` fails it. */
  let trouble = () => false;
  const secs = () => Math.floor(clock.now() / 1000);

  const spaceOf = (user) => (user?.space ? spaces.get(user.space) : null);
  const closeSpace = (space) => {
    space.status = "closed";
    for (const id of [space.a, space.b]) {
      const user = people.get(id);
      if (user) user.space = null;
    }
    space.closedFor = new Set([space.a, space.b]);
  };
  const endAccount = (user) => {
    const space = spaceOf(user);
    if (space) closeSpace(space);
    user.gone = true;
    for (const invite of invites.values()) if (invite.by === user.id) invite.canceled = true;
  };

  // ---------- items ----------

  const stateOf = (item) => (item.deleted ? "deleted" : item.visibleAt && item.visibleAt > secs() ? "held" : item.viewed ? "viewed" : "open");
  const copies = new Map(); // one copy for each look of an item: mochi asks every two seconds
  const shown = (item, me) => {
    const state = stateOf(item);
    const key = `${item.id} ${item.version} ${state} ${item.by === me}`;
    if (!copies.has(key)) copies.set(key, copyOf(item, me, state));
    return { ...copies.get(key) };
  };
  const copyOf = (item, me, state) => {
    const hidden = state === "deleted" || (state === "held" && item.by !== me);
    // (Frozen: mochi may read an item, never change it.)
    return deepFreeze(structuredClone({ id: item.id, version: item.version, kind: hidden && state === "held" && item.kind !== "letter" ? null : item.kind, body: hidden ? null : item.body, media: hidden ? null : item.media, mine: item.by === me, state, visibleAt: item.visibleAt, viewOnce: item.viewOnce, createdAt: item.createdAt, updatedAt: item.updatedAt, place: item.place, teaser: hidden && item.kind === "letter" ? { kind: "letter" } : null }));
  };
  const deepFreeze = (value) => {
    if (value && typeof value === "object" && !Object.isFrozen(value)) Object.values(Object.freeze(value)).forEach(deepFreeze);
    return value;
  };
  function put(user, kind, body, { media = null, visibleAt = null, viewOnce = false } = {}) {
    const space = spaceOf(user);
    must(space, "no space");
    CHECKS[kind]?.(body, media);
    if (CHILDREN.has(kind)) {
      const parent = space.items.find((item) => item.id === body.parent);
      must(parent && stateOf(parent) === "open" && !CHILDREN.has(parent.kind), "that item isn't open");
    }
    const item = { id: randomUUID(), kind, body: structuredClone(body), media, by: user.id, version: 1, visibleAt, viewOnce, createdAt: secs(), updatedAt: secs(), place: space.items.length + 1, at: clock.now() };
    space.items.push(item);
    return item.id;
  }
  const child = (user, kind, body) => {
    const old = spaceOf(user)?.items.find((item) => item.kind === kind && item.by === user.id && item.body?.parent === body.parent && !item.deleted);
    if (old && kind === "opened") return old.id;
    if (old) old.deleted = true;
    return put(user, kind, body);
  };

  const ops = {
    open: () => ({}),
    signup: () => null,
    requests: () => [],
    respond: () => null,
    sync: () => null,
    drop: () => null,
    status: ({ user }) => ({ closed: !user.space && Boolean(user.had), removed: false }),
    items: ({ user }) => (spaceOf(user)?.items ?? []).map((item) => shown(item, user.id)),
    item: ({ user, item: id }) => {
      const item = spaceOf(user)?.items.find((each) => each.id === id);
      return item ? shown(item, user.id) : null;
    },
    send: ({ user, kind, body, media, visibleAt, viewOnce }) => put(user, kind, body, { media, visibleAt, viewOnce }),
    edit({ user, item: id, body }) {
      const item = spaceOf(user)?.items.find((each) => each.id === id);
      must(item && item.by === user.id && !item.deleted, "only its author edits an item");
      CHECKS[item.kind]?.(body, item.media);
      Object.assign(item, { body: structuredClone(body), version: item.version + 1, updatedAt: secs(), at: clock.now() });
    },
    delete({ user, item: id }) {
      const item = spaceOf(user)?.items.find((each) => each.id === id);
      must(item && item.by === user.id, "only its author deletes an item");
      Object.assign(item, { deleted: true, updatedAt: secs(), at: clock.now() });
    },
    react: ({ user, parent, reaction }) => child(user, "reaction", { parent, reaction }),
    opened: ({ user, parent }) => child(user, "opened", { parent }),
    read: ({ user, through }) => put(user, "read", { through }),
    viewed({ user, item: id }) {
      const item = spaceOf(user).items.find((each) => each.id === id);
      must(item?.viewOnce, "not a view-once item");
      item.viewed = true;
      item.updatedAt = secs();
    },
    shareLocation: ({ user, body }) => put(user, "location", body),
    invite({ card }) {
      const id = randomUUID().replaceAll("-", "");
      const link = `https://ilov3u.love/pair#${id}secret`;
      secrets.set(link, id);
      return { link, inviteId: id, card, offer: "offer" };
    },
    inviteIdOf: ({ link }) => secrets.get(link),
    acceptInvite: () => "reply",
    finishPairing: ({ user }) => {
      must(!user.finished, "not ready: no invite");
      user.finished = true;
    },
    close: ({ user, block }) => {
      const space = spaceOf(user);
      if (!space) return;
      if (block) blocks.add(user.id);
      closeSpace(space);
    },
  };
  let restarted = null;
  const core = {
    async call(op, args = {}) {
      calls.push({ op, ...args });
      must(ops[op], `no such op ${op}`);
      if (trouble("core", { op, ...args })) throw new Error("the core bridge stopped");
      if (op === "signup") accts.set(args.acct, args.account);
      if (op === "drop") return void accts.delete(args.acct);
      const user = people.get(accts.get(args.acct)) ?? null;
      must(user || ["open", "inviteIdOf"].includes(op), `no account ${args.acct} open`);
      return ops[op]({ ...args, user }) ?? null;
    },
    onRestart: (fn) => (restarted = fn),
    restart: () => restarted?.(),
  };

  // ---------- the server ----------

  const newPerson = (demo) => {
    const user = { id: randomUUID(), demo, gone: false, space: null, seat: null, had: false };
    people.set(user.id, user);
    return user;
  };
  const answer = (status, data = {}) => ({ status, data });
  const demo = async (route, body) => {
    calls.push({ demo: route, ...body });
    if (trouble("demo", { route })) throw new Error("fetch failed");
    if (route === "sign-in") {
      if ([...people.values()].filter((p) => p.demo && !p.gone).length >= maxDemo) return answer(429, { error: "slow_down" });
      const user = newPerson(true);
      return answer(201, { userId: user.id, accessToken: "a", refreshToken: "r", deviceId: randomUUID() });
    }
    const user = people.get(body.userId);
    if (!user?.demo) return answer(404);
    endAccount(user);
    return answer(200, { ok: true });
  };

  function invitesRoute(user, method, id, action, body) {
    if (method === "POST" && !id) {
      invites.set(body.id, { id: body.id, by: user.id, card: body.card, offer: body.offer, expiresAt: clock.now() + 86_400_000 });
      return answer(201, { id: body.id, expiresAt: new Date(clock.now() + 86_400_000).toISOString() });
    }
    const invite = invites.get(id);
    if (!invite) return answer(404, { error: "invite_gone" });
    if (method === "DELETE") {
      invite.canceled = true;
      return answer(200);
    }
    const usable = !invite.canceled && !invite.acceptedBy && invite.expiresAt > clock.now() && !blocks.has(user.id);
    if (!usable) return answer(404, { error: "invite_gone" });
    if (method === "GET") return answer(200, { id, card: invite.card, offer: invite.offer });
    if (action !== "accept" || user.space) return answer(409);
    const space = { id: randomUUID(), a: invite.by, b: user.id, status: "active", items: [], matches: [], here: {} };
    spaces.set(space.id, space);
    invite.acceptedBy = user.id;
    invite.reply = body.reply;
    for (const [seat, who] of [["a", people.get(space.a)], ["b", user]]) Object.assign(who, { space: space.id, seat, had: true });
    return answer(200, { spaceId: space.id, partnerId: space.a });
  }

  // ---------- the games, refereed by their own rules ----------

  const listOf = (turn) => (Array.isArray(turn) ? turn : turn === "both" ? [...SEATS] : SEATS.includes(turn) ? [turn] : []);
  const matchFor = (row, seat) => {
    const rules = DUO_RULES[row.game];
    const done = row.status !== "active";
    return structuredClone({ id: row.id, game: row.game, status: row.status, version: row.version, yourTurn: !done && listOf(row.turn).includes(seat), startedBy: row.startedBy, view: (rules.view ?? plainView)(row.state, seat, { done }), result: row.result ?? null });
  };
  const checkParts = (space, user, ids) => {
    for (const id of ids) {
      const item = space.items.find((each) => each.id === id);
      if (!item || item.by !== user.id || item.kind !== "play") throw Object.assign(new Error("that part isn't yours"), { status: 400 });
      if (item.body.part === "drawing" && MOVE_LIMITS[item.body.game]) checkDrawing(item.body.strokes, MOVE_LIMITS[item.body.game]);
    }
  };
  const presence = (space) => ({ a: space.here.a ?? null, b: space.here.b ?? null, seen: { a: space.here.a ?? null, b: space.here.b ?? null } });
  function duoRoute(user, method, parts, body) {
    const space = spaceOf(user);
    const seat = user.seat;
    const now = clock.now();
    const live = (game) => space.matches.find((row) => row.game === game && row.status === "active") ?? null;
    const oneGame = (game) => answer(200, { match: live(game) || space.matches.some((row) => row.game === game) ? matchFor(live(game) ?? space.matches.findLast((row) => row.game === game), seat) : null, serverNow: now });
    try {
      if (method === "GET" && !parts.length) {
        const games = Object.fromEntries(Object.keys(DUO_RULES).map((id) => {
          const row = live(id);
          return [id, { live: row ? { id: row.id, version: row.version, yourTurn: listOf(row.turn).includes(seat) && (!DUO_RULES[id].presence || now - (space.here[other(seat)] ?? 0) < 20_000), startedBy: row.startedBy } : null }];
        }));
        return answer(200, { me: seat, games });
      }
      if (parts[0] === "here") {
        space.here[seat] = body.game ? now : null;
        return answer(200, { serverNow: now });
      }
      if (parts[0] === "games" && method === "GET") {
        if (DUO_RULES[parts[1]].presence && space.here[seat]) space.here[seat] = now;
        return oneGame(parts[1]);
      }
      if (parts[0] === "games" && parts[2] === "start") {
        const rules = DUO_RULES[parts[1]];
        if (live(parts[1])) return oneGame(parts[1]);
        const options = body?.options ?? {};
        checkParts(space, user, rules.sealedOptions?.(options) ?? []);
        const last = space.matches.findLast((row) => row.game === parts[1] && row.result?.ended !== "abandoned");
        const first = last ? other(last.first) : seat;
        const state = rules.setup({ first, starter: seat, rng: Math.random, now, options, previous: null });
        space.matches.push({ id: randomUUID(), game: parts[1], status: "active", version: 0, state, turn: rules.turn(state), startedBy: seat, first });
        return oneGame(parts[1]);
      }
      const row = space.matches.find((each) => each.id === parts[1]);
      if (!row) return answer(404);
      const rules = DUO_RULES[row.game];
      if (parts[2] === "end") {
        if (row.status === "active") Object.assign(row, { status: "done", turn: null, version: row.version + 1, result: row.version ? { ended: "stopped" } : { ended: "abandoned" } });
        return answer(200, matchFor(row, seat));
      }
      if (row.status !== "active" || (body.version !== row.version && !rules.concurrent)) return answer(409, { match: matchFor(row, seat) });
      checkParts(space, user, rules.sealed?.(body.move) ?? []);
      const outcome = rules.move(structuredClone(row.state), { seat, move: body.move, rng: Math.random, now, presence: presence(space) });
      const done = outcome.done ?? null;
      Object.assign(row, { state: outcome.state, turn: done ? null : rules.turn(outcome.state), version: row.version + 1, status: done ? "done" : "active", result: done });
      return answer(200, matchFor(row, seat));
    } catch (error) {
      if (!error.status) throw error;
      calls.push({ refused: row0(parts, space), why: error.message, by: seat });
      return answer(error.status, { message: error.message });
    }
  }
  const row0 = (parts, space) => (parts[0] === "matches" ? space.matches.find((row) => row.id === parts[1])?.game : parts[1]);

  const apiFor = (userId) => ({
    async json(method, route, body = null) {
      const user = people.get(userId);
      calls.push({ http: `${method} ${route}`, userId });
      if (trouble("http", { method, route, userId })) throw new Error("fetch failed");
      if (user.gone) throw Object.assign(new Error("refresh answered 401"), { over: true });
      const [, root, ...parts] = route.split("/");
      if (root === "space" && parts[0] === "typing") {
        if (spaceOf(user)) spaceOf(user).typing = { by: user.id, at: clock.now() };
        return answer(200);
      }
      if (root === "space") {
        const space = spaceOf(user);
        const taken = [...invites.values()].find((invite) => invite.by === user.id && invite.reply);
        return answer(200, { space: space ? { id: space.id, status: space.status, partner: { id: space.a === user.id ? space.b : space.a } } : null, pairing: taken ? { reply: taken.reply } : null });
      }
      if (root === "invites") return invitesRoute(user, method, parts[0], parts[1], body);
      if (root === "me" && parts[0] === "duo") return spaceOf(user) ? duoRoute(user, method, parts.slice(1), body) : answer(409);
      return answer(404);
    },
    raw: async () => ({ status: 200, bytes: Buffer.alloc(0) }),
  });
  const upload = async (_api, file, extras) => {
    if (trouble("upload", { file })) throw new Error("the upload answered 500");
    return { ...extras, object: randomUUID(), ref: { file } };
  };

  // ---------- a reviewer ----------

  let count = 0;
  /** Somebody with the app: signed up, not paired. */
  async function reviewer() {
    const user = newPerson(false);
    const acct = `rev${(count += 1)}`;
    accts.set(acct, user.id);
    const api = apiFor(user.id);
    const me = {
      user,
      acct,
      api,
      async pair(link) {
        const id = await core.call("inviteIdOf", { link });
        const found = await api.json("GET", `/invites/${id}`);
        if (found.status !== 200) return found;
        return api.json("POST", `/invites/${id}/accept`, { reply: "reply" });
      },
      send: (kind, body, { inSeconds = null, viewOnce = false, media = null } = {}) =>
        core.call("send", { acct, kind, body: kind === "chat" ? { clientId: randomUUID(), ...body } : body, media: media ?? (body.type === "voice" ? { files: [{}] } : null), visibleAt: inSeconds ? secs() + inSeconds : null, viewOnce }),
      edit: (item, body) => core.call("edit", { acct, item, body }),
      unsend: (item) => core.call("delete", { acct, item }),
      react: (parent, reaction) => core.call("react", { acct, parent, reaction }),
      item: (id) => core.call("item", { acct, item: id }),
      leave: ({ block = false } = {}) => core.call("close", { acct, block }),
      deleteAccount: async () => endAccount(user),
      /** What mochi has put in the space (all of it, oldest first), each with the moment it came (`at`, ms). */
      got: () => (spaces.get(user.space)?.items ?? []).filter((item) => item.by !== user.id && !item.deleted).map((item) => ({ ...shown(item, user.id), at: item.at, state: stateOf(item), kind: item.kind, body: item.body })),
      mine: () => (spaces.get(user.space)?.items ?? []).filter((item) => item.by === user.id && !item.deleted),
      partner: () => {
        const space = spaceOf(user);
        return space ? people.get(space.a === user.id ? space.b : space.a) : null;
      },
      said: () => me.got().filter((item) => item.kind === "chat" && item.body.type === "text").map((item) => item.body.text),
      duo: (method, route, body) => api.json(method, `/me/duo${route}`, body),
      match: async (game) => (await api.json("GET", `/me/duo/games/${game}`)).data.match,
      move: async (match, move) => api.json("POST", `/me/duo/matches/${match.id}/move`, { version: match.version, move }),
    };
    return me;
  }

  return { clock, core, demo, apiFor, upload, reviewer, calls, people, spaces, demoAccounts: () => [...people.values()].filter((p) => p.demo && !p.gone).length, fail: (fn) => (trouble = fn ?? (() => false)) };
}
