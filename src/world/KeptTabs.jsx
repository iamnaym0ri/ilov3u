import { Activity, useRef } from "react";
import { Routes, UNSAFE_LocationContext as LocationContext, useLocation, useNavigationType } from "react-router";
import { tabOf } from "../lib/appLinks.js";
import Guard from "../shared/guard/Guard.jsx";

/**
 * The app's tabs stay as they were left (request 470): a tab that isn't showing keeps its page, its
 * photos and its place, hidden, so coming back to it draws nothing again: no opening, no shimmer, no
 * jump. Everything that runs on a page (its song, a game's "i'm here", a timer) stops as it's left
 * and starts as it's back, just as when the page was taken down and built again.
 *
 * Each tab's page sees the address it was left at, not the one on screen. Play is built again each
 * time: a game picks up from its own state. Us is kept behind its own pages too (round 12: the settings, the stats): going back from
 * one finds it standing there. Such a page stays while another tab shows, and goes as Us does. `pages` are the app's routes (World.jsx); `hold`: the
 * address is being put right (AppFrame useAppNavigation), so what's there stays.
 */
const BEHIND = "me/";
const KEPT = new Set(["home", "mail", "chat", "me", BEHIND]);
const placeOf = (pathname) => (/^\/world\/me\/./.test(pathname) ? BEHIND : tabOf(pathname));

export default function KeptTabs({ pages, hold = false }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const places = useRef(new Map());
  const showing = useRef(null);
  const tab = hold ? showing.current : placeOf(location.pathname);
  // The same object for as long as the tab is where it was; a new one as it comes back, so the page
  // reads what changed meanwhile before it's drawn.
  if (!hold && (showing.current !== tab || places.current.get(tab)?.location !== location)) places.current.set(tab, { location, navigationType });
  if (showing.current !== tab && !KEPT.has(showing.current)) places.current.delete(showing.current);
  if (tab === "me") places.current.delete(BEHIND);
  showing.current = tab;
  return [...places.current].map(([key, place]) => (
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
