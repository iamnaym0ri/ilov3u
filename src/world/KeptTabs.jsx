import { Activity, useEffect, useInsertionEffect, useRef, useState } from "react";
import { Routes, UNSAFE_LocationContext as LocationContext, useLocation, useNavigationType } from "react-router";
import { backAsked } from "../shared/AppFrame.jsx";
import { gliding, handOver, landed, onStands, pageShown } from "../shared/glide.js";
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
 */
const KEPT = new Set(["home", "mail", "chat", "play", "me"]);

export default function KeptTabs({ pages, hold = false }) {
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
