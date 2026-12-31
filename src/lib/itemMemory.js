// What the core already said, by kind, for as long as the app is open (round 12). Several screens show the same items: the
// hearts are read by the letters, the shrine, the chat and the daily question, the profiles by five places. Before, each asked for
// all of them, and asked again for all of them with every heart that came and every minute. Now a kind crosses the bridge once,
// whole; after that only what the news names does ("changed": its ids), however many screens read it.
//
// - It lives in the page's own memory and nowhere else: these are opened words (lib/persist.js says why they're never kept on
//   the device). "ilov3u:locked" (signed out, the account paused), leaving and starting over empty it at once.
// - It never guesses. The core's news say what changed; what this page writes itself is asked for again too, before its own
//   news come back round. A letter whose time has come is asked for again. After half a day everything is read afresh.
// - Every answer is a new list of the same objects, in the order this phone learned them, as the core gives them. Nobody changes
//   an item: who wants another one makes a new one.
//
// The chat's own messages are thousands, so they're never held whole: only the newest of each kind (`last`), which the chat, the
// tab's count and the drawing for the lock screen all look at with every message. Older ones are read in pages (lib/chat.js).

/** More ids than this at once: the kinds are read whole again, in one go. */
const MANY = 40;
/** How many of the newest messages are at hand. */
const TAIL = 60;
const FRESH_MS = 12 * 3_600_000;
/** A catch-up for something still waiting: at most one in this long, and so many for one item. */
const TRY_MS = 5_000;
const TRIES = 6;
/** Kept things opened one by one (`known`). */
const MOST_SINGLES = 3000;

/** The kind an item is listed under: a letter that waits says it on its envelope. */
export const kindOf = (item) => item?.kind ?? item?.teaser?.kind ?? null;
const byPlace = (a, b) => (a.place ?? 0) - (b.place ?? 0);

/** `read({ kinds, limit })` and `open(id)` ask the core; `ready()` resolves whether its news are heard (without them nothing is kept);
 * `catchUp()` has it fetch what waits. */
export function createItemMemory({ read, open, ready = async () => true, catchUp = () => {}, now = Date.now }) {
  const held = new Map(); // kind → { items: Map(id → item), at }
  const tails = new Map(); // kind → the same for its newest only, { items, whole: there are no older ones, at }
  const loading = new Map(); // kind → promise
  const singles = new Map(); // id → promise of an item
  const lists = new Map(); // the lists made of them, until something changes
  const trails = [];
  let news = []; // [{ ids: Set, kinds: Set }]: named, not read yet
  const tries = new Map(); // id → { n, at }: catch-ups asked for because it was still waiting
  let bringing = null;
  let era = 0; // goes up when everything is forgotten: what was asked before belongs to nobody

  function forget() {
    era += 1;
    held.clear();
    tails.clear();
    loading.clear();
    singles.clear();
    lists.clear();
    tries.clear();
    trails.forEach((one) => one.anew());
    news = [];
    bringing = null;
  }

  function put(item) {
    const kind = kindOf(item);
    let had = false;
    for (const [name, { items }] of held) {
      if (!items.has(item.id)) continue;
      // (A new version that can't be read yet stays where it was, as in the core.)
      if (name === kind || kind === null) had = Boolean(items.set(item.id, item));
      else items.delete(item.id);
    }
    if (!had && kind) held.get(kind)?.items.set(item.id, item);
    for (const [name, { items, whole }] of tails) {
      if (items.has(item.id) || (name === kind && (whole || item.place > oldest(items)))) items.set(item.id, item);
    }
  }
  const oldest = (items) => Math.min(...[...items.values()].map((item) => item.place ?? 0));
  const here = (kind) => held.has(kind) || tails.has(kind);
  const drop = (id) => [held, tails].forEach((kept) => kept.forEach(({ items }) => items.delete(id)));
  const find = (id) => {
    for (const kept of [held, tails]) for (const { items } of kept.values()) if (items.has(id)) return items.get(id);
    return null;
  };

  /** Reads whole kinds, together; or the newest of one (`limit`). */
  function load(kinds, limit = 0) {
    const from = era;
    const asked = read({ kinds, ...(limit ? { limit } : {}) }).then(
      (items) => {
        if (from !== era) return;
        const made = new Map(kinds.map((kind) => [kind, { items: new Map(), at: now(), whole: items.length < limit }]));
        for (const item of items) made.get(limit ? kinds[0] : kindOf(item))?.items.set(item.id, item);
        for (const [kind, one] of made) (limit ? tails : held).set(kind, one);
        lists.clear();
        kinds.forEach((kind) => loading.delete(kind));
      },
      (error) => {
        if (from === era) kinds.forEach((kind) => loading.delete(kind));
        throw error;
      },
    );
    kinds.forEach((kind) => loading.set(kind, asked));
    asked.catch(() => {});
  }

  const waitsFor = (kinds) => news.some((one) => kinds.some((kind) => one.kinds.has(kind) && here(kind)));

  /** Takes in what the news named, for the kinds that are here. */
  async function bring() {
    const from = era;
    const ids = new Set();
    const kinds = new Set();
    const later = [];
    for (const one of news) {
      const now = [...one.kinds].filter(here);
      const coming = [...one.kinds].filter((kind) => loading.has(kind));
      if (now.length) {
        now.forEach((kind) => kinds.add(kind));
        one.ids.forEach((id) => ids.add(id));
      }
      if (coming.length) later.push({ ids: one.ids, kinds: new Set(coming) });
    }
    news = later;
    if (!ids.size) return;
    try {
      if (ids.size > MANY) throw new Error("many");
      // What's new is the last this phone learned: one question brings it, and only what's older is asked for by its id.
      const last = await read({ kinds: [...kinds], limit: ids.size });
      if (from !== era) return;
      const named = new Map(last.filter((item) => ids.has(item.id)).map((item) => [item.id, item]));
      const older = await Promise.all([...ids].filter((id) => !named.has(id)).map(async (id) => [id, await open(id)]));
      if (from !== era) return;
      for (const [id, item] of [...named, ...older]) {
        if (item) put(item);
        else drop(id);
      }
      // (Still "waiting" for its words, as a letter is the moment its time comes: a catch-up fetches them now, not the core's next
      // one up to a minute later, while the letter is in no list. Its news follow.)
      // Never round in circles (offline, a server clock behind): one every TRY_MS at most, TRIES for an item, then the core's minute.
      if ([...named.values()].filter((item) => item.state === "waiting" && mayTry(item.id)).length) Promise.resolve().then(catchUp).catch(() => {});
    } catch {
      if (from !== era) return;
      // Read whole again by whoever asks next.
      kinds.forEach((kind) => (held.delete(kind), tails.delete(kind)));
    }
    lists.clear();
  }

  function mayTry(id) {
    const last = tries.get(id) ?? { n: 0, at: -Infinity };
    if (last.n >= TRIES || now() - last.at < TRY_MS) return false;
    tries.delete(id);
    tries.set(id, { n: last.n + 1, at: now() });
    if (tries.size > MOST_SINGLES) tries.delete(tries.keys().next().value);
    return true;
  }

  async function settle(kinds) {
    for (let i = 0; i < 6 && (bringing || waitsFor(kinds)); i += 1) {
      const from = era;
      bringing ??= bring().finally(() => {
        if (from === era) bringing = null;
      });
      await bringing;
    }
  }

  const due = (item) => item.state === "held" && item.visibleAt != null && item.visibleAt * 1000 <= now();

  /** Every item of `kinds`, as the core's own `items({ kinds })`. */
  async function get(kinds) {
    const from = era;
    if (!(await ready())) return read({ kinds });
    for (const kind of kinds) if (now() - (held.get(kind)?.at ?? Infinity) > FRESH_MS) held.delete(kind);
    for (const kind of kinds) {
      const opening = held.has(kind) ? [...held.get(kind).items.values()].filter(due) : [];
      if (opening.length) news.push({ ids: new Set(opening.map((item) => item.id)), kinds: new Set([kind]) });
    }
    // (Everything forgotten meanwhile: the core answers for itself, and nothing of it is kept.)
    for (let i = 0; i < 4 && from === era; i += 1) {
      const missing = kinds.filter((kind) => !held.has(kind) && !loading.has(kind));
      if (missing.length) load(missing);
      await Promise.all(kinds.map((kind) => loading.get(kind)));
      await settle(kinds);
      if (from !== era) break;
      if (kinds.every((kind) => held.has(kind)) && !waitsFor(kinds)) {
        const key = [...kinds].sort().join(" ");
        if (!lists.has(key)) lists.set(key, kinds.flatMap((kind) => [...held.get(kind).items.values()]).sort(byPlace));
        return lists.get(key).slice();
      }
    }
    return read({ kinds }); // (something new with every look: the core's own answer, then)
  }

  /** The newest `limit` of `kinds` together, as the core's `items({ kinds, limit })`. */
  async function last(kinds, limit) {
    const from = era;
    if (limit > TAIL || !(await ready())) return read({ kinds, limit });
    const enough = (kind) => tails.get(kind)?.whole || tails.get(kind)?.items.size >= limit;
    for (const kind of kinds) if (now() - (tails.get(kind)?.at ?? Infinity) > FRESH_MS) tails.delete(kind);
    for (let i = 0; i < 4 && from === era; i += 1) {
      for (const kind of kinds) if (!enough(kind) && !loading.has(kind)) load([kind], TAIL);
      await Promise.all(kinds.map((kind) => loading.get(kind)));
      await settle(kinds);
      if (from !== era) break;
      if (kinds.every(enough) && !waitsFor(kinds)) return kinds.flatMap((kind) => [...tails.get(kind).items.values()]).sort(byPlace).slice(-limit);
    }
    return read({ kinds, limit });
  }

  /** What the news named, as it is now: Map(id → item, or null when it's gone). */
  async function named(ids, kinds) {
    if (await ready()) await settle(kinds);
    return new Map(await Promise.all(ids.map(async (id) => [id, find(id) ?? (await open(id))])));
  }

  /** One item by its id, opened once: again only after news of it. For what is shown, never for what is about to be changed. */
  async function known(id) {
    const from = era;
    if (!(await ready()) || from !== era) return open(id);
    const about = news.filter((one) => one.ids.has(id)).flatMap((one) => [...one.kinds]);
    if (about.length) await settle(about);
    const item = find(id);
    if (item) return item;
    if (!singles.has(id)) {
      const asked = open(id);
      singles.set(id, asked);
      const drop = () => singles.get(id) === asked && singles.delete(id);
      // (Nothing there, or its words are still coming: asked for again next time.)
      asked.then((item) => (!item || item.state === "waiting") && drop(), drop);
      if (singles.size > MOST_SINGLES) singles.delete(singles.keys().next().value);
    }
    return singles.get(id);
  }

  /**
   * The few among very many (the drawings in the chat): `read(want)` goes back through `kind`, a page at a time, until `wanted` said yes
   * to so many, and remembers how far it came. Resolves { items, until }: complete back to `until` (seconds; 0: to the very first).
   */
  function trail(kind, wanted, { size = 300, most = 60 } = {}) {
    let state;
    const one = {
      anew: () => (state = { found: new Map(), before: null, until: 0, whole: false, news: new Set() }),
      hear: (ids, kinds) => (!kinds.length || kinds.includes("") || kinds.includes(kind)) && ids.forEach((id) => state.news.add(id)),
    };
    one.anew();
    trails.push(one);
    let turn = Promise.resolve();
    const go = async (want) => {
      if (!(await ready()) || state.news.size > MANY) one.anew();
      const mine = state;
      const { found } = mine;
      while (mine.news.size && mine === state) {
        const ids = [...mine.news];
        const now = await named(ids, [kind]);
        for (const [id, item] of now) {
          mine.news.delete(id);
          if (item && kindOf(item) === kind && wanted(item) && (mine.before === null || item.place >= mine.before)) found.set(id, item);
          else found.delete(id);
        }
      }
      for (let i = 0; i < most && mine === state && !mine.whole && (mine.before === null || found.size < want); i += 1) {
        const items = await read({ kinds: [kind], limit: size, ...(mine.before === null ? {} : { before: mine.before }) });
        for (const item of items) if (wanted(item)) found.set(item.id, item);
        const first = oldest(items);
        mine.whole = items.length < size || first === mine.before;
        mine.until = mine.whole ? 0 : Math.min(...items.map((item) => item.createdAt ?? 0));
        mine.before = mine.whole ? -Infinity : first;
      }
      return { items: [...found.values()].sort(byPlace), until: mine.until };
    };
    return { read: (want) => (turn = turn.then(() => go(want), () => go(want))) };
  }

  /** The core's news: `{ all, ids, kinds }`; a kind "" is an item not opened yet, which may be anyone's. */
  function hear({ all = false, ids = [], kinds = [] } = {}) {
    if (all) return forget();
    ids.forEach((id) => singles.delete(id));
    trails.forEach((one) => one.hear(ids, kinds));
    const any = kinds.includes("");
    const known = [...new Set([...held.keys(), ...tails.keys(), ...loading.keys()])].filter((kind) => any || kinds.includes(kind));
    if (known.length && ids.length) news.push({ ids: new Set(ids), kinds: new Set(known) });
  }

  /** This page changed these itself (`with`: what hangs on it too: its hearts, its opened mark). */
  function wrote(id, kinds = null, { family = false } = {}) {
    if (!id) return;
    const ids = [id];
    const found = new Set(kinds ?? []);
    for (const [kind, { items }] of tails) if (items.has(id)) found.add(kind);
    for (const [kind, { items }] of held) {
      if (items.has(id)) found.add(kind);
      if (family) for (const item of items.values()) if (item.body?.parent === id) (ids.push(item.id), found.add(kind));
    }
    hear({ ids, kinds: [...found] });
  }

  return { get, last, named, known, trail, hear, wrote, forget };
}
