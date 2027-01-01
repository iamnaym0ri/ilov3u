// The question game's way into this phone's own store and back (round 14), without React: a tap is shown at once and saved behind it.
// One question's changes go one after another, in the order of the taps; different questions don't wait for each other.
// What the items mean: ask.js. The screens' side: useAsk.js. scripts/test-ask-store.mjs.
import { ASK, askBody, bellBody, createBook } from "./ask.js";

/** `core()` gives the app's core; `put(book)` shows the book; `trouble({ words, retry })` says what didn't save. */
export function createAsks({ core, put = () => {}, trouble = () => {}, now = Date.now }) {
  const book = createBook();
  const turns = new Map(); // key → { body, done }: the last change of that answer, while it's on its way
  const sent = new Map(); // key → id: sent, and perhaps not in the book yet
  let ringing = Promise.resolve();
  let loaded = false;
  let era = 0;

  async function read() {
    const from = era;
    const items = await core().items({ kinds: [ASK] });
    if (from !== era) return book.now();
    loaded = true;
    return book.take(items);
  }

  async function write(key, body) {
    if (!loaded) await read();
    // (Theirs came while this one was being changed: both are open now, and stay as they were read.)
    if (book.isOpen(key)) return;
    const id = book.own(key)?.id ?? sent.get(key);
    if (id) await core().edit(id, body);
    else sent.set(key, await core().send(ASK, body));
  }

  /** Answers a question (`{ pick, text }`) or changes the answer: shown at once. Resolves when it's saved; a failure is told and put right. */
  function say(key, { pick = null, text = "" } = {}) {
    const body = askBody({ question: key, pick, text }, now());
    if (!body) return Promise.resolve(false);
    const same = (one) => one && one.pick === body.pick && one.text === body.text;
    const before = turns.get(key);
    if (before ? same(before.body) : same(book.own(key)?.body)) return before?.done ?? Promise.resolve(true); // (the same tap twice)
    const from = era;
    put(book.pend(key, body));
    const turn = { body };
    turn.done = Promise.resolve(before?.done)
      .then(() => (from === era ? write(key, body) : null))
      .then(
        async () => {
          if (from !== era) return false;
          // (What's stored counts from here on. It can't be read just now: what was tapped stays until it can.)
          if (await read().then(() => true, () => false)) put(book.drop(key, body));
          return true;
        },
        () => {
          if (from !== era) return false;
          put(book.drop(key, body));
          if (turns.get(key) === turn) trouble({ words: "that didn’t save", retry: () => say(key, { pick, text }) });
          return false;
        },
      )
      .finally(() => turns.get(key) === turn && turns.delete(key));
    turns.set(key, turn);
    return turn.done;
  }

  const calm = () => Promise.all([...turns.values()].map((turn) => turn.done));

  /** The end of a sitting, or the app is put away: the partner is told once how many wait, unless they're `here` and see it themselves. */
  function ring({ here = false } = {}) {
    ringing = ringing
      .then(async () => {
        await calm();
        if (here || !loaded) return null;
        await read();
        const tell = book.bell(now());
        return tell && core().send(ASK, bellBody(tell, now()));
      })
      .catch(() => null); // (a bell that couldn't ring is no trouble of theirs: the next one counts these too)
    return ringing;
  }

  return {
    read,
    say,
    ring,
    /** The card as it is once everything on its way is saved. */
    saved: async (key) => (await calm(), book.now().cards.get(key) ?? null),
    now: () => book.now(),
    forget() {
      era += 1;
      loaded = false;
      turns.clear();
      sent.clear();
      book.forget();
    },
  };
}
