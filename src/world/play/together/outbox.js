// Games kept on the phone (request 481 A). Every move of a two-player game, and every finished solo
// game's report, is written to this phone the moment it's made and goes to the server afterwards:
// straight away when there's a connection, else as soon as there is one, also after the app was
// killed. Each carries a key of its own and the server answers the same key with the same board
// (server/lib/duo.js), so a move sent twice counts once. The server stays the referee: a move it
// turns away goes from here and the board it sent shows.
//
// Kept per signed-in person (lib/deviceUser.js localStore); signing out drops it (forgetGames).
import { localStore } from "../../../lib/deviceUser.js";

const KEY = "ilov3u-games-out";
/** A report nobody could take for this long is let go (a match has its own end, 7 days). */
const KEEP_MS = 14 * 24 * 3600_000;
const MOST = 200;
/** Waits between tries while nothing gets through; "online" and coming back try at once. */
const WAITS = [1500, 3000, 6000, 15_000, 30_000, 60_000];
/** A move that names a sealed part may get there before the part does: again, this many times. */
const PART_TRIES = 12;
const PART_WAIT_MS = 700;
/** Reached the server this often without an answer it could use: let go, so the rest can go out. */
const ROUNDS = 6;
/** Both moved at once: the same move against the newer board, at most this often. */
const BOARD_TRIES = 3;

const newKey = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

/** Whether a failure says the request may never have arrived (or the server was unwell): again later. */
export const isUnsent = (failure) => !failure?.status || failure.status >= 500 || failure.status === 401 || failure.status === 408 || failure.status === 429;

export function createOutbox({ store = localStore, now = () => Date.now(), wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), later = (fn, ms) => setTimeout(fn, ms), stopLater = (id) => clearTimeout(id) } = {}) {
  let entries = null;
  let sender = null;
  let running = null;
  let tries = 0;
  let timer = null;
  let stuck = false;
  const listeners = new Set();
  const settled = new Map();
  const rounds = new Map();

  const read = () => {
    try {
      const kept = JSON.parse(store.getItem(KEY) ?? "[]");
      return Array.isArray(kept) ? kept.filter((entry) => entry?.key && entry.game && now() - entry.at < KEEP_MS) : [];
    } catch {
      return [];
    }
  };
  const list = () => (entries ??= read());
  const save = (next) => {
    entries = next;
    try {
      if (next.length) store.setItem(KEY, JSON.stringify(next));
      else store.removeItem(KEY);
    } catch {
      // No room or no storage: it still goes out while the app is open.
    }
    listeners.forEach((listener) => listener());
  };
  const isStuck = (next) => {
    if (stuck === next) return;
    stuck = next;
    listeners.forEach((listener) => listener());
  };
  const drop = (key) => save(list().filter((entry) => entry.key !== key));
  const settle = (entry, outcome) => {
    settled.get(entry.key)?.(outcome);
    settled.delete(entry.key);
  };

  /** Sends one entry, as often as it takes to know: "ok", "no" (turned away) or "unsent". */
  async function deliver(entry) {
    for (let parts = 0, boards = 0; ; ) {
      let answer;
      try {
        answer = await sender.send(entry);
      } catch (failure) {
        if (isUnsent(failure)) return { state: "unsent", failure };
        const match = failure.body?.match;
        // The sealed part it names isn't on the server yet (the core is still sending it): the one
        // conflict that comes without a board (`match: null` is one too: that match is gone).
        if (entry.kind === "move" && failure.status === 409 && match === undefined) {
          if ((parts += 1) < PART_TRIES) {
            await wait(PART_WAIT_MS);
            continue;
          }
          return { state: "unsent", failure };
        }
        // Both moved at once: if the newer board still waits on this person, the same move goes again.
        if (entry.both && failure.status === 409 && match?.status === "active" && match.id === entry.match && match.yourTurn && match.version !== entry.version && (boards += 1) < BOARD_TRIES) {
          entry = { ...entry, version: match.version };
          continue;
        }
        return { state: "no", failure };
      }
      return { state: "ok", answer };
    }
  }

  async function run() {
    while (sender && list().length) {
      const entry = list()[0];
      let { state, answer, failure } = await deliver(entry);
      if (!list().some((each) => each.key === entry.key)) continue; // Dropped meanwhile (signed out).
      if (state === "unsent" && (failure?.status === 409 || failure?.status >= 500)) {
        rounds.set(entry.key, (rounds.get(entry.key) ?? 0) + 1);
        if (rounds.get(entry.key) >= ROUNDS) state = "no";
      }
      if (state === "unsent") {
        tries += 1;
        isStuck(true);
        stopLater(timer);
        timer = later(flush, WAITS[Math.min(WAITS.length, tries) - 1]);
        return;
      }
      tries = 0;
      isStuck(false);
      // The answer is taken in before the entry goes, so the board never steps back in between.
      if (state === "ok") {
        sender.sent?.(entry, answer);
        // What was made on top of it fits the board it just made.
        save(list().filter((each) => each.key !== entry.key).map((each) => (entry.kind === "move" && each.match === entry.match && Number.isInteger(answer?.version) ? { ...each, version: answer.version } : each)));
      } else {
        sender.refused?.(entry, failure);
        // Anything made on top of a move that was turned away goes with it.
        const gone = list().filter((each) => each.key === entry.key || (entry.kind === "move" && each.match === entry.match));
        save(list().filter((each) => !gone.includes(each)));
        for (const each of gone) if (each.key !== entry.key) settle(each, { state, failure });
      }
      settle(entry, { state, answer, failure });
    }
  }

  function flush() {
    stopLater(timer);
    if (!sender) return Promise.resolve();
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  return {
    list,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Who sends (`send(entry)` → answer or throws) and who hears (`sent`, `refused`). */
    use(next) {
      sender = next;
    },
    /** Keeps an entry on the phone and sends it. `done` resolves once the server has answered it. */
    add(fields) {
      const entry = { key: newKey(), at: now(), ...fields };
      const done = new Promise((resolve) => settled.set(entry.key, resolve));
      save([...list(), entry].slice(-MOST));
      flush();
      return { entry, done };
    },
    flush,
    drop,
    /** Whether what's here is waiting for a connection (the last try didn't get through). */
    waiting: () => stuck,
    /** Another person, or nobody, is signed in now: their list is read afresh. */
    reread() {
      entries = null;
      tries = 0;
      stuck = false;
      listeners.forEach((listener) => listener());
    },
    clear() {
      save([]);
      for (const resolve of settled.values()) resolve({ state: "no", failure: null });
      settled.clear();
    },
  };
}

export const outbox = createOutbox();
