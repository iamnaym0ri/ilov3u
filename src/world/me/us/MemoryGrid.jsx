// "Our memories" on Us (round 2; it was the chat's own page): everything either of them kept, each kind in
// the form that suits it. Photos: a grid from edge to edge. Videos: posters to press play on. Voice notes: a
// list, each played right where it is. Letters, notes and messages: papers laid out with room around them,
// each on what it was written on. "everything" shows the newest of each, one kind after the other. The tabs
// stay at the top while it scrolls; a picture opens full screen, words open on their paper.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSession } from "../../../lib/session.js";
import { useMediaUrl } from "../../../lib/chatMedia.js";
import { readCard, useNamesById, usePartnerCard } from "../../../lib/account.js";
import { haptic } from "../../../lib/native.js";
import { namedTap, tapByKey } from "../../../../shared/taps.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { Voice } from "../../../shared/Voice.jsx";
import Sheet from "../../chat/theme/Sheet.jsx";
import { SignalGlyph } from "../../chat/signals.jsx";
import { picturesOf, sortOf, useMemories, useRemoveMemory } from "../../chat/memories/useMemories.js";
import { Viewer } from "../../chat/memories/Viewer.jsx";
import { Critter, critterOf } from "./critters.jsx";
import "../../chat/theme/sheet.css";
import "../../chat/memories/memories.css";
import "./critters.css";
import "./memories.css";

const atOf = (memory) => memory.snapshot?.at ?? memory.createdAt;
const dated = (iso, options) => (iso ? new Date(iso).toLocaleDateString("en-GB", { ...options, timeZone: phoneZone() }).toLowerCase() : "");
const when = (iso) => dated(iso, { day: "numeric", month: "long", year: "numeric" });
const short = (iso) => dated(iso, { day: "numeric", month: "short" });
const month = (iso) => dated(iso, { month: "long", year: "numeric" });
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

const TABS = [
  { key: "all", label: "everything", icon: <path d="M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z" /> },
  {
    key: "photo",
    label: "photos",
    icon: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="3" />
        <path d="m5 16.5 4.2-4 3 2.7 2.3-2 4.5 3.8" />
        <path d="M15 9.3h.01" strokeWidth="2.6" />
      </>
    ),
  },
  { key: "voice", label: "voice notes", icon: <path d="M5 10.5v3M8.5 7.5v9M12 5v14M15.5 8.5v7M19 10.5v3" /> },
  { key: "words", label: "letters & notes", icon: <path d="M6 4.5h12V16L14 20H6ZM14 20v-4h4M9 9h6M9 12.5h3.5" /> },
  {
    key: "video",
    label: "videos",
    icon: (
      <>
        <rect x="3.5" y="6" width="12" height="12" rx="3" />
        <path d="m15.5 11 5-2.7v7.4l-5-2.7z" />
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
  all: ["nothing kept yet", "hold anything in the chat, a photo, a message, a voice note, and tap “save to our memories”. it lands here for both of you."],
  photo: ["no photos yet", "hold a photo in the chat and keep it."],
  video: ["no videos yet", "hold a video in the chat and keep it."],
  words: ["no words yet", "keep a message, a letter or a little note you never want to lose."],
  voice: ["no voice notes yet", "keep the ones you’d play again."],
};

/** Who's who, for every memory: their name, their little one, and the line under it. */
function useWho() {
  const session = useSession().data;
  const myId = session?.me?.id;
  const names = useNamesById(null, { myId, partnerId: session?.partner?.id });
  const partner = usePartnerCard().data ?? null;
  const me = readCard();
  const mine = (memory) => memory.snapshot?.sender === myId;
  return {
    mine,
    name: (memory) => (mine(memory) ? "you" : String(names[memory.snapshot?.sender] ?? partner?.name ?? "your person")),
    critter: (memory) => (mine(memory) ? critterOf(me, partner) : critterOf(partner, me, "bunny", "cat")),
    line: (memory) => {
      const from = memory.kind === "message" ? (mine(memory) ? "from you" : `from ${String(names[memory.snapshot?.sender] ?? "your person")}`) : { note: "a little note", letter: "a letter", jar: "from the jar" }[memory.kind];
      return `${from}, ${when(atOf(memory))}${memory.savedBy === myId ? "" : `, kept by ${String(names[memory.savedBy] ?? "your person")}`}`;
    },
  };
}

/** Where a tile is, so what it opens can grow out of it. */
export const fromBox = (node) => {
  const box = node.getBoundingClientRect();
  return { x: box.left + box.width / 2 - innerWidth / 2, y: box.top + box.height / 2 - innerHeight / 2, s: box.width / innerWidth };
};

/** Newest first, in runs of the same month. */
function byMonth(items) {
  const runs = [];
  for (const memory of items) {
    const title = month(atOf(memory));
    if (runs.at(-1)?.title !== title) runs.push({ title, items: [] });
    runs.at(-1).items.push(memory);
  }
  return runs;
}

// ---------- photos: the grid ----------

function Picture({ item }) {
  const still = item.type === "video" ? (item.poster ?? null) : item.type === "gif" ? { url: item.still ?? item.url } : item;
  const src = useMediaUrl(still);
  return src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} data-sticker={item.type === "sticker" || undefined} /> : <span className="memo__blank" />;
}

function PhotoTile({ memory, who, i, onOpen }) {
  const items = picturesOf(memory);
  const first = items[0];
  return (
    <button type="button" className="memo" style={{ "--i": Math.min(i, 11) }} aria-label={`${items.length > 1 ? `${items.length} pictures` : `a ${!first || first.type === "image" ? "photo" : first.type}`}, ${who.line(memory)}`} onClick={(event) => onOpen(memory, event.currentTarget)}>
      {first ? <Picture item={first} /> : <span className="memo__locked">still unlocking</span>}
      {first?.type === "gif" && <span className="memo__badge">GIF</span>}
      {items.length > 1 && (
        <span className="memo__many">
          <svg width="17" height="17" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d="M5 2h9a2.5 2.5 0 0 1 2.5 2.5V13H15V4.5a1 1 0 0 0-1-1H5Z" />
            <rect x="1.5" y="5" width="12" height="11.5" rx="2.5" />
          </svg>
        </span>
      )}
    </button>
  );
}
const Photos = ({ items, who, onOpen, lead = false }) => (
  <div className="memos__photos" data-lead={(lead && items.length > 2) || undefined}>
    {items.map((memory, i) => (
      <PhotoTile key={memory.id} memory={memory} who={who} i={i} onOpen={onOpen} />
    ))}
  </div>
);

// ---------- videos: posters with a play button ----------

function VideoCard({ memory, who, i, onOpen }) {
  const item = picturesOf(memory)[0];
  return (
    <button type="button" className="film" style={{ "--i": Math.min(i, 8) }} aria-label={`a video, ${item?.duration ? clock(item.duration) : ""}, ${who.line(memory)}`} onClick={(event) => onOpen(memory, event.currentTarget)}>
      {item && <Picture item={item} />}
      <span className="film__play">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" fill="currentColor" />
        </svg>
      </span>
      <span className="film__foot">
        <b>{item?.duration ? clock(item.duration) : "video"}</b>
        <span>{short(atOf(memory))}</span>
      </span>
    </button>
  );
}
const Videos = ({ items, who, onOpen, reel = false }) => (
  <div className={reel ? "memos__reel" : "memos__films"}>
    {items.map((memory, i) => (
      <VideoCard key={memory.id} memory={memory} who={who} i={i} onOpen={onOpen} />
    ))}
  </div>
);

// ---------- voice notes: a list, played in place ----------

const Voices = ({ items, who, onMore }) => (
  <ul className="memos__voices">
    {items.map((memory, i) => (
      <li key={memory.id} style={{ "--i": Math.min(i, 8) }} data-mine={who.mine(memory) || undefined}>
        <span className="memos__speaker" aria-hidden="true">
          <Critter name={who.critter(memory)} size={40} still />
        </span>
        <span className="memos__said">
          <button type="button" className="memos__about" onClick={() => onMore(memory)} aria-label={`${who.line(memory)}. more`}>
            <b>{who.name(memory)}</b>
            <span>{short(atOf(memory))}</span>
            <svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true">
              <path d="M3 3h.01M9 3h.01M15 3h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </button>
          {memory.snapshot.media ? <Voice media={memory.snapshot.media} bars={34} /> : <span className="memo__locked">this one is still unlocking</span>}
        </span>
      </li>
    ))}
  </ul>
);

// ---------- letters, notes, messages: papers with room around them ----------

const wordsOf = (memory) => {
  const s = memory.snapshot;
  if (memory.kind === "message") {
    const tap = s.kind === "tap" ? (tapByKey[s.body] ?? (s.signal ? namedTap(s.body, s.signal) : null)) : null;
    return { tap, text: tap ? tap.label : (s.body ?? ""), paper: "say" };
  }
  if (memory.kind === "jar") return { title: "from the jar", text: s.text, paper: "slip" };
  return { title: s.title, text: s.body, paper: memory.kind };
};
/** About how tall a paper will be, to share them out evenly between the two columns. */
const heightOf = ({ text, title }) => 80 + Math.min(7, Math.ceil(String(text ?? "").length / 19)) * 21 + (title ? 26 : 0);

function Paper({ memory, who, i, onOpen }) {
  const { title, text, tap, paper } = wordsOf(memory);
  return (
    <button type="button" className="paper" data-paper={paper} data-mine={(paper === "say" && who.mine(memory)) || undefined} style={{ "--i": Math.min(i, 8), "--turn": `${((i * 37) % 5) * 0.5 - 1}deg` }} aria-label={`${title ? `${title}. ` : ""}${text}. ${who.line(memory)}`} onClick={() => onOpen(memory)}>
      {tap && <SignalGlyph tap={tap} size={30} />}
      {title && <b>{title}</b>}
      <span className="paper__text">{text}</span>
      <span className="paper__foot">{paper === "say" ? `${who.name(memory)}, ${short(atOf(memory))}` : short(atOf(memory))}</span>
      {paper === "letter" && (
        <svg className="paper__seal" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
          <path d="M15 1.5c3 0 4 2 6.5 2.5S26 6 26.5 8.5 28.5 12 28.5 15s-1.5 4-2 6.5-3 4-5.5 4.5-3.5 2.5-6 2.5-4-1.5-6.5-2.5-4.5-2-5-4.5-2-3.5-2-6.5S3 11 3.5 8.5s2.5-4 5-4.5S12 1.5 15 1.5Z" fill="var(--mat-ruby)" />
          <circle cx="15" cy="15" r="9" fill="none" stroke="var(--mat-ruby-line)" strokeWidth="1.3" />
          <path d="M15 20s-5-3-5-6.3A2.7 2.7 0 0 1 15 12.3a2.7 2.7 0 0 1 5 1.4c0 3.3-5 6.3-5 6.3Z" fill="var(--mat-ruby-line)" />
        </svg>
      )}
      {(paper === "note" || paper === "slip") && <span className="paper__tape" aria-hidden="true" />}
    </button>
  );
}
function Papers({ items, who, onOpen }) {
  const columns = [[], []];
  const tall = [0, 0];
  items.forEach((memory, i) => {
    const c = tall[0] <= tall[1] ? 0 : 1;
    columns[c].push({ memory, i });
    tall[c] += heightOf(wordsOf(memory));
  });
  return (
    <div className="memos__papers">
      {columns.map((column, c) => (
        <div key={c}>
          {column.map(({ memory, i }) => (
            <Paper key={memory.id} memory={memory} who={who} i={i} onOpen={onOpen} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Reading({ memory, meta, onClose, onRemove }) {
  const [asking, setAsking] = useState(false);
  const words = sortOf(memory) === "words" ? wordsOf(memory) : null;
  return (
    <Sheet title={words ? (words.title ?? "words you kept") : "a voice note"} onClose={onClose} className="memo-sheet">
      {words ? (
        <div className="memo-sheet__paper" data-paper={words.paper}>
          {words.tap && <SignalGlyph tap={words.tap} size={40} />}
          <p>{words.text}</p>
          {memory.caption && <p className="memo-sheet__caption">{memory.caption}</p>}
        </div>
      ) : (
        <div className="memo-sheet__voice">{memory.snapshot.media ? <Voice media={memory.snapshot.media} /> : <p className="memo__locked">this one is still unlocking</p>}</div>
      )}
      <div className="memo-sheet__foot">
        <span>{meta}</span>
        {asking ? (
          <span className="memo-sheet__ask">
            <button type="button" data-danger onClick={onRemove}>
              take it out
            </button>
            <button type="button" onClick={() => setAsking(false)}>
              keep
            </button>
          </span>
        ) : (
          <button type="button" className="memo-sheet__remove" onClick={() => setAsking(true)}>
            remove
          </button>
        )}
      </div>
    </Sheet>
  );
}

/** One kept picture or video, full screen (also opened from the journey). */
export function MemoryPicture({ memory, from, onClose }) {
  const who = useWho();
  const remove = useRemoveMemory();
  return (
    <Viewer
      memory={memory}
      items={picturesOf(memory)}
      from={from}
      caption={memory.snapshot.body}
      meta={who.line(memory)}
      onClose={onClose}
      onRemove={() => {
        onClose();
        remove.mutate(memory.id);
      }}
    />
  );
}

/** A kind's own heading on "everything": its name, how many there are, and the way to all of them. */
const Head = ({ title, count, more, onMore }) => (
  <header className="memos__kind">
    <h3>{title}</h3>
    {more ? (
      <button type="button" onClick={onMore} aria-label={`all ${count} ${title}`}>
        all {count}
        <svg width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m1.5 1.5 5 5-5 5" />
        </svg>
      </button>
    ) : (
      <span>{count}</span>
    )}
  </header>
);

const SHOWN = { photo: 6, voice: 3, words: 4, video: 6 };

export default function MemoryGrid({ start = "all" }) {
  const query = useMemories();
  const remove = useRemoveMemory();
  const who = useWho();
  const [tab, setTab] = useState(TABS.some((t) => t.key === start) ? start : "all");
  const [open, setOpen] = useState(null);
  const all = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const kinds = useMemo(() => {
    const sorted = [...all].sort((a, b) => String(atOf(b)).localeCompare(String(atOf(a))));
    return Object.fromEntries(["photo", "video", "voice", "words"].map((kind) => [kind, sorted.filter((memory) => sortOf(memory) === kind)]));
  }, [all]);
  const at = TABS.findIndex((t) => t.key === tab);
  const root = useRef(null);
  // What's new on screen comes in once per tab, not each time something else on the page changes.
  const [fresh, setFresh] = useState(true);
  useLayoutEffect(() => {
    setFresh(true);
    const done = setTimeout(() => setFresh(false), 900);
    return () => clearTimeout(done);
  }, [tab]);
  const choose = (key) => {
    if (key === tab) return;
    haptic("light");
    setTab(key);
    // Further down in a long tab: the new one starts at its top, the tabs where they are.
    if ((root.current?.getBoundingClientRect().top ?? 0) < 0) root.current.scrollIntoView({ block: "start" });
  };
  const show = (memory, tile) => {
    haptic("light");
    setOpen({ memory, from: tile ? fromBox(tile) : null });
  };
  const close = () => setOpen(null);
  const drop = () => {
    const { id } = open.memory;
    close();
    remove.mutate(id);
  };
  const isPicture = open && ["photo", "video"].includes(sortOf(open.memory)) && picturesOf(open.memory).length > 0;

  const draw = {
    photo: (items, preview) => <Photos items={items} who={who} onOpen={show} lead={preview} />,
    video: (items, preview) => <Videos items={items} who={who} onOpen={show} reel={preview} />,
    voice: (items) => <Voices items={items} who={who} onMore={show} />,
    words: (items) => <Papers items={items} who={who} onOpen={show} />,
  };
  const items = tab === "all" ? all : kinds[tab];
  const runs = tab === "all" ? [] : byMonth(items);
  return (
    <section ref={root} className="memos" id="memories" aria-label="our memories">
      <header className="memos__head">
        <h2>our memories</h2>
        {all.length > 0 && <span>{all.length} kept</span>}
      </header>
      <div className="memos__tabs" role="tablist" aria-label="kinds of memories" style={{ "--at": at }}>
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" id={`memos-${t.key}`} aria-selected={t.key === tab} aria-controls="memos-panel" aria-label={t.label} onClick={() => choose(t.key)}>
            <Icon>{t.icon}</Icon>
          </button>
        ))}
        <i className="memos__under" aria-hidden="true" />
      </div>
      <div className="memos__panel" id="memos-panel" role="tabpanel" aria-labelledby={`memos-${tab}`} data-kind={tab} data-fresh={fresh || undefined} key={tab}>
        {tab === "all"
          ? TABS.slice(1).map(({ key, label }) =>
              kinds[key].length ? (
                <section key={key} className="memos__section" data-kind={key}>
                  <Head title={label} count={kinds[key].length} more={kinds[key].length > SHOWN[key]} onMore={() => choose(key)} />
                  {draw[key](kinds[key].slice(0, SHOWN[key]), true)}
                </section>
              ) : null,
            )
          : runs.map((run) => (
              <section key={run.title} className="memos__section" data-kind={tab}>
                {runs.length > 1 && (
                  <header className="memos__kind">
                    <h3>{run.title}</h3>
                    <span>{run.items.length}</span>
                  </header>
                )}
                {draw[tab](run.items, false)}
              </section>
            ))}
      </div>
      {!items.length && !query.isPending && !query.isError && (
        <div className="memos__empty">
          <span className="memos__ghosts" aria-hidden="true">
            {(tab === "all" ? [1, 2, 3] : [at, at, at]).map((t, i) => (
              <i key={i} style={{ "--i": i }}>
                <Icon size={28}>{TABS[t].icon}</Icon>
              </i>
            ))}
          </span>
          <b>{EMPTY[tab][0]}</b>
          <p>{EMPTY[tab][1]}</p>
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
      {open && isPicture && <MemoryPicture memory={open.memory} from={open.from} onClose={close} />}
      {open && !isPicture && <Reading memory={open.memory} meta={who.line(open.memory)} onClose={close} onRemove={drop} />}
    </section>
  );
}
