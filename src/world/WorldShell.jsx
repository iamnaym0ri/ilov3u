import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { registerServiceWorker, resyncSurprises } from "../lib/pwa.js";
import { useNotes } from "../lib/notes.js";
import { Credits, Icon } from "../shared/WorldPrimitives.jsx";
import { BirthdayRibbon, MotionToggle } from "../shared/play/PlayfulWorld.jsx";
import { SketchbookProvider } from "./studio/SketchbookState.jsx";
import { DailyStyleButton } from "../shared/DailyStyle.jsx";
import CompanionHost from "./companions/CompanionHost.jsx";
import AccountNotice from "./legal/AccountNotice.jsx";
import TermsSheet from "./legal/TermsSheet.jsx";
import PlusHost from "./plus/PlusHost.jsx";
import MendHost from "./streak/MendHost.jsx";
import ThumbHost from "./me/us/thumb/ThumbHost.jsx";
import AppTabBar from "../shared/AppTabBar.jsx";
import Guard from "../shared/guard/Guard.jsx";
import KeptTabs from "./KeptTabs.jsx";
import PullToRefresh from "../shared/PullToRefresh.jsx";
import { AppTopBar, useAppNavigation, useKeyboardClass } from "../shared/AppFrame.jsx";
import { startTurns } from "../shared/turns.js";
import { tabOf } from "../lib/appLinks.js";
import { isAppShell } from "../lib/native.js";
import { ClosingBanner, ClosingUnshown, SafetyBanner, SafetyUnshown } from "./me/AccountScreens.jsx";
import FinishSetup from "./me/FinishSetup.jsx";
import UndoNote from "../shared/UndoNote.jsx";
import MessageIsland from "../shared/MessageIsland.jsx";
import SaidIsland from "../shared/SaidIsland.jsx";
import "./WorldShell.css";
import "../styles/app-shell.css";
import LogoWord from "../shared/LogoWord.jsx";
const TABS = [
  { to: "/world#letters-hub", label: "letters & notes" },
  { to: "/world#play-desk", label: "doodle & play" },
  { to: "/world#events", label: "events & merch" },
];
// Tabs where pulling down at the top refreshes what's on screen (the chat scrolls on its own; games
// and settings have nothing to fetch).
const PULL_TO_REFRESH = new Set(["home", "mail"]);

/** `pages`: the app's routes, kept tab by tab (KeptTabs.jsx); the website draws its one through the Outlet. */
export default function WorldShell({ pages }) {
  return isAppShell() ? <AppShell pages={pages} /> : <WebsiteShell />;
}

/** The website: exactly as it was. */
function WebsiteShell() {
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [credits, setCredits] = useState(false);
  const unread = useNotes().data?.unread ?? 0;
  useEffect(() => {
    registerServiceWorker()
      .then(() => resyncSurprises())
      .catch(() => {});
  }, []);
  useEffect(() => {
    setMenu(false);
    if (location.hash) {
      requestAnimationFrame(() =>
        document.getElementById(location.hash.slice(1))?.scrollIntoView(),
      );
    } else window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname, location.hash]);
  return (
    <SketchbookProvider>
      <div className="world lilac-scene">
        <a className="skip-link" href="#world-main">
          Skip to content
        </a>
        <header className="world-mast">
          <Link
            to="/world"
            className="tiny-wordmark"
            aria-label="home"
          >
            <LogoWord />
          </Link>
          <nav className="world-bookmarks" aria-label="Your world">
            {TABS.map((tab) => (
              <Link key={tab.to} to={tab.to}>
                {tab.label}
              </Link>
            ))}
          </nav>
          <div className="world-mast__actions">
            <DailyStyleButton />
            <MotionToggle />
            <NavLink
              to="/world/letters"
              className="quiet-button world-letter-link"
            >
              <Icon name="mail" size={17} />
              <span>Letters</span>
            </NavLink>
            <NavLink
              to="/world/notes"
              className="icon-button world-notes-link"
              aria-label={unread ? `Notes for you, ${unread} new` : "Notes for you"}
            >
              <Icon name="heart" size={18} />
              {unread > 0 && <span className="world-notes-link__count" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
            </NavLink>
            <NavLink
              to="/world/settings"
              className="icon-button world-settings-link"
              aria-label="Settings"
            >
              <Icon name="settings" size={18} />
            </NavLink>
            <button
              className="icon-button world-menu-toggle"
              aria-label={menu ? "Close section menu" : unread ? `Open section menu, ${unread} new notes` : "Open section menu"}
              aria-expanded={menu}
              aria-controls="world-mobile-menu"
              onClick={() => setMenu(!menu)}
            >
              <Icon name={menu ? "close" : "menu"} />
              {unread > 0 && !menu && <span className="world-notes-link__count world-menu-toggle__count" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
            </button>
          </div>
        </header>
        <BirthdayRibbon />
        {menu && (
          <nav
            id="world-mobile-menu"
            className="world-mobile-menu"
            aria-label="Sections"
          >
            {TABS.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                onClick={() => setMenu(false)}
              >
                {tab.label}
                <Icon name="arrow" size={16} />
              </NavLink>
            ))}
            <Link to="/world/letters">
              Letters & your birthday gift
              <Icon name="mail" size={16} />
            </Link>
            <Link to="/world/notes">
              Notes for you{unread ? ` · ${unread} new` : ""} <Icon name="heart" size={16} />
            </Link>
            <Link to="/world/settings">Settings <Icon name="settings" size={16} /></Link>
          </nav>
        )}
        <ClosingBanner />
        <SafetyBanner />
        <FinishSetup />
        <main className="world-content" id="world-main">
          <Outlet />
        </main>
        <footer className="world-footer">
          <span className="handwritten">a little world, entirely yours.</span>
          <button onClick={() => setCredits(true)}>Art & credits</button>
          <span>made with love ♡</span>
        </footer>
        {credits && <Credits onClose={() => setCredits(false)} />}
        {/* The companion lives here rather than on one page: mounted by the shell so it keeps its place,
            its mood and its train of thought while the route underneath it changes. */}
        <CompanionHost />
      </div>
    </SketchbookProvider>
  );
}

/**
 * The iPhone app: five tabs under a tab bar. The
 * website's top bar shows on home only: the wordmark on the left and partner A's little corner, as a small
 * chip, on the right. The letters button and the menu moved into their tabs, and the animations
 * switch into partner A's settings. Every other tab starts with its own large title, and a small
 * frosted bar takes over once that scrolls away. No footer: Art & credits live in the last tab.
 */
function AppShell({ pages }) {
  const location = useLocation();
  const redirecting = useAppNavigation();
  useKeyboardClass();
  const tab = tabOf(location.pathname);
  const home = tab === "home" && /^\/world\/?$/.test(location.pathname);
  useEffect(() => {
    registerServiceWorker()
      .then(() => resyncSurprises())
      .catch(() => {});
  }, []);
  useEffect(() => {
    document.body.dataset.tab = tab;
    return () => {
      delete document.body.dataset.tab;
    };
  }, [tab]);
  // Everything one sees moves. Only on a phone that can't keep up do the dearest drawings take turns.
  useEffect(() => startTurns(), []);
  // The ribbon above the shrine dances only while the page is pulled down far enough to show it.
  const ribbon = useRef(null);
  useEffect(() => {
    if (!home) return undefined;
    const pulled = () => ribbon.current?.toggleAttribute("data-pulled", window.scrollY < 0);
    window.addEventListener("scroll", pulled, { passive: true });
    return () => window.removeEventListener("scroll", pulled);
  }, [home]);
  // What lies over the pages steps aside by itself when it breaks, and gets a fresh chance on the next page. The tab bar and the
  // top bar have no guard: without them nobody finds their way, so they end at the app's own ("open it again", main.jsx).
  return (
    <SketchbookProvider>
      <div className="world lilac-scene" data-tab={tab}>
        {/* lists/101 B2: the shrine (home) opens with its switch first under the clock, the page's own
            colour running to the top: no wordmark bar, no band. The band waits above the top of the
            page, seen only when it's pulled down. */}
        {home && (
          <div ref={ribbon} className="world-pulldown" aria-hidden="true" inert>
            <Guard kind="quiet" name="ribbon" at={location.pathname}>
              <BirthdayRibbon />
            </Guard>
          </div>
        )}
        <Guard kind="quiet" name="closing" at={location.pathname} instead={ClosingUnshown}>
          <ClosingBanner />
        </Guard>
        <Guard kind="quiet" name="safety" at={location.pathname} instead={SafetyUnshown}>
          <SafetyBanner />
        </Guard>
        <Guard kind="quiet" name="setup" at={location.pathname}>
          <FinishSetup />
        </Guard>
        <main className="world-content" id="world-main">
          <KeptTabs pages={pages} hold={redirecting} />
        </main>
        <Guard kind="quiet" name="pet" at={location.pathname}>
          <CompanionHost />
        </Guard>
        {/* lists/100 A4: "a message from ilov3u", once (a warning, a change to the pages, a breach). */}
        <Guard kind="quiet" name="notice" at={location.pathname}>
          <AccountNotice />
        </Guard>
        {/* lists/109 rule 2: the terms, asked once they're published, of an account that has none. */}
        <Guard kind="quiet" name="terms" at={location.pathname}>
          <TermsSheet />
        </Guard>
        {/* lists/83: the plus paywall and its welcome, when a plus thing is tapped (PLUS_ON only). */}
        <Guard kind="quiet" name="plus" at={location.pathname}>
          <PlusHost />
        </Guard>
        {/* Round 7: mending a broken streak, opened from its flame. */}
        <Guard kind="quiet" name="mend" at={location.pathname}>
          <MendHost />
        </Guard>
        {/* Round 7: the thumb kiss: the partner's thumb is heard anywhere in the app. */}
        <Guard kind="quiet" name="thumb" at={location.pathname}>
          <ThumbHost />
        </Guard>
        <AppTopBar />
        <Guard kind="quiet" name="undo" at={location.pathname}>
          <UndoNote />
        </Guard>
        {/* Round 2: what arrives from the partner while the chat isn't on screen; a tap goes there. */}
        <Guard kind="quiet" name="island" at={location.pathname}>
          <MessageIsland hidden={tab === "chat"} />
        </Guard>
        {/* Round 6: "kept in our memories", "saved to your photos". */}
        <Guard kind="quiet" name="said" at={location.pathname}>
          <SaidIsland />
        </Guard>
        <AppTabBar />
        <Guard kind="quiet" name="pull" at={location.pathname}>
          <PullToRefresh enabled={PULL_TO_REFRESH.has(tab)} />
        </Guard>
      </div>
    </SketchbookProvider>
  );
}
