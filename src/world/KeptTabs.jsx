import { Activity, useEffect, useInsertionEffect, useRef, useState } from "react";
import { Routes, UNSAFE_LocationContext as LocationContext, useLocation, useNavigationType } from "react-router";
import { backAsked } from "../shared/AppFrame.jsx";
import { gliding, handOver, landed, onStands, pageShown } from "../shared/glide.js";
import { makeReady } from "../shared/shelf.js";
import { tabRoot } from "../lib/appLinks.js";
import { isAppShell } from "../lib/native.js";
import Guard from "../shared/guard/Guard.jsx";
import { isOver, placeOf, sectionOf } from "./places.js";

/**
 * The app's tabs stay as they were left (request 470): a tab that isn't showing keeps its page, its
 * photos and its place, hidden, so coming back to it draws nothing again: no opening, no shimmer, no
 * jump. Everything that runs on a page (its song, a game's "i'm here", a timer) stops as it's left
 * and starts as it's back, just as when the page was taken down and built again.
 *
 * Each tab's page sees the address it was left at, not the one on screen. Play is kept as well (round 14), but never with something
 * open in it: a game is built again, and picks up from its own state. Us is kept behind its own pages too (round 12: the settings, the
 * stats), and each of those behind the next, and play behind its whole sketchbook: going back from one finds the other standing there. Such a page stays while another tab
 * shows, and goes once it's been gone back from. `pages` are the app's routes (World.jsx); `hold`: the address is being put right
 * (AppFrame useAppNavigation), so what's there stays.
 *
 * The sections nobody has been to yet are put up too (round 15), one after the other, while no finger is on the phone: hidden, so
 * nothing on them runs or asks for anything, and then worked out once, under the page that shows (shelf.js makeReady). So the first
 * visit to each is as quick as every other.
 */
const KEPT = new Set(["home", "mail", "chat", "play", "me"]);
const AHEAD = ["chat", "mail", "me", "play", "home"]; // (most wanted first)
const IS = { home: ".app-section--home", mail: ".app-section--mail", chat: ".chat", play: ".app-section--play", me: ".app-section--me" }; // (not its loader)
const CALM = 2600; // ms without a finger, before one more is put up …
const FIRST = 3200; // … and after the app has opened

/** What `find` answers as soon as it's there, or null. */
async function until(find, most) {
  for (const end = performance.now() + most; performance.now() < end; ) {
    const found = find();
    if (found) return found;
    await new Promise((go) => setTimeout(go, 120));
  }
  return null;
}

/** `ahead` false: only what somebody has been to is there (the website, tests). */
export default function KeptTabs({ pages, hold = false, ahead = true }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  // What stands. Written only once React has really put it there: when taps come fast, it begins many a page it never shows.
  const stands = useRef({ tab: null, places: new Map() });
  const roots = useRef(new Map()); // tab → its page, while another one shows
  const done = useRef(new Set()); // a section's own pages that were gone back from
  const { tab: before, places: were } = stands.current;
  const tab = hold ? before : placeOf(location);
  const moved = Boolean(before) && before !== tab;
  const left = moved ? pageShown() : null; // (none: an address that only led on to another one)
  // The same object for as long as the tab is where it was; a new one as it comes back, so the page
  // reads what changed meanwhile before it's drawn.
  const places = hold || (before === tab && were.get(tab)?.location === location) ? were : new Map(were).set(tab, { location, navigationType });
  // The page that's left lies under the new one for as long as it glides (shared/glide.js). React has hidden it just now, and nothing
  // has been measured yet: that's the moment.
  useInsertionEffect(() => {
    stands.current = { tab, places };
    if (!moved) return;
    landed(sectionOf(tab), navigationType === "POP");
    const back = roots.current.get(tab);
    roots.current.delete(tab);
    if (left) roots.current.set(before, left);
    // (A section and its own pages: a page comes from the right and goes back there. After the iPhone's edge swipe it has moved already.)
    const inside = sectionOf(before) === sectionOf(tab);
    done.current.delete(tab);
    if (inside && navigationType !== "PUSH") done.current.add(before);
    handOver(left, back?.isConnected ? back : null, sectionOf(before), sectionOf(tab), !inside ? null : navigationType === "PUSH" ? 1 : backAsked() ? -1 : 0);
  });
  // What isn't kept goes when all stands, not in the middle of the movement.
  const [, tidy] = useState(0);
  useEffect(() => {
    const clear = () => {
      const { tab: now, places: all } = stands.current;
      const stays = ([key, { location: at }]) => key === now || (isOver(key) ? now !== sectionOf(key) && !done.current.has(key) : KEPT.has(key) && !(key === "play" && at.search));
      const kept = new Map([...all].filter(stays));
      if (kept.size === all.size) return;
      for (const key of all.keys()) if (!kept.has(key)) (roots.current.delete(key), done.current.delete(key));
      stands.current = { tab: now, places: kept };
      tidy((n) => n + 1);
    };
    if (!gliding()) clear();
    return onStands(clear);
  }, [tab]);
  // The ones nobody has been to: one, and once it's ready the next. Another tap, and it waits again.
  useEffect(() => {
    if (!isAppShell() || ahead === false) return undefined;
    let timer = 0;
    let finger = performance.now() + FIRST - CALM;
    const touched = () => void (finger = performance.now());
    const mine = () => !document.hidden && !gliding() && performance.now() - finger > CALM && !document.documentElement.matches(".edit-sheet-open, .game-sheet-open");
    const next = async () => {
      timer = setTimeout(next, 700);
      if (!mine()) return;
      const { tab: now, places: all } = stands.current;
      const key = AHEAD.find((one) => !all.has(one));
      if (!key) return void clearTimeout(timer);
      clearTimeout(timer);
      const main = document.getElementById("world-main");
      stands.current = { tab: now, places: new Map(all).set(key, { location: { pathname: tabRoot(key), search: "", hash: "", state: null, key: "ahead" }, navigationType: "POP" }) };
      tidy((n) => n + 1);
      // (React puts it up when it has nothing better to do.)
      const page = await until(() => [...(main?.children ?? [])].find((node) => node.matches(IS[key])), 12_000);
      if (page && (await until(mine, 20_000)) && page.isConnected && stands.current.tab !== key && !roots.current.has(key)) {
        roots.current.set(key, page); // (first, so a tap in the middle of it finds it)
        if (!(await makeReady(page)) && stands.current.tab !== key) roots.current.delete(key);
      }
      timer = setTimeout(next, 500);
    };
    timer = setTimeout(next, FIRST);
    for (const what of ["pointerdown", "touchmove", "scroll", "keydown"]) addEventListener(what, touched, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      for (const what of ["pointerdown", "touchmove", "scroll", "keydown"]) removeEventListener(what, touched, { capture: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return [...places].map(([key, place]) => (
    <Activity key={key} mode={key === tab ? "visible" : "hidden"}>
      <LocationContext.Provider value={place}>
        {/* A page that breaks takes only itself down; another address gives it a fresh chance. */}
        <Guard kind="page" name={key} at={place}>
          <Routes>{pages}</Routes>
        </Guard>
      </LocationContext.Provider>
    </Activity>
  ));
}
