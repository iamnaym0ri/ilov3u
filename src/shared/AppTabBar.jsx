import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { useChatSummary } from "../lib/chat.js";
import { useNotes } from "../lib/notes.js";
import { haptic } from "../lib/native.js";
import { tabOf, tabRoot } from "../lib/appLinks.js";
import { useJarSummary } from "../world/mail/useMail.js";
import { setPendingRestore, tabDepth, tabTarget } from "./AppFrame.jsx";
import "./AppTabBar.css";
import { useDuoTurns } from "../world/play/together/useDuo.js";
import { readCard } from "../lib/account.js";

// The iPhone app's tab bar (2k, lists/60 section 3): Shrine · Notes & letters · Chat · Play · Us,
// left to right. Us, the couple's shared profile, shows this person's round photo (their initial
// when there's none) and holds the profile and every setting. Each tab remembers where they were in
// it; tapping the tab they're on goes back to its first screen, then to the top.
export const TABS = [
  { key: "home", label: "shrine" },
  { key: "mail", label: "notes", name: "notes & letters" },
  { key: "chat", label: "chat" },
  { key: "play", label: "play" },
  { key: "me", label: "us" },
];

// Hand-drawn icons, a little wobbly on purpose, in the site's ink-and-paper style. `shape` takes a
// soft fill when the tab is active; `lines` and `dots` are the details drawn on top.
const ICONS = {
  // The shrine: an arched frame on its little shelf, a heart inside.
  shrine: {
    shape: "M6.3 19.4c-.1-3-.1-6 0-8.9.2-3.6 2.6-5.9 5.7-6 3.2 0 5.6 2.4 5.7 6 .1 2.9.1 5.9 0 8.9Z",
    lines: [
      "M4.4 19.6c5.1-.2 10.1-.2 15.2 0",
      "M12 15.4c-1.8-1.2-2.6-2.2-2.4-3.1.2-1 1.5-1.3 2.4-.3.9-1 2.2-.7 2.4.3.2.9-.6 1.9-2.4 3.1Z",
    ],
  },
  home: {
    shape: "M5.3 10.6c-.1 3 .1 6 .3 8.9 4.2.3 8.5.2 12.8-.1.2-3 .2-6 .1-8.9L12.1 4.6Z",
    lines: [
      "M3.5 11.4c2.6-2.2 5.6-4.7 8.6-7.2 2.9 2.4 5.8 4.8 8.5 7.1",
      "M12 17c-1.9-1.3-2.7-2.3-2.5-3.3.2-1.1 1.6-1.4 2.5-.3.9-1.1 2.3-.8 2.5.3.2 1-.6 2-2.5 3.3Z",
    ],
  },
  chat: {
    shape:
      "M4.5 6.9c.3-1.6 1.5-2.3 3.1-2.4 3-.2 6-.2 9 0 1.8.1 2.9 1 3 2.7.2 2 .1 4.2-.1 6.1-.2 1.6-1.3 2.4-2.9 2.5l-6.4.2c-1.5 1.4-3 2.6-4.6 3.6.5-1.3.9-2.5 1.1-3.8-1.3-.2-2.1-1-2.2-2.4-.2-2.2-.2-4.5 0-6.5Z",
    dots: [
      [8.9, 10.3],
      [12, 10.3],
      [15.1, 10.3],
    ],
  },
  play: {
    shape:
      "M7.2 8.4c3.2-.5 6.4-.5 9.6 0 2.6.4 3.8 3 4 5.8.2 2.4-.9 4-2.5 4-1.4 0-2.2-1.2-3.2-2.3-2.1-.2-4.1-.2-6.2 0-1 1.1-1.8 2.3-3.2 2.3-1.6 0-2.7-1.6-2.5-4 .2-2.8 1.4-5.4 4-5.8Z",
    lines: ["M7.8 11.1v3.1", "M6.3 12.7h3.1", "M10.6 6.2c.4-1 1-1.6 1.7-1.9"],
    dots: [
      [15.7, 11.6],
      [17.4, 13.4],
    ],
  },
  mail: {
    shape:
      "M4.2 7.4c.1-.9.7-1.4 1.6-1.4 4.1-.1 8.3-.1 12.4 0 .9 0 1.5.6 1.6 1.5.1 2.9.1 5.9-.1 8.9-.1 1-.7 1.5-1.6 1.6-4.1.1-8.1.1-12.2 0-.9-.1-1.5-.6-1.6-1.5-.2-3.1-.2-6.1-.1-9.1Z",
    lines: [
      "M4.7 6.9c2.3 1.9 4.7 3.7 7.3 5.4 2.6-1.7 5-3.5 7.3-5.4",
      "M4.8 17.3c1.9-1.7 3.6-3.1 5.4-4.4M19.2 17.3c-1.9-1.7-3.6-3.1-5.4-4.4",
    ],
  },
  bow: {
    shape:
      "M11 11.4C8.8 9 6.2 7.6 4.6 8.4c-1.3.7-1.2 4 0 5 1.6 1.2 4.2 0 6.4-1.5Zm2 0c2.2-2.4 4.8-3.8 6.4-3 1.3.7 1.2 4 0 5-1.6 1.2-4.2 0-6.4-1.5Z",
    lines: [
      "M10.7 10.6c.9-.4 1.7-.4 2.6 0 .3.8.3 1.5 0 2.3-.9.4-1.7.4-2.6 0-.3-.8-.3-1.5 0-2.3Z",
      "M11.2 13.1c-.8 2-1.8 3.8-3 5.5M12.8 13.1c.8 2 1.8 3.8 3 5.5",
    ],
  },
  face: {
    shape: "M12 4.3c4.4-.1 7.7 3.2 7.7 7.6.1 4.5-3.2 7.9-7.6 7.9-4.5 0-7.8-3.3-7.8-7.8 0-4.4 3.3-7.6 7.7-7.7Z",
    lines: ["M9.1 14.1c1.6 1.6 4.2 1.6 5.8 0"],
    dots: [
      [9.4, 10.6],
      [14.6, 10.6],
    ],
  },
};

/** Us: this person's round photo from their own sealed card, or their initial on a soft pink. */
function UsIcon() {
  const card = readCard();
  const picture = typeof card?.picture === "string" ? card.picture : null;
  const initial = (card?.name ?? "").trim().slice(0, 1).toLowerCase();
  return (
    <span className="app-tabs__us" aria-hidden="true">
      {picture ? <img src={picture} alt="" width="28" height="28" draggable="false" /> : <span className="app-tabs__initial">{initial || "♡"}</span>}
    </span>
  );
}

function TabIcon({ name }) {
  const icon = ICONS[name];
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path className="app-tabs__fill" d={icon.shape} />
      {icon.lines?.map((d) => <path key={d} d={d} />)}
      {icon.dots?.map(([cx, cy]) => <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="1.05" fill="currentColor" stroke="none" />)}
    </svg>
  );
}

export default function AppTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const current = tabOf(location.pathname);
  // Unread little notes and letters, from the core on this phone.
  const notes = useNotes().data?.unread ?? 0;
  // New notes in this person's own jar count as new in notes & letters too.
  const jar = useJarSummary().data?.fresh ?? 0;
  const chat = useChatSummary().data?.unread ?? 0;
  // Play together: games waiting on this person's move.
  const turns = useDuoTurns();
  const counts = { mail: notes + jar, chat, play: turns };

  useEffect(() => {
    document.body.dataset.appTabs = "on";
    return () => {
      delete document.body.dataset.appTabs;
    };
  }, []);

  function choose(event, key) {
    event.preventDefault();
    haptic("light");
    if (key !== current) {
      const { to, y } = tabTarget(key);
      setPendingRestore(y);
      navigate(to, { replace: true });
      return;
    }
    // The tab partner A is on: back to its first screen, then to the top.
    const depth = tabDepth();
    const root = tabRoot(key);
    if (depth > 0) navigate(-depth);
    else if (`${location.pathname}${location.search}${location.hash}` !== root) navigate(root, { replace: true });
    else {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      document.dispatchEvent(new CustomEvent("app:tab-reselect", { detail: { tab: key } }));
    }
  }

  return (
    <nav className="app-tabs" aria-label="Sections">
      {TABS.map((tab) => {
        const count = counts[tab.key] ?? 0;
        const label = tab.name ?? tab.label;
        const icon = tab.key === "home" ? "shrine" : tab.key;
        return (
          <a
            key={tab.key}
            href={tabRoot(tab.key)}
            className="app-tabs__tab"
            data-tab={tab.key}
            aria-current={current === tab.key ? "page" : undefined}
            aria-label={count > 0 ? (tab.key === "play" ? `${label}, your turn in ${count} ${count === 1 ? "game" : "games"}` : `${label}, ${count} new`) : label}
            onClick={(event) => choose(event, tab.key)}
          >
            <span className="app-tabs__icon">
              {tab.key === "me" ? <UsIcon /> : <TabIcon name={icon} />}
              {count > 0 &&
                (tab.key === "play" ? (
                  // A game waiting on your move: a soft pink dot, not a red number to clear.
                  <span className="app-tabs__dot" aria-hidden="true" />
                ) : (
                  <span className="app-tabs__count" aria-hidden="true">
                    {count > 9 ? "9+" : count}
                  </span>
                ))}
            </span>
            <span className="app-tabs__label" aria-hidden="true">
              {tab.label}
            </span>
          </a>
        );
      })}
    </nav>
  );
}
