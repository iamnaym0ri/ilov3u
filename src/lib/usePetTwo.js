// One pet on two phones, for the screen (round 15): what's said to the other phone and heard from it, and how it stands (shared/petTwo.js
// has the rules). Words go through the server (POST /space/pet), which passes them on and keeps nothing. Only while both have the app
// open; where somebody stands is said as a scrambled mark only these two phones can read. Once, in the pet's layer (PetLayer.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { ACTS, PARTS_MS, STANDS_MS, TOLD_MS, hears, knownFrom, nobody, saidAt, stands, wentAway } from "../../shared/petTwo.js";
import { ahead, heard, noClock } from "../../shared/thumbs.js";
import { APP_TABS, tabOf } from "./appLinks.js";
import { api } from "./api.js";
import { joinLive } from "./live.js";
import { favourOf } from "./petHeart.js";
import { usePartnerThere } from "./presence.js";
import { useSession } from "./session.js";

/** Where it can be: the sections themselves. In a game, a letter or the settings nobody has it with them. */
const PLACES = /^\/world(\/(chat|mail|notes|letters|play|me))?\/?$/;
const KEYS = APP_TABS.map((one) => one.key);
const STAY_EVERY = 30_000;
const GOES_EVERY = 5000;
const DONE_EVERY = 2200;
/** As soon as both are there, each says where it is and asks for the other one. */
const MEETS_MS = 150;
/** Not through: said again after so long. */
const SAYS_AGAIN_MS = 2500;
/** The line may be gone for a moment (a lift, a tunnel): so long all stays as it was. Longer, or a call that doesn't get out: on its own. */
const LOST_MS = 6000;
/** An answer that takes longer than this is no answer. */
const SLOW_MS = 4000;
/** The line is there, but a call didn't get out: so often it's tried whether words get through again. */
const TRIES_MS = 5000;
/** And after so long without the line, or without an answer to a call, the screen says so if the pet isn't on it. */
const UNSURE_MS = 1300;
/** What the other one did longer ago than this isn't done again here. */
const OLD_MS = 3000;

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

/** `{ here, both, way, favourite, called, leads, lost, call({ x, y }), went({ x, act }), stay() }`, see design PET-TWO.md. `lost`: it's over there as far
 * as this phone knows, and it isn't sure: nothing gets through. `on` false: nobody's listening. */
export function usePetTwo({ pet, cares, on = true }) {
  const session = useSession().data;
  const [me, partner] = [session?.me?.id ?? null, session?.partner?.id ?? null];
  const { pathname } = useLocation();
  const section = PLACES.test(pathname) ? tabOf(pathname) : null;
  const there = usePartnerThere();
  const [line, setLine] = useState(false); // this phone hears and is heard
  const [unsure, setUnsure] = useState(false);
  const [round, setRound] = useState(0); // how often it has come (back) onto the channel
  const together = Boolean(on && pet && me && partner && there && line);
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
    if (!together) return Promise.resolve(false);
    const at = serverNow();
    // (Shown here at once. What the server answers puts only the clock right.)
    setState((was) => hears(was, "me", { ...body, at }));
    const slow = body.what === "call" && setTimeout(setLine, SLOW_MS, false);
    const doubt = slow && setTimeout(setUnsure, UNSURE_MS, true);
    return (turn.current = turn.current.then(async () => {
      const sent = Date.now();
      const answer = await api("/space/pet", { method: "POST", body, signal: AbortSignal.timeout(2 * SLOW_MS) }).catch(() => null);
      clearTimeout(slow);
      clearTimeout(doubt);
      if (slow) setUnsure(!up.current);
      if (answer?.now) {
        clock.current = heard(clock.current, { now: answer.now, sent, got: Date.now() });
        if (fresh.current) {
          // (Now it knows what time it is there, and so from when on it was told everything.)
          const since = answer.now - (Date.now() - fresh.current) - TOLD_MS;
          fresh.current = 0;
          setState((was) => knownFrom(was, since));
        }
        if (slow) setLine(up.current);
      } else if (slow) setLine(false); // (nobody has heard it: then it comes to whoever called it)
      // (Both phones count with the same moment.)
      if (body.what === "call" || body.what === "stay") setState((was) => saidAt(was, at, answer?.now ?? null));
      return Boolean(answer?.now);
    }));
  };
  // Where I stand: at once as both are there (again), asking for theirs; from then on once I've stood there a moment.
  const mark = marks && section ? marks.get(section) : null;
  const met = useRef(-1);
  useEffect(() => {
    if (!together || !marks) return void (met.current = -1);
    const first = met.current !== round;
    let timer = 0;
    let gone = false;
    const tell = async () => {
      const through = await say.current({ what: "at", mark, ...(first && { ask: true }) });
      if (through) met.current = round;
      else if (!gone) timer = setTimeout(tell, SAYS_AGAIN_MS);
    };
    const { me: mine, them: theirs } = state.marks;
    const parts = Boolean(mine) && mine === theirs && mark !== mine;
    timer = setTimeout(tell, first ? MEETS_MS : !section ? 600 : parts ? PARTS_MS : STANDS_MS);
    return () => void ((gone = true), clearTimeout(timer));
  }, [together, marks, mark, round]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- heard ----------
  const knows = useRef({});
  knows.current = { me, partner, mark: state.marks.me === undefined ? mark : state.marks.me };
  const fresh = useRef(0); // since when it's on the channel, having missed what was before
  const up = useRef(false);
  useEffect(() => {
    if (!on || !partner) return undefined;
    let timer = 0;
    let lost = 0;
    let doubt = 0;
    const waits = () => {
      clearTimeout(timer);
      clearTimeout(doubt);
      doubt = setTimeout(setUnsure, UNSURE_MS, true);
      timer = setTimeout(setLine, LOST_MS, false);
    };
    const leave = joinLive({
      kept: "pet",
      onStatus(now) {
        if (now === up.current) return;
        up.current = now;
        if (!now) return void ((lost = Date.now()), waits());
        clearTimeout(timer);
        clearTimeout(doubt);
        setUnsure(false);
        timer = 0;
        if (Date.now() - lost > TOLD_MS) fresh.current = Date.now();
        setLine(true);
        setRound((n) => n + 1);
      },
      onEvent(name, data, _, again) {
        if (name !== "pet") return;
        const { me: mine, partner: theirs, mark: here } = knows.current;
        const who = data?.from === theirs ? "them" : data?.from === mine ? "me" : null;
        if (!who || !Number.isFinite(data.now)) return;
        if (!again) clock.current = heard(clock.current, { now: data.now, got: Date.now() });
        // (My own calls too: this page may have been loaded anew since. Where I stand I know myself.)
        setState((was) => hears(was, who, { ...data, ...(who === "me" && { mark: undefined }), at: data.now }));
        if (who === "me" || again || serverNow() - data.now > OLD_MS) return;
        if (data.what === "at" && data.ask) say.current({ what: "at", mark: here });
        if (data.what === "goes") tell({ did: "goes", x: data.x, act: data.act });
        if (data.what === "call") tell({ did: "called", x: data.x, y: data.y, mine: false });
      },
    });
    // (In the background no time passes: back in front, the line gets its moment to come back.)
    const seen = () => timer && !document.hidden && waits();
    document.addEventListener("visibilitychange", seen);
    return () => {
      leave();
      clearTimeout(timer);
      clearTimeout(doubt);
      document.removeEventListener("visibilitychange", seen);
      up.current = false;
      setLine(false);
    };
  }, [on, partner]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setState(wentAway), [there]);
  // (Without this a single call that failed would leave them with a pet each until the line breaks and comes back.)
  const stood = useRef(undefined);
  stood.current = marks ? mark : undefined;
  useEffect(() => {
    if (line || !on || !partner) return undefined;
    const timer = setInterval(async () => {
      if (!up.current || document.hidden || stood.current === undefined) return;
      const answer = await api("/space/pet", { method: "POST", body: { what: "at", mark: stood.current }, signal: AbortSignal.timeout(SLOW_MS) }).catch(() => null);
      if (answer?.now && up.current) setLine(true), setRound((n) => n + 1);
    }, TRIES_MS);
    return () => clearInterval(timer);
  }, [line, on, partner]);

  // ---------- how it stands ----------
  const now = serverNow();
  const { who: favourite, last: lastly } = favourOf(cares, now);
  const at = stands(state, { now, together: together && Boolean(marks), favour: favourite, last: lastly, first: String(me) < String(partner) });
  useEffect(() => {
    if (at.next === null) return undefined;
    const timer = setTimeout(() => again((n) => n + 1), at.next + 10);
    return () => clearTimeout(timer);
  });
  const theirs = state.marks.them && marks ? KEYS.findIndex((key) => marks.get(key) === state.marks.them) : -1;
  const way = theirs < 0 || !section ? 0 : Math.sign(theirs - KEYS.indexOf(section));

  const lately = useRef({ stay: -Infinity, goes: -Infinity, done: -Infinity, timer: 0 });
  const every = (what, ms) => {
    const t = performance.now();
    if (t - lately.current[what] < ms) return false;
    lately.current[what] = t;
    return true;
  };
  const guest = useRef(false);
  const ways = useMemo(() => ({
    call: ({ x = 0.5, y = 0.5 } = {}) => say.current({ what: "call", x: share(x), y: share(y) }),
    // (`now`: it has to be said, however soon after the last time. Too soon otherwise: the last word of these is said a little later.)
    went({ x, act = "walk", now: sure = false }) {
      const body = { what: "goes", x: share(x), act: ACTS.includes(act) ? act : "walk" };
      if (ACTS.indexOf(act) > 4) return sure || every("done", DONE_EVERY) ? say.current(body) : undefined;
      clearTimeout(lately.current.timer);
      if (sure) lately.current.goes = -Infinity;
      if (every("goes", GOES_EVERY)) return say.current(body);
      lately.current.timer = setTimeout(() => every("goes", 0) && say.current(body), GOES_EVERY - (performance.now() - lately.current.goes));
      return undefined;
    },
    // (Only while it's here as a guest: at home it stays anyway.)
    stay: () => guest.current && every("stay", STAY_EVERY) && say.current({ what: "stay" }),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { here, both, dear, called } = at;
  guest.current = together && here && !both && dear === "them";
  return useMemo(
    () => ({ here, both, way, favourite, called: called && { way: both ? 0 : way, at: called.at, goes: called.goes, x: called.x, y: called.y }, leads: !both || dear === "me", lost: unsure && !here, ...ways }),
    [here, both, unsure, way, favourite, called?.at, called?.goes, dear, ways], // eslint-disable-line react-hooks/exhaustive-deps
  );
}
