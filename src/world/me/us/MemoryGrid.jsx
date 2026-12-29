// "Our memories" on Us (round 2; it was the chat's own page): everything either of them kept, each kind in
// the form that suits it. Photos: a grid from edge to edge. Videos: posters to press play on. Voice notes: a
// list, each played right where it is. Letters, notes and messages: papers laid out with room around them,
// each on what it was written on. "everything" shows the newest of each, one kind after the other. The tabs
// stay at the top while it scrolls; a picture opens full screen, words open on their paper.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSession } from "../../../lib/session.js";
import { mediaSrc, useMediaUrl } from "../../../lib/chatMedia.js";
import { keptWords, said } from "../../../lib/said.js";
import { useSongPreview } from "../../../lib/songCard.js";
import { useCard, useNamesById, usePartnerCard } from "../../../lib/account.js";
import { haptic } from "../../../lib/native.js";
import { namedTap, tapByKey } from "../../../../shared/taps.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { Voice } from "../../../shared/Voice.jsx";
import Sheet from "../../chat/theme/Sheet.jsx";
import { SignalGlyph } from "../../chat/signals.jsx";
import { picturesOf, piecesOf, sortOf, useMemories, useRemoveMemory } from "../../chat/memories/useMemories.js";
import { SaveOne, useViewer } from "../../chat/ViewerBar.jsx";
import { useVeils } from "../../chat/media.jsx";
import { EmojiText, OurEmojiProvider } from "../../chat/emoji/EmojiText.jsx";
import { Critter, critterOf } from "./critters.jsx";
import "../../chat/theme/sheet.css";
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
  const me = useCard();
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

/** Newest first, in runs of the same month. */
function byMonth(items) {
  const runs = [];
  for (const memory of items) {
    const title = month(atOf(memory.memory ?? memory));
    if (runs.at(-1)?.title !== title) runs.push({ title, items: [] });
    runs.at(-1).items.push(memory);
  }
  return runs;
}

// ---------- photos: the grid ----------

/** What a tile shows of it: a film its first picture, a GIF its still. */
const stillOf = (item) => (item.type === "video" ? (item.poster ?? null) : item.type === "gif" ? { url: item.still ?? item.url } : item);
const smallOf = (item) => mediaSrc(item.type === "image" && item.thumb ? { ...item, url: item.thumb } : stillOf(item));

function Picture({ item }) {
  const src = useMediaUrl(stillOf(item));
  return src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false} data-sticker={item.type === "sticker" || undefined} /> : <span className="memo__blank" />;
}

/** Under Sensitive Content Warnings one of theirs stays blurred here too, until it's tapped. */
function useVeil(piece, who, bared) {
  const link = useMemo(() => [mediaSrc(piece.item) ?? ""], [piece.item]);
  return useVeils(link, who.mine(piece.memory))[0] !== "show" && !bared.has(piece.key);
}

/** One picture. Every picture of a bundle that was kept has its own place. */
function PhotoTile({ piece, who, i, bared, onOpen }) {
  const { item, memory } = piece;
  const veil = useVeil(piece, who, bared);
  return (
    <button type="button" className="memo" data-piece={piece.key} data-veil={veil || undefined} style={{ "--i": Math.min(i, 11) }} aria-label={veil ? "a picture that may be sensitive, blurred, tap to see it" : `a ${item.type === "image" ? "photo" : item.type}, ${who.line(memory)}`} onClick={() => onOpen(piece, veil)}>
      <Picture item={item} />
      {item.type === "gif" && <span className="memo__badge">GIF</span>}
    </button>
  );
}
const Photos = ({ items, who, bared, onOpen, lead = false }) => (
  <div className="memos__photos" data-lead={(lead && items.length > 2) || undefined}>
    {items.map((piece, i) => (
      <PhotoTile key={piece.key} piece={piece} who={who} i={i} bared={bared} onOpen={onOpen} />
    ))}
  </div>
);

// ---------- videos: posters with a play button ----------

function VideoCard({ piece, who, i, bared, onOpen }) {
  const { item, memory } = piece;
  const veil = useVeil(piece, who, bared);
  return (
    <button type="button" className="film" data-piece={piece.key} data-veil={veil || undefined} style={{ "--i": Math.min(i, 8) }} aria-label={veil ? "a video that may be sensitive, blurred, tap to see it" : `a video, ${item.duration ? clock(item.duration) : ""}, ${who.line(memory)}`} onClick={() => onOpen(piece, veil)}>
      <Picture item={item} />
      <span className="film__play">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" fill="currentColor" />
        </svg>
      </span>
      <span className="film__foot">
        <b>{item.duration ? clock(item.duration) : "video"}</b>
        <span>{short(atOf(memory))}</span>
      </span>
    </button>
  );
}
const Videos = ({ items, who, bared, onOpen, reel = false }) => (
  <div className={reel ? "memos__reel" : "memos__films"}>
    {items.map((piece, i) => (
      <VideoCard key={piece.key} piece={piece} who={who} i={i} bared={bared} onOpen={onOpen} />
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
    if (s.kind === "song" && s.media?.url) return { song: s.media.url, text: s.body ?? "", paper: "say" };
    return { tap, text: tap ? tap.label : (s.body ?? ""), emoji: s.emoji, paper: "say" };
  }
  if (memory.kind === "jar") return { title: "from the jar", text: s.text, paper: "slip" };
  return { title: s.title, text: s.body, paper: memory.kind };
};
/** About how tall a paper will be, to share them out evenly between the two columns. */
const heightOf = ({ text, title, song }) => (song ? 210 : 80 + Math.min(7, Math.ceil(String(text ?? "").length / 19)) * 21 + (title ? 26 : 0));

/** A song they sent: its cover, what it's called and who sings it (this phone asks the music service, as in the chat). */
function Song({ url }) {
  const preview = useSongPreview(url).data;
  return (
    <span className="paper__song">
      <span className="paper__cover">{preview?.cover ? <img src={preview.cover} alt="" loading="lazy" referrerPolicy="no-referrer" draggable={false} /> : <span aria-hidden="true">♫</span>}</span>
      <b>{preview?.title ?? "a song"}</b>
      {preview?.artist && <span>{preview.artist}</span>}
    </span>
  );
}

function Paper({ memory, who, i, onOpen }) {
  const { title, text, tap, song, emoji, paper } = wordsOf(memory);
  return (
    <button type="button" className="paper" data-paper={paper} data-mine={(paper === "say" && who.mine(memory)) || undefined} style={{ "--i": Math.min(i, 8), "--turn": `${((i * 37) % 5) * 0.5 - 1}deg` }} aria-label={`${title ? `${title}. ` : ""}${song ? "a song" : text}. ${who.line(memory)}`} onClick={() => onOpen(memory)}>
      {tap && <SignalGlyph tap={tap} size={30} />}
      {title && <b>{title}</b>}
      {song && <Song url={song} />}
      {(text || !song) && <span className="paper__text"><EmojiText text={text} map={emoji} /></span>}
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
        <div className="memo-sheet__voice">{memory.snapshot.media ? <Voice media={memory.snapshot.media} /> : <p className="memo__locked">this one is still unlocking</p>}</div>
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
  return { type: item.type === "video" ? "video" : "image", src: mediaSrc(item), mp4: item.type === "gif" && item.mp4 ? mediaSrc({ url: item.mp4 }) : null, poster: item.poster ? mediaSrc(item.poster) : null, thumb: smallOf(item), width: w * k, height: h * k, alt: item.alt ?? "", element: node ?? undefined, item };
};

/** Its foot: the words that came with it, who it's from, save it to the phone, take it out. */
function ShelfBar({ at, who, onRemove }) {
  const { about: pieces, index, slides } = at;
  const piece = pieces[index];
  const words = piece.memory.snapshot.body;
  return (
    <div className="vb vb--shelf">
      <div className="vb__words">
        {words && <p><EmojiText text={words} map={piece.memory.snapshot.emoji} /></p>}
        <span>{who.line(piece.memory)}</span>
      </div>
      <div className="vb__row" key={piece.key}>
        <TakeOut className="vb" onRemove={() => onRemove(piece)} />
        <SaveOne slide={slides[index]} at={atOf(piece.memory)} onTrouble={() => said({ title: "that didn’t save", text: "try it again in a moment", mark: "out" })} />
      </div>
    </div>
  );
}

/** [open(pieces, which, nodeOf), foot]: the viewer over our memories. */
function useShelfViewer(who) {
  const remove = useRemoveMemory();
  const [open, foot] = useViewer((at) => (
    <ShelfBar
      at={at}
      who={who}
      onRemove={(piece) => {
        at.pswp.close();
        remove.mutate({ memory: piece.memory, part: piece.part }, { onSuccess: () => said(keptWords({ keep: false })) });
      }}
    />
  ));
  const show = (pieces, index, nodeOf = () => null, onClose = null) => open(pieces.map((piece) => slideOf(piece, nodeOf(piece))), index, pieces, { height: 118, onClose });
  return [show, foot];
}

/** The pictures of one memory, full screen, over whatever page is open (the road's). `node`: what was tapped. */
export function MemoryPicture({ memory, node = null, onClose }) {
  const who = useWho();
  const [show, foot] = useShelfViewer(who);
  useEffect(() => {
    show(piecesOf([memory]), 0, () => node, onClose);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <OurEmojiProvider>{foot}</OurEmojiProvider>;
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

export default function MemoryGrid(props) {
  return (
    <OurEmojiProvider>
      <Shelves {...props} />
    </OurEmojiProvider>
  );
}

function Shelves({ start = "all" }) {
  const query = useMemories();
  const remove = useRemoveMemory();
  const who = useWho();
  const [tab, setTab] = useState(TABS.some((t) => t.key === start) ? start : "all");
  const [open, setOpen] = useState(null);
  const [bared, setBared] = useState(() => new Set());
  const [showPicture, foot] = useShelfViewer(who);
  const all = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const kinds = useMemo(() => {
    const sorted = [...all].sort((a, b) => String(atOf(b)).localeCompare(String(atOf(a))));
    const pieces = piecesOf(sorted);
    return {
      photo: pieces.filter((piece) => piece.kind === "photo"),
      video: pieces.filter((piece) => piece.kind === "video"),
      voice: sorted.filter((memory) => sortOf(memory) === "voice"),
      words: sorted.filter((memory) => sortOf(memory) === "words"),
    };
  }, [all]);
  const count = Object.values(kinds).reduce((sum, list) => sum + list.length, 0);
  // "Kept in our memories" was tapped (shared/SaidIsland.jsx): that kind, at the top of the shelf.
  useEffect(() => {
    const come = ({ detail }) => {
      setTab(TABS.some((t) => t.key === detail) ? detail : "all");
      requestAnimationFrame(() => root.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
    };
    window.addEventListener("ilov3u:shelf", come);
    return () => window.removeEventListener("ilov3u:shelf", come);
  }, []);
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
  const show = (memory) => {
    haptic("light");
    setOpen({ memory });
  };
  /** A tap on a tile: a blurred one comes clear first; else the viewer, with all of its kind to swipe through. */
  const view = (piece, veil) => {
    haptic("light");
    if (veil) return setBared((was) => new Set(was).add(piece.key));
    // (Those still blurred on the page stay out of the row: nobody swipes into one.)
    const veiled = new Set([...root.current.querySelectorAll("[data-veil]")].map((node) => node.dataset.piece));
    const row = kinds[piece.kind].filter((one) => !veiled.has(one.key));
    const nodes = new Map([...root.current.querySelectorAll("[data-piece]")].map((node) => [node.dataset.piece, node]));
    showPicture(row, row.indexOf(piece), (one) => nodes.get(one.key));
  };
  const close = () => setOpen(null);
  const drop = () => {
    const { memory } = open;
    close();
    remove.mutate({ memory }, { onSuccess: () => said(keptWords({ keep: false })) });
  };

  const draw = {
    photo: (items, preview) => <Photos items={items} who={who} bared={bared} onOpen={view} lead={preview} />,
    video: (items, preview) => <Videos items={items} who={who} bared={bared} onOpen={view} reel={preview} />,
    voice: (items) => <Voices items={items} who={who} onMore={show} />,
    words: (items) => <Papers items={items} who={who} onOpen={show} />,
  };
  const items = tab === "all" ? all : kinds[tab];
  const runs = tab === "all" ? [] : byMonth(items);
  return (
    <section ref={root} className="memos" id="memories" aria-label="our memories">
      <header className="memos__head">
        <h2>our memories</h2>
        {count > 0 && <span>{count} kept</span>}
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
      {foot}
      {open && <Reading memory={open.memory} meta={who.line(open.memory)} onClose={close} onRemove={drop} />}
    </section>
  );
}
