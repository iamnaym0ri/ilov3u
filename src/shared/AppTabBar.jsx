import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useChatSummary } from "../lib/chat.js";
import { useNotes } from "../lib/notes.js";
import { haptic } from "../lib/native.js";
import { tabOf, tabRoot } from "../lib/appLinks.js";
import { tabDepth } from "./AppFrame.jsx";
import { goToTab, onGoing } from "./glide.js";
import "./AppTabBar.css";
import { useDuoTurns } from "../world/play/together/useDuo.js";
import { useCard } from "../lib/account.js";
import { RingAround } from "../world/me/us/rings/Ring.jsx";
import { DRAWN } from "../world/me/us/rings/list.js";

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

// Small drawings, not signs (round 3): the portrait in its frame, a letter in its envelope, a chatty bubble, a pad with
// a heart on it. Two or three flat tones and one line, on a sheet of 32; quieter while another tab is open, in full
// colour on their own (AppTabBar.css: `ti-` line, paper, soft, red, gold, leaf). The named parts move when it opens.
// What moves for as long as something waits there (the letter, the bubble) is a sheet of its own, laid over the others: the
// phone then moves it by itself. Inside a drawing it would have to be drawn anew on every frame, on every page. A list: [its name, the drawing].
const HEART = "M0 3.4C-2.6 1.5-3.9.2-3.9-1.5A2.1 2.1 0 0 1 0-2.4A2.1 2.1 0 0 1 3.9-1.5C3.9.2 2.6 1.5 0 3.4Z";
const ICONS = {
  shrine: (
    <g className="ti-swing">
      <path className="ti-line ti-out" d="M11.4 7.4 16 3l4.6 4.4" />
      <rect className="ti-gold ti-line" x="6" y="7" width="20" height="22" rx="4" />
      <rect className="ti-paper ti-line" x="9.7" y="10.7" width="12.6" height="14.6" rx="2" />
      <g transform="translate(16 18.4) scale(1.12)">
        <path className="ti-red ti-beat" d={HEART} />
      </g>
      <g transform="translate(7.4 8.6)">
        <path className="ti-leaf" d="M1.4 1.2C4.6.8 6 2.4 6 4.8 3.2 5 1.6 3.8 1.4 1.2Z" />
        {[0, 72, 144, 216, 288].map((turn) => (
          <circle key={turn} className="ti-petal" cx="0" cy="-2.6" r="2" transform={`rotate(${turn})`} />
        ))}
        <circle className="ti-heart-gold" r="1.5" />
      </g>
    </g>
  ),
  mail: [
    [undefined, <path key="back" className="ti-soft ti-line" d="M4 13.4 14.2 6.6Q16 5.4 17.8 6.6L28 13.4V16H4Z" />],
    ["ti-letter", (
      <>
        <rect className="ti-paper ti-line" x="7.6" y="5.6" width="16.8" height="16" rx="2" />
        <path className="ti-words" d="M11 9.8h7M11 12.8h10" />
      </>
    )],
    [undefined, (
    <>
      <path className="ti-soft ti-line" d="M4 13.4 14 19.8Q16 21 18 19.8L28 13.4V25.2Q28 28 25.2 28H6.8Q4 28 4 25.2Z" />
      <path className="ti-line ti-thin" d="M5 27 12 19.6M27 27 20 19.6" />
      <g transform="translate(16 21)">
        <circle className="ti-red" r="4.1" />
        <path className="ti-paper" transform="scale(.56)" d={HEART} />
      </g>
    </>
    )],
  ],
  chat: [
    ["ti-behind", <path key="behind" className="ti-red" d="M17.4 4H25Q29.4 4 29.4 8.4V12.8Q29.4 16.4 26.6 17L27.4 20 22 17.2H17.4Q13 17.2 13 12.8V8.4Q13 4 17.4 4Z" />],
    ["ti-talk", (
      <>
        <path className="ti-paper ti-line" d="M8.4 9.4H19Q24.4 9.4 24.4 14.8V19Q24.4 24.4 19 24.4H12.8L7 28.4 7.7 24.3Q3 23.7 3 19V14.8Q3 9.4 8.4 9.4Z" />
        <g className="ti-eyes">
          <circle className="ti-dot" cx="10" cy="15.8" r="1.35" />
          <circle className="ti-dot" cx="17.4" cy="15.8" r="1.35" />
        </g>
        <path className="ti-line" d="M11.8 18.4Q13.7 20.6 15.6 18.4" />
        <path className="ti-cheek" d="M6.6 18.6h2M18.8 18.6h2" />
      </>
    )],
  ],
  play: (
    <g className="ti-shake">
      <path className="ti-line ti-out" d="M16 9.6C16 6.4 18.4 6.8 19.2 4.6" />
      <path className="ti-soft ti-line" d="M10 9.6H22C27 9.6 29.4 15 29.6 21 29.7 24.6 28.2 26.8 25.9 26.8 23.4 26.8 22.4 24.6 20.6 22.8H11.4C9.6 24.6 8.6 26.8 6.1 26.8 3.8 26.8 2.3 24.6 2.4 21 2.6 15 5 9.6 10 9.6Z" />
      <path className="ti-paper ti-line ti-thin" d="M8.9 12.6h2.4v2.1h2.1v2.4h-2.1v2.1H8.9v-2.1H6.8v-2.4h2.1Z" />
      <circle className="ti-gold ti-line ti-thin ti-press" cx="24.6" cy="18" r="1.8" />
      <g transform="translate(20.4 14.6) scale(.86)">
        <path className="ti-red ti-press ti-press--late" d={HEART} />
      </g>
    </g>
  ),
};

/** Us: this person's round photo from their own sealed card, or their initial on a soft pink, in the ring they wear. */
function UsIcon({ open }) {
  const card = useCard();
  const ring = card?.ring && card.ring !== "plain" ? card.ring : null;
  const drawn = DRAWN.has(ring);
  const picture = typeof card?.picture === "string" ? card.picture : null;
  const initial = (card?.name ?? "").trim().slice(0, 1).toLowerCase();
  const face = (
    <span className="app-tabs__us" data-ring={drawn ? "drawn" : (ring ?? undefined)} aria-hidden="true">
      {picture ? <img src={picture} alt="" width="34" height="34" draggable="false" /> : <span className="app-tabs__initial">{initial || "♡"}</span>}
    </span>
  );
  // (A drawn one stands still in the bar and has its one slow motion while Us is open.)
  return drawn ? (
    <RingAround className="app-tabs__ring" ring={ring} size={29} life={open ? "soft" : "none"}>
      {face}
    </RingAround>
  ) : (
    face
  );
}

function TabIcon({ name }) {
  const sheets = Array.isArray(ICONS[name]) ? ICONS[name] : [[undefined, ICONS[name]]];
  return sheets.map(([part, drawing], i) => (
    <svg key={i} className={part} viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
      {drawing}
    </svg>
  ));
}

export default function AppTabBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const at = tabOf(location.pathname);
  // Where it goes, from the tap on: the page itself takes a moment longer.
  const [going, setGoing] = useState(null);
  useEffect(() => onGoing(setGoing), []);
  const current = going ?? at;
  // Unread little notes and letters, from the core on this phone. What waits in the jar isn’t news
  // (request 519): it’s there whenever they want one.
  const notes = useNotes().data?.unread ?? 0;
  const chat = useChatSummary().data?.unread ?? 0;
  // Play together: games waiting on this person's move.
  const turns = useDuoTurns();
  const counts = { mail: notes, chat, play: turns };

  useEffect(() => {
    document.body.dataset.appTabs = "on";
    return () => {
      delete document.body.dataset.appTabs;
    };
  }, []);

  function choose(event, key) {
    event.preventDefault();
    haptic("light");
    if (going || key !== at) return void goToTab(key);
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
            data-news={count > 0 || undefined}
            aria-current={current === tab.key ? "page" : undefined}
            aria-label={count > 0 ? (tab.key === "play" ? `${label}, your turn in ${count} ${count === 1 ? "game" : "games"}` : `${label}, ${count} new`) : label}
            onClick={(event) => choose(event, tab.key)}
          >
            <span className="app-tabs__icon">
              {tab.key === "me" ? <UsIcon open={tab.key === current} /> : <TabIcon name={icon} />}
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
