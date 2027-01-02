// One pet on two phones, for the screen (round 15): what's said to the other phone and heard from it, and how it stands (shared/petTwo.js
// has the rules). Words go through the server (POST /space/pet), which passes them on and keeps nothing. Only while both have the app
// open; where somebody stands is said as a scrambled mark only these two phones can read. Once, in the pet's layer (PetLayer.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { ACTS, STANDS_MS, hears, nobody, saidAt, stands } from "../../shared/petTwo.js";
import { ahead, heard, noClock } from "../../shared/thumbs.js";
import { APP_TABS, tabOf } from "./appLinks.js";
import { api } from "./api.js";
import { joinLive } from "./live.js";
import { favourOf } from "./petHeart.js";
import { usePartnerPresence } from "./presence.js";
import { useSession } from "./session.js";

/** Where it can be: the sections themselves. In a game, a letter or the settings nobody has it with them. */
const PLACES = /^\/world(\/(chat|mail|notes|letters|play|me))?\/?$/;
const KEYS = APP_TABS.map((one) => one.key);
const STAY_EVERY = 30_000;
const GOES_EVERY = 5000;
/** Just back on the line, a phone doesn't listen to passing words for a second (live.js AGAIN_MS): the answer would be lost. */
const MEETS_MS = 1300;

const ears = new Set();
/** `onPetTwo((what) => …)`: { did: "goes", x, act } and { did: "called", x, y, mine: false }. Returns the way off. */
export const onPetTwo = (fn) => (ears.add(fn), () => void ears.delete(fn));
const tell = (what) => ears.forEach((fn) => fn(what));

/** A mark for each section, made from what only the two phones can read of their pet: the server sees that two are the same, not which. */
async function marksOf(pet) {
  const secret = JSON.stringify([pet.id, pet.species, pet.breed, pet.since, pet.name]);
  const marks = new Map();
  for (const key of KEYS) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${secret} ${key}`)));
    marks.set(key, btoa(String.fromCharCode(...bytes.subarray(0, 9))).replace(/\+/g, "-").replace(/\//g, "_"));
  }
  return marks;
}
const share = (v) => Math.round(Math.min(1, Math.max(0, Number(v) || 0)) * 1000) / 1000;

/** `{ here, both, way, favourite, called, leads, call({ x, y }), went({ x, act }), stay() }`, see design PET-TWO.md. `on` false: nobody's listening. */
export function usePetTwo({ pet, cares, on = true }) {
  const session = useSession().data;
  const [me, partner] = [session?.me?.id ?? null, session?.partner?.id ?? null];
  const { pathname } = useLocation();
  const section = PLACES.test(pathname) ? tabOf(pathname) : null;
  const there = usePartnerPresence();
  const open = there === "active" || there === "typing";
  const [connected, setConnected] = useState(false);
  const together = Boolean(on && pet && me && partner && open && connected);
  const [marks, setMarks] = useState(null);
  const [state, setState] = useState(nobody);
  const [, again] = useState(0);
  const clock = useRef(noClock());
  const serverNow = () => Date.now() + ahead(clock.current);

  const petKey = pet ? `${pet.id} ${pet.since}` : null;
  useEffect(() => {
    let gone = false;
    setMarks(null);
    setState(nobody());
    if (pet && partner) marksOf(pet).then((all) => gone || setMarks(all), () => {});
    return () => void (gone = true);
  }, [petKey, partner]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- said ----------
  const turn = useRef(Promise.resolve());
  const say = useRef(null);
  say.current = (body) => {
    if (!together) return;
    const at = serverNow();
    // (Shown here at once. What the server answers puts only the clock right.)
    setState((was) => hears(was, "me", { ...body, at }));
    turn.current = turn.current.then(async () => {
      const sent = Date.now();
      const answer = await api("/space/pet", { method: "POST", body }).catch(() => null);
      if (answer?.now) clock.current = heard(clock.current, { now: answer.now, sent, got: Date.now() });
      // (Both phones count with the same moment.)
      if (body.what === "call" || body.what === "stay") setState((was) => saidAt(was, at, answer?.now ?? null));
    });
  };
  // Where I stand: at once as both are there (again), asking for theirs; from then on once I've stood there a moment.
  const mark = marks && section ? marks.get(section) : null;
  const met = useRef(false);
  useEffect(() => {
    if (!together || !marks) return void (met.current = false);
    const first = !met.current;
    const timer = setTimeout(() => {
      met.current = true;
      say.current({ what: "at", mark, ...(first && { ask: true }) });
    }, first ? MEETS_MS : section ? STANDS_MS : 600);
    return () => clearTimeout(timer);
  }, [together, marks, mark]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- heard ----------
  const knows = useRef({});
  knows.current = { partner, mark: state.marks.me === undefined ? mark : state.marks.me };
  useEffect(() => {
    if (!on || !partner) return undefined;
    return joinLive({
      onStatus: setConnected,
      onEvent: (name, data) => {
        if (name !== "pet" || data?.from !== knows.current.partner) return;
        clock.current = heard(clock.current, { now: data.now, got: Date.now() });
        setState((was) => hears(was, "them", { ...data, at: data.now }));
        if (data.what === "at" && data.ask) say.current({ what: "at", mark: knows.current.mark });
        if (data.what === "goes") tell({ did: "goes", x: data.x, act: data.act });
        if (data.what === "call") tell({ did: "called", x: data.x, y: data.y, mine: false });
      },
    });
  }, [on, partner]);
  // (Whoever was away has to say anew where they are.)
  useEffect(() => {
    if (!open) setState((was) => hears(was, "them", { what: "at", mark: null, at: serverNow() }));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- how it stands ----------
  const favourite = useMemo(() => favourOf(cares).who, [cares]);
  const now = serverNow();
  const at = stands(state, { now, together: together && Boolean(marks), favour: favourite, first: String(me) < String(partner) });
  useEffect(() => {
    if (at.next === null) return undefined;
    const timer = setTimeout(() => again((n) => n + 1), at.next + 10);
    return () => clearTimeout(timer);
  });
  const theirs = state.marks.them && marks ? KEYS.findIndex((key) => marks.get(key) === state.marks.them) : -1;
  const way = theirs < 0 || !section ? 0 : Math.sign(theirs - KEYS.indexOf(section));

  const last = useRef({ stay: -Infinity, goes: -Infinity });
  const every = (what, ms) => {
    const t = performance.now();
    if (t - last.current[what] < ms) return false;
    last.current[what] = t;
    return true;
  };
  const ways = useMemo(() => ({
    call: ({ x = 0.5, y = 0.5 } = {}) => say.current({ what: "call", x: share(x), y: share(y) }),
    went: ({ x, act = "walk" }) => every("goes", GOES_EVERY) && say.current({ what: "goes", x: share(x), act: ACTS.includes(act) ? act : "walk" }),
    stay: () => every("stay", STAY_EVERY) && say.current({ what: "stay" }),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { here, both, dear, called } = at;
  return useMemo(
    () => ({ here, both, way, favourite, called: called && { way: both ? 0 : way, at: called.at, goes: called.goes, x: called.x, y: called.y }, leads: !both || dear === "me", ...ways }),
    [here, both, way, favourite, called?.at, called?.goes, dear, ways], // eslint-disable-line react-hooks/exhaustive-deps
  );
}
