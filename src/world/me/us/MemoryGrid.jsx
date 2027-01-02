// "Our memories" on Us (round 2; it was the chat's own page), a story by day since round 7: everything either of them kept,
// the newest day first, and in a day each kept thing in a row of its own (MemoryRows.jsx). The tabs show one kind by the same
// rules; the filter beside them (MemoryFilter.jsx) works on all of them. The tabs stay at the top while it scrolls; a
// picture opens full screen, words open on their paper.
import { Suspense, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useSession } from "../../../lib/session.js";
import { mediaSrc } from "../../../lib/chatMedia.js";
import { keptWords, said } from "../../../lib/said.js";
import { useCard, useNamesById, usePartnerCard } from "../../../lib/account.js";
import { useSpaceValues } from "../../../lib/days.js";
import { haptic } from "../../../lib/native.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { still } from "../../../shared/edit/motion.js";
import { Voice } from "../../../shared/Voice.jsx";
import Sheet from "../../chat/theme/Sheet.jsx";
import { SignalGlyph } from "../../chat/signals.jsx";
import { useMemories, useRemoveMemory } from "../../chat/memories/useMemories.js";
import { NO_FILTER, atOf, dayWords, daysOf, filterOn, monthsOf, piecesOf, rowsOf, settled, sortOf } from "../../chat/memories/shelf.js";
import { closeViewer, openViewer } from "../../chat/viewer.js";
import { plainWords, shelfActions } from "../../chat/pictureActions.js";
import { canSaveItem, canShareItem, saveSlide, shareSlide } from "../../chat/savePhotos.js";
import { EmojiText, OurEmojiProvider } from "../../chat/emoji/EmojiText.jsx";
import { dayKey, timeOf } from "../../chat/when.js";
import { FilterButton, FilterChips, FilterSheet } from "./MemoryFilter.jsx";
import { Day, KeptLook, Song, smallOf, wordsOf } from "./MemoryRows.jsx";
import { useAskReady } from "../../../lib/askTurn.js";
import { dayOfDate } from "./milestones.js";
import { useShelfTurn } from "./useShelfTurn.js";
import "../../chat/theme/sheet.css";
import "./memories.css";

let dates = null; // (one writer of dates for all of them: making one takes longer than using it)
const when = (iso) => {
  if (!iso) return "";
  const zone = phoneZone();
  if (dates?.zone !== zone) dates = { zone, write: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: zone }) };
  return dates.write.format(new Date(iso)).toLowerCase();
};

const TABS = [
  { key: "all", label: "everything", short: "all", icon: <path d="M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z" /> },
  {
    key: "photo",
    label: "photos",
    short: "photos",
    icon: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="3" />
        <path d="m5 16.5 4.2-4 3 2.7 2.3-2 4.5 3.8" />
        <path d="M15 9.3h.01" strokeWidth="2.6" />
      </>
    ),
  },
  { key: "voice", label: "voice notes", short: "voice", icon: <path d="M5 10.5v3M8.5 7.5v9M12 5v14M15.5 8.5v7M19 10.5v3" /> },
  { key: "words", label: "letters & notes", short: "words", icon: <path d="M6 4.5h12V16L14 20H6ZM14 20v-4h4M9 9h6M9 12.5h3.5" /> },
  {
    key: "video",
    label: "videos",
    short: "videos",
    icon: (
      <>
        <rect x="3.5" y="6" width="12" height="12" rx="3" />
        <path d="m15.5 11 5-2.7v7.4l-5-2.7z" />
      </>
    ),
  },
  // (Round 14: the question game's cards and the daily question, with both answers.)
  {
    key: "question",
    label: "questions",
    short: "questions",
    icon: (
      <>
        <path d="M8.300 4.800 17 3.400a2 2 0 0 1 2.300 1.700l1.600 10.300a2 2 0 0 1-1.700 2.300l-.8.1" />
        <rect x="3.700" y="6.800" width="11.800" height="14" rx="2.200" />
        <path d="M7.700 12.100a1.950 1.950 0 1 1 2.900 1.700c-.7.400-1 .8-1 1.500" />
        <path d="M9.600 17.800h.01" strokeWidth="2.300" />
      </>
    ),
  },
];
const Icon = ({ children, size = 23 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const EMPTY = {
  all: ["nothing kept yet", "hold anything in the chat, a photo, a message, a voice note, and tap “keep in our memories”. it lands here for both of you."],
  photo: ["no photos yet", "hold a photo in the chat and keep it."],
  video: ["no videos yet", "hold a video in the chat and keep it."],
  words: ["no words yet", "keep a message, a letter or a little note you never want to lose."],
  voice: ["no voice notes yet", "keep the ones you’d play again."],
  question: ["no questions yet", "once you’ve both answered a card in questions, on play, or the question of the day, tap “keep”. it lands here with both answers."],
};

/** Who's who, for every memory: their name, their face as they dress it, and the lines about it. */
export function useWho() {
  const session = useSession().data;
  const myId = session?.me?.id;
  const names = useNamesById(null, { myId, partnerId: session?.partner?.id });
  const partner = usePartnerCard().data ?? null;
  const me = useCard();
  return useMemo(() => {
    const mine = (memory) => memory.snapshot?.sender === myId;
    const them = String(partner?.name ?? names[session?.partner?.id] ?? "your person");
    const name = (memory) => (mine(memory) ? "you" : them);
    const faces = [
      { picture: me?.picture, name: me?.name ?? "you", ring: me?.ring, look: me?.name ? me.nameLook : null },
      { picture: partner?.picture, name: them, ring: partner?.ring, look: partner?.name ? partner.nameLook : null },
    ];
    return {
      me: myId,
      them,
      mine,
      name,
      face: (memory) => faces[mine(memory) ? 0 : 1],
      time: (memory) => timeOf(atOf(memory)),
      small: (memory) => `${name(memory)}, ${timeOf(atOf(memory))}`,
      since: (memory) => `${when(atOf(memory))}${memory.savedBy === myId ? "" : `, kept by ${them}`}`,
      line: (memory) => {
        const from = memory.kind === "message" ? (mine(memory) ? "from you" : `from ${them}`) : { note: "a little note", letter: "a letter", jar: "from the jar", question: "from both of you" }[memory.kind];
        return `${from}, ${when(atOf(memory))}${memory.savedBy === myId ? "" : `, kept by ${them}`}`;
      },
    };
  }, [myId, session?.partner?.id, partner, me, names]);
}

/** Taking something out asks once. `className` of its two forms: on paper and over a picture. */
function TakeOut({ className, onRemove, first = "take it out" }) {
  const [asking, setAsking] = useState(false);
  return asking ? (
    <span className={`${className}__ask`}>
      <button type="button" data-danger onClick={onRemove}>
        {first}
      </button>
      <button type="button" onClick={() => setAsking(false)}>
        keep
      </button>
    </span>
  ) : (
    <button type="button" className={`${className}__remove`} onClick={() => setAsking(true)}>
      remove
    </button>
  );
}

function Reading({ memory, meta, onClose, onRemove }) {
  if (sortOf(memory) === "question") {
    return (
      <Suspense fallback={null}>
        <KeptLook memory={memory} meta={meta} onClose={onClose}>
          <TakeOut className="qa-leave" onRemove={onRemove} />
        </KeptLook>
      </Suspense>
    );
  }
  const words = sortOf(memory) === "words" ? wordsOf(memory) : null;
  return (
    <Sheet title={words ? (words.title ?? "words you kept") : "a voice note"} onClose={onClose} className="memo-sheet">
      {words ? (
        <div className="memo-sheet__paper" data-paper={words.paper}>
          {words.tap && <SignalGlyph tap={words.tap} size={40} />}
          {words.song && <Song url={words.song} />}
          {words.song && (
            <a className="memo-sheet__listen" href={words.song} target="_blank" rel="noopener noreferrer">
              listen to it
            </a>
          )}
          {words.text && <p><EmojiText text={words.text} map={words.emoji} /></p>}
          {memory.caption && <p className="memo-sheet__caption">{memory.caption}</p>}
        </div>
      ) : (
        <div className="memo-sheet__voice">{memory.snapshot.media ? <Voice media={memory.snapshot.media} /> : <p className="mm-locked">this one is still unlocking</p>}</div>
      )}
      <div className="memo-sheet__foot">
        <span>{meta}</span>
        <TakeOut className="memo-sheet" onRemove={onRemove} />
      </div>
    </Sheet>
  );
}

// ---------- full screen: the chat's own viewer, through every picture that's kept ----------

/** A picture as the viewer takes it. `node`: its tile, which it grows out of and goes back into. */
const slideOf = ({ item }, node) => {
  const [w, h] = [item.width || 1080, item.height || 1080];
  const k = Math.max(1, 1080 / w); // (a sticker or a small GIF still fills the width)
  return { type: item.type === "video" ? "video" : item.type === "gif" ? "gif" : "image", src: mediaSrc(item), mp4: item.type === "gif" && item.mp4 ? mediaSrc({ url: item.mp4 }) : null, poster: item.poster ? mediaSrc(item.poster) : null, thumb: smallOf(item), width: w * k, height: h * k, alt: item.alt ?? "", duration: item.duration ?? null, element: node ?? undefined, item };
};

/**
 * The viewer over our memories: `show(pieces, index, nodeOf, onClose)`. Round it: who it's from and when, its words; show it in
 * the chat, take it out, save it.
 */
export function useShelfViewer(who) {
  const remove = useRemoveMemory();
  const navigate = useNavigate();
  const now = useRef({});
  now.current = { who, remove, navigate };
  // (It lies over the page: whatever opens next would be under it.)
  useEffect(() => () => closeViewer(), []);
  return useCallback((pieces, index, nodeOf = () => null, onClose = null) => {
    const row = pieces; // (the same list the caller makes longer)
    const inChat = (memory) => memory.kind === "message" && Boolean(memory.parent);
    return openViewer(row.map((piece) => slideOf(piece, nodeOf(piece))), index, {
      onClose,
      place: (i) => nodeOf(row[i]),
      about: (i) => ({ who: now.current.who.name(row[i].memory), when: now.current.who.since(row[i].memory), words: plainWords(row[i].memory.snapshot.body, row[i].memory.snapshot.emoji) }),
      actions: (i) => {
        const { memory, item } = row[i];
        return shelfActions({ slide: item, can: { show: inChat(memory), save: canSaveItem(item), share: canShareItem(item) } });
      },
      onAction: (what, i) => {
        const { memory, item, part } = row[i];
        const how = { at: atOf(memory), n: 0 };
        if (what === "save") return saveSlide(item, how);
        if (what === "share") return shareSlide(item, how);
        closeViewer({ smooth: true });
        if (what === "show") now.current.navigate(`/world/chat?message=${encodeURIComponent(memory.parent)}`);
        if (what === "out") now.current.remove.mutate({ memory, part }, { onSuccess: () => said(keptWords({ keep: false })), onError: () => said({ title: "that didn’t work", text: "try it again in a moment", mark: "out" }) });
        return undefined;
      },
    });
  }, []);
}

const KEYS = TABS.map((t) => t.key);
const FIRST = 18, MORE = 18; // rows drawn at first, and with each screen's end that comes near
// How it was left, for as long as the app is open: coming back to Us finds the same tab, filter and place.
const left = { tab: null, filter: NO_FILTER, shown: {} };

export default memo(function MemoryGrid(props) {
  return (
    <OurEmojiProvider>
      <Shelves {...props} />
    </OurEmojiProvider>
  );
});

/** One kind's days, as many as have been scrolled to. */
const Panel = memo(function Panel({ kind, on, rows, today, since, shown, onMore, ...how }) {
  const days = useMemo(() => daysOf(rows).map((one) => ({ ...one, words: dayWords(one.day, today) })), [rows, today]);
  const end = useRef(null);
  let n = 0;
  const near = days.filter((day) => (n < shown ? ((n += day.rows.length), true) : false));
  const more = near.length < days.length;
  useEffect(() => {
    if (!on || !more || !end.current) return undefined;
    const watch = new IntersectionObserver((reports) => reports.at(-1).isIntersecting && onMore(kind), { rootMargin: "0px 0px 1400px 0px" });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [on, more, near.length, kind, onMore]);
  return (
    <div className="mm-panel" id={`memos-panel-${kind}`} data-panel={kind} data-on={on || undefined} role="tabpanel" aria-labelledby={`memos-${kind}`} inert={!on}>
      {near.map(({ day, words, rows: some }) => (
        <Day key={day} day={day} words={words} nth={since ? dayOfDate(since, day) : 0} rows={some} {...how} />
      ))}
      {more && <span ref={end} className="mm-more" aria-hidden="true" />}
    </div>
  );
});

function Shelves({ start = "all" }) {
  const { query, all, left: unread, until, useMore } = useMemories();
  const remove = useRemoveMemory();
  const who = useWho();
  const since = useSpaceValues().data?.together?.since ?? null;
  const [tab, setTab] = useState(() => (KEYS.includes(start) && start !== "all" ? start : (left.tab ?? "all")));
  const [filter, setFilter] = useState(left.filter);
  const [shown, setShown] = useState(left.shown);
  const [visited, setVisited] = useState(() => new Set([tab])); // the kinds seen so far stay in the page
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(null);
  const [bared, setBared] = useState(() => new Set());
  const [run, setRun] = useState(null); // the open viewer: { pieces, add }
  const showPicture = useShelfViewer(who);
  const today = dayKey(new Date().toISOString());
  const rowsFor = useMemo(() => {
    const made = new Map();
    const rowsNow = (kind) => settled(rowsOf(all, kind, filter, { me: who.me, today }), until, filter.order === "old");
    return (kind) => (made.has(kind) ? made : made.set(kind, rowsNow(kind))).get(kind);
  }, [all, until, filter, who.me, today]);
  const months = useMemo(() => monthsOf(all), [all]);
  useEffect(() => void Object.assign(left, { tab, filter, shown }), [tab, filter, shown]);

  const root = useRef(null);
  const tabs = useRef(null);
  const under = useRef(null);
  const stage = useRef(null);
  // ("questions" is there with the question game, and wherever one of them is kept.)
  const asks = useAskReady(), asked = asks || all.some((memory) => memory.kind === "question");
  const kinds = useMemo(() => (asked ? TABS : TABS.filter((t) => t.key !== "question")), [asked]);
  const keys = useMemo(() => kinds.map((t) => t.key), [kinds]);
  const at = Math.max(0, keys.indexOf(tab));
  // The next page is here before anybody gets to it. All of them: for the filter's numbers, "the oldest first" and the viewer, which
  // counts them and swipes through them all.
  const filtered = filterOn(filter).length > 0;
  useMore(picking || filtered || Boolean(run) || rowsFor(tab).length < (shown[tab] ?? FIRST) + MORE);
  const show = useCallback((key) => {
    setShown((was) => ({ ...was, [key]: FIRST })); // (it starts at its top)
    setVisited((was) => (was.has(key) ? was : new Set(was).add(key)));
    setTab(key);
  }, []);
  const turn = useShelfTurn({ tabs, under, stage, keys, at: tab, onTurn: show });
  const choose = (key) => key !== tab && (haptic("light"), turn(key));
  const more = useCallback((key) => setShown((was) => ({ ...was, [key]: (was[key] ?? FIRST) + MORE })), []);

  // "Kept in our memories" was tapped (shared/SaidIsland.jsx): that kind, at the top of the shelf, with nothing hidden.
  useEffect(() => {
    const come = ({ detail }) => {
      setFilter(NO_FILTER);
      show(KEYS.includes(detail) ? detail : "all");
      requestAnimationFrame(() => root.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
    };
    window.addEventListener("ilov3u:shelf", come);
    return () => window.removeEventListener("ilov3u:shelf", come);
  }, [show]);

  // ---------- the filter ----------
  const change = (some) => {
    setFilter((was) => ({ ...was, ...some }));
    setShown({});
    setVisited(new Set([tab]));
  };
  // What's left comes up softly; further down, the list goes back to its top, right under the tabs.
  const was = useRef(filter);
  useLayoutEffect(() => {
    if (was.current === filter) return;
    was.current = filter;
    const hidden = tabs.current.getBoundingClientRect().bottom - under.current.getBoundingClientRect().top;
    if (hidden > 1) window.scrollBy({ top: -hidden, behavior: "instant" });
    stage.current.querySelector(":scope > [data-on]")?.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  }, [filter]);
  const pick = () => {
    haptic("light");
    setPicking(true);
    // (So the list it works on can be seen over the sheet.)
    const down = tabs.current.getBoundingClientRect().top - (parseFloat(getComputedStyle(tabs.current).top) || 0);
    if (down > 1) window.scrollBy({ top: Math.ceil(down), behavior: still() ? "instant" : "smooth" });
  };

  // The bar's own ground: from shortly before it stands at the top. (The watched window has no lower end, so a jump down the page
  // counts as well: whatever isn't seen is above the line.)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return void tabs.current?.toggleAttribute("data-docked", true);
    const line = Math.round(parseFloat(getComputedStyle(tabs.current).top) || 0) + 60;
    const watch = new IntersectionObserver((reports) => tabs.current?.toggleAttribute("data-docked", !reports.at(-1).isIntersecting), { rootMargin: `${-line}px 0px 1000000px 0px` });
    watch.observe(root.current.querySelector(".memos__head"));
    return () => watch.disconnect();
  }, []);
  // A day's name is never cut by the bar: just before it gets there it's gone.
  const rows = rowsFor(tab);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || !tabs.current) return undefined;
    const line = Math.round(tabs.current.offsetHeight + (parseFloat(getComputedStyle(tabs.current).top) || 0)) + 12;
    const watch = new IntersectionObserver((reports) => reports.forEach(({ target, isIntersecting, intersectionRect: part, boundingClientRect: box }) => target.toggleAttribute("data-past", !isIntersecting || part.top > box.top + 0.5)), { rootMargin: `${-line}px 200px 1000000px 200px`, threshold: [0, 0.25, 0.5, 0.75, 0.9, 0.96, 1] });
    stage.current.querySelectorAll(":scope > [data-on] .mm-day__head").forEach((node) => watch.observe(node));
    return () => watch.disconnect();
  }, [tab, rows, shown]);

  // Under a sheet the page holds still from its root: held at the body (as Sheet does alone), the tabs would jump off the screen.
  const sheet = Boolean(picking || open);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("mm-held", sheet);
    return () => document.documentElement.classList.remove("mm-held");
  }, [sheet]);

  // ---------- opening ----------
  const read = useCallback((memory) => {
    haptic("light");
    setOpen({ memory });
  }, []);
  const latest = useRef({});
  latest.current = { rows, showPicture };
  /** A tap on a tile: a blurred one comes clear first; else the viewer, through everything on this tab in the story's order. */
  const view = useCallback((piece, veil) => {
    haptic("light");
    if (veil) return setBared((was) => new Set(was).add(piece.key));
    const panel = stage.current.querySelector(":scope > [data-on]");
    // (Those still blurred on the page stay out of the row: nobody swipes into one.)
    const veiled = new Set([...panel.querySelectorAll("[data-veil]")].map((node) => node.dataset.piece));
    const row = latest.current.rows.flatMap((one) => [...one.photos, ...one.films]).filter((one) => !veiled.has(one.key));
    const nodeOf = (one) => panel.querySelector(`[data-piece="${CSS.escape(one.key)}"]`); // (as it is then: more rows may have come)
    // (It goes on through what's read while it's open: the same list, made longer.)
    const added = latest.current.showPicture(row, row.findIndex((one) => one.key === piece.key), nodeOf, () => setRun(null));
    setRun({ pieces: row, add: (some) => (row.push(...some), added.then((viewer) => viewer?.more(some.map((one) => slideOf(one))))) });
    return added;
  }, []);
  useEffect(() => {
    if (!run) return;
    const row = rowsFor(tab).flatMap((one) => [...one.photos, ...one.films]);
    const from = row.findIndex((one) => one.key === run.pieces.at(-1).key);
    if (from >= 0 && from + 1 < row.length) run.add(row.slice(from + 1));
  }, [run, rowsFor, tab]);
  const close = () => setOpen(null);
  const drop = () => {
    const { memory } = open;
    close();
    remove.mutate({ memory }, { onSuccess: () => said({ ...keptWords({ keep: false }), ...(memory.kind === "question" ? { text: "both answers stay where they were" } : {}) }) });
  };

  const ready = !query.isPending && !query.isError && (rows.length > 0 || !unread);
  const total = all.length + unread;
  return (
    <section ref={root} className="memos" id="memories" aria-label="our memories">
      <header className="memos__head">
        <h2>our memories</h2>
        {total > 0 && <span>{filtered && !unread ? `${rowsFor("all").length} of ${total}` : `${total} kept`}</span>}
      </header>
      <div ref={tabs} className="mm-bar">
        <div className="mm-tabs" role="tablist" aria-label="kinds of memories" style={{ "--at": at, "--of": kinds.length }}>
          {kinds.map((t) => (
            <button key={t.key} type="button" role="tab" id={`memos-${t.key}`} aria-selected={t.key === tab} aria-controls={`memos-panel-${t.key}`} aria-label={t.label} onClick={() => choose(t.key)}>
              <Icon>{t.icon}</Icon>
            </button>
          ))}
          <i className="mm-tabs__under" aria-hidden="true" />
        </div>
        {all.length > 0 && <FilterButton filter={filter} onOpen={pick} />}
      </div>
      <div ref={under} className="mm-under">
        <FilterChips filter={filter} them={who.them} today={today} onChange={change} />
        <div ref={stage} className="mm-stage" data-none={(ready && !all.length) || undefined}>
          {KEYS.filter((key) => visited.has(key)).map((key) => (
            <Panel key={key} kind={key} on={key === tab} rows={rowsFor(key)} today={today} since={since} shown={shown[key] ?? FIRST} onMore={more} who={who} bared={bared} onOpen={view} onRead={read} />
          ))}
          {!rows.length && ready && (
            <div className="memos__empty">
              <span className="memos__ghosts" aria-hidden="true">
                {(tab === "all" ? [1, 2, 3] : [at, at, at]).map((t, i) => (
                  <i key={i} style={{ "--i": i }}>
                    <Icon size={28}>{kinds[t].icon}</Icon>
                  </i>
                ))}
              </span>
              <b>{filtered && all.length ? "nothing like that yet" : EMPTY[tab][0]}</b>
              {filtered && all.length ? (
                <button type="button" onClick={() => (haptic("light"), change(NO_FILTER))}>
                  clear the filter
                </button>
              ) : (
                <p>{EMPTY[tab][1]}</p>
              )}
            </div>
          )}
          {query.isError && (
            <p className="memos__empty" role="alert">
              your memories couldn’t load.{" "}
              <button type="button" onClick={() => query.refetch()}>
                try again
              </button>
            </p>
          )}
        </div>
      </div>
      {open && <Reading memory={open.memory} meta={who.line(open.memory)} onClose={close} onRemove={drop} />}
      {picking && (
        <FilterSheet
          filter={filter}
          kinds={kinds.map((t) => ({ ...t, icon: <Icon>{t.icon}</Icon>, count: rowsFor(t.key).length }))}
          kind={tab}
          months={months}
          them={who.them}
          today={today}
          count={rows.length}
          onChange={change}
          onKind={turn}
          onClose={() => setPicking(false)}
        />
      )}
    </section>
  );
}
