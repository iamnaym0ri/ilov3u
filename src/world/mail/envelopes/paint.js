import { useEffect, useSyncExternalStore } from "react";
import { markOf, markup, picture } from "../../play/games/_solo/paint.jsx";
import { whenCalm } from "./calm.js";
import letterActs from "./letterActs.js";
import { LETTER_ENVELOPES, letterEnvelope } from "./letters.jsx";
import noteActs from "./noteActs.js";
import { NOTE_ENVELOPES, noteEnvelope } from "./notes.jsx";
import { partsOf } from "./play.js";

// The envelopes' parts as pictures. Each part moves on its own when an envelope opens, and a finely drawn one is too much to draw in
// the frame of the tap: so while an envelope that waits to be opened lies in view, its parts are painted, one after the other, and are
// ready when it's touched. Not ready yet (or come by a notification): the drawings themselves move, just the same.

/** The envelope of a paper and its act. `kind`: "note" or "letter". */
export function envelopeOf(kind, paper) {
  const [env, acts] = kind === "note" ? [noteEnvelope(paper), noteActs] : [letterEnvelope(paper), letterActs];
  const act = acts[env.act] ?? acts.flap;
  return { env, act, parts: partsOf(env, act) };
}
/** The paper whose envelope that is: one that isn't known lies in the plain one's. */
export const known = (kind, paper) => ((kind === "note" ? NOTE_ENVELOPES : LETTER_ENVELOPES)[paper] ? paper : "cream");
/** What gives a paper its colours, as attributes. */
export const coloursOf = (kind, paper) => (kind === "note" ? { className: "note-cut", "data-note": paper } : { className: "stationery", "data-paper": paper });

/** How wide the envelope is while it's open in the middle of the screen (envelopes.css says the same). */
export const wideOf = (kind) => (kind === "note" ? Math.min(268, innerWidth * 0.69) : Math.min(292, innerWidth * 0.74));

const ROOM = [-16, -48, 232, 206]; // everything a part may reach

/** `picture` (paint.jsx) in its turn. Gives an object that has its `url` and `box` once it's painted; `done` hears of it. */
function painted(rank, key, art, width, how, done) {
  const mine = { url: null, box: null, one: null, over: false };
  whenCalm(rank, async () => {
    if (mine.over) return;
    const one = (mine.one = picture(key, art, ROOM, width, how));
    one.users++; // (paint.jsx keeps it as long as somebody shows it)
    if (!one.url) await one.making;
    if (mine.over || !one.url) return;
    [mine.url, mine.box] = [one.url, one.box];
    done?.();
  });
  return mine;
}
const letGoOf = (mine) => {
  if (!mine.over && mine.one) mine.one.users--;
  mine.over = true;
};
const ready = new Map(); // which envelope, by day or by night -> { all: { name: picture }, holders }
const keyOf = (kind, paper) => `${kind}:${paper}:${document.documentElement.dataset.scheme ?? ""}:${Math.round(wideOf(kind))}`;

/** A part's drawing with its colours written into it: a picture knows nothing of the page's. */
const coloured = (Part, look) => inks(markup(Part({ id: "e" })), look);
function inks(drawn, look) {
  const own = [...new Set(drawn.match(/--[\w-]+/g) ?? [])].map((name) => `${name}:${look.getPropertyValue(name).trim()}`).join(";");
  return `<g style="${own.replace(/"/g, "'")}">${drawn}</g>`;
}
/** Holds the pictures of an envelope (`node` lies on the page and wears its colours: they're painted if they aren't yet). Gives what lets them go. */
export function hold(kind, paper, node = null) {
  const key = keyOf(kind, paper);
  let one = ready.get(key);
  if (!one) {
    if (!node) return () => {};
    const look = getComputedStyle(node);
    one = { all: {}, holders: 0 };
    for (const { name, Part } of envelopeOf(kind, paper).parts) {
      const svg = coloured(Part, look);
      one.all[name] = painted(2, `nv:${kind}:${name}:${markOf(svg)}`, { svg }, (wideOf(kind) * ROOM[2]) / 200, { cut: true });
    }
    ready.set(key, one);
  }
  one.holders++;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--one.holders) return;
    Object.values(one.all).forEach(letGoOf);
    if (ready.get(key) === one) ready.delete(key);
  };
}
/** The pictures of an envelope's parts, `{ name: { url, box } }`, or null as long as one of them is missing. */
export function picturesOf(kind, paper) {
  const all = ready.get(keyOf(kind, paper))?.all;
  return all && Object.values(all).every((one) => one.url) ? all : null;
}
/** While the envelope in `ref` can be seen, its parts are painted, and then kept. `on`: it's one that will be opened. */
export function usePrepared(kind, paper, ref, on = true) {
  useEffect(() => {
    const node = ref.current;
    if (!on || !node || typeof IntersectionObserver === "undefined") return undefined;
    let [timer, letGo] = [0, null];
    const watch = new IntersectionObserver((seen) => {
      clearTimeout(timer);
      if (seen.at(-1).isIntersecting && !letGo) timer = setTimeout(() => { letGo = hold(kind, paper, node); }, 500);
    });
    watch.observe(node);
    return () => {
      watch.disconnect();
      clearTimeout(timer);
      letGo?.();
    };
  }, [kind, paper, on]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------- by day and by night ----------

const tellers = new Set();
let turning = null;
const onScheme = (tell) => {
  tellers.add(tell);
  if (!turning) (turning = new MutationObserver(() => tellers.forEach((one) => one()))).observe(document.documentElement, { attributes: true, attributeFilter: ["data-scheme"] });
  return () => {
    tellers.delete(tell);
    if (tellers.size) return;
    turning?.disconnect();
    turning = null;
  };
};
const schemeNow = () => document.documentElement.dataset.scheme ?? "light";
/** "light" or "dark", as the page is now. */
export const useScheme = () => useSyncExternalStore(onScheme, schemeNow, () => "light");
