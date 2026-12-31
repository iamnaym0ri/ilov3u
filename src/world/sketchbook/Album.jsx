// Our sketchbook, further in (round 3; the gallery before): /world/play?gallery=1. Everything the two of them drew, a
// page of the same book for each month (round 11: on the same cloth, sewn in with the same thread, with a small drawing beside
// its name, seasonArt.jsx), big and small like a scrapbook; what games gave lies in a strip at the foot of its month.
// ?doodle=<id> opens one big, out of its place. ?whose=partner (an older link) shows theirs only. "select" (round 7) lets
// several be picked, or all there are, and taken out together (Choosing.jsx).
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { shrinkImage } from "../../lib/uploads.js";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useScreens } from "../../lib/drawnScreens.js";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import ArtThumb from "../play/gallery/ArtThumb.jsx";
import { KindIcon, LetterIcon } from "../play/gallery/GalleryParts.jsx";
import { useArtworks, useKeepDoodle } from "../play/gallery/useArtworks.js";
import { keepOnly } from "../play/gallery/thumbs.js";
import { usePicture } from "../play/games/_solo/paint.jsx";
import { BookArt } from "./art.jsx";
import { By, HeartArt, PencilMark, dayWords } from "./marks.jsx";
import { ChoosingBar, Tick, useChoosing } from "./Choosing.jsx";
import { useNear } from "./near.js";
import { useOutOfTheBook } from "./outOfTheBook.js";
import { isFromGame, usePieces } from "./pieces.js";
import { rowsOf, tiltOf } from "./rows.js";
import { SEASON_BOX, SeasonArt, TONES } from "./seasonArt.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
import { useDesk } from "./useDesk.jsx";
import { wordsOf } from "./Viewer.jsx";
import "./desk.css";
import "./book.css";
import "./album.css";

// The store answers one question after the other, and each answer makes every piece anew, mostly with the same in it.
const same = (a, b) => a === b || (Array.isArray(a) && Array.isArray(b) && !a.length && !b.length);
const samePiece = (a, b) => a === b || (Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((key) => same(a[key], b[key])));
const monthKey = (at) => {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth()}`;
};
const monthOf = (at) => {
  const date = new Date(at);
  return { key: monthKey(at), month: date.getMonth(), label: date.toLocaleDateString("en-GB", { month: "long", ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }).toLowerCase() };
};

export default function Album() {
  const [params, setParams] = useSearchParams();
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const back = useAppBack("/world/play");
  const root = useRef(null);
  const { ready, failed, pieces, whole, more, refresh, retry, withNews } = usePieces({ first: 40 });
  const [show, setShow] = useState(params.get("whose") === "partner" ? "theirs" : "all");
  const [adding, setAdding] = useState(false);
  const games = pieces.some(isFromGame);
  const shown = useMemo(() => pieces.filter((piece) => (show === "theirs" ? !piece.mine : show === "mine" ? piece.mine : show === "games" ? isFromGame(piece) : true)), [pieces, show]);
  const before = useRef([]);
  const months = useMemo(() => {
    const list = [];
    for (const piece of shown) {
      if (list.at(-1)?.key !== monthKey(piece.at)) list.push({ ...monthOf(piece.at), drawn: [], games: [] });
      list.at(-1)[isFromGame(piece) && show !== "games" ? "games" : "drawn"].push(piece);
    }
    // A month with the same drawings in it is the same month: only what changed is laid out again.
    const alike = (a, b) => a.length === b.length && a.every((piece, i) => samePiece(piece, b[i]));
    return (before.current = list.map((month) => before.current.find((old) => old.key === month.key && old.label === month.label && alike(old.drawn, month.drawn) && alike(old.games, month.games)) ?? month));
  }, [shown, show]);
  // In the viewer the order on the page: a month's drawings, then what its games gave.
  const inOrder = useMemo(() => months.flatMap((month) => [...month.drawn, ...month.games]), [months]);
  const wanted = params.get("doodle");
  const desk = useDesk({
    base: { gallery: "1" },
    param: "doodle",
    list: wanted && !inOrder.some((piece) => piece.id === wanted) ? pieces : inOrder,
    ready: ready && whole,
    placeOf: (id) => root.current?.querySelector(`[data-piece="${CSS.escape(id)}"] .piece`) ?? null,
  });
  // What was just sent from here is read as soon as it's in the store.
  useEffect(() => {
    desk.landed?.sent?.then(refresh);
  }, [desk.landed?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // One that's asked for may be further back than what's read so far.
  useEffect(() => {
    if (wanted && ready && !whole && !pieces.some((piece) => piece.id === wanted)) more();
  }, [wanted, ready, whole, pieces, more]);

  // Small copies of pictures that aren't there any more are let go.
  const { query } = useArtworks("me");
  useEffect(() => {
    if (query.isSuccess) keepOnly((query.shrine?.gallery ?? []).map((art) => art.id));
  }, [query.isSuccess, query.dataUpdatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Further back as one nears the end.
  const end = useRef(null);
  useEffect(() => {
    if (whole || !ready) return undefined;
    const watcher = new IntersectionObserver(([seen]) => seen.isIntersecting && more(), { rootMargin: "900px 0px" });
    watcher.observe(end.current);
    return () => watcher.disconnect();
  }, [whole, ready, more, pieces.length]);

  const choosing = useChoosing({ pieces: shown, whole, more });
  const look = useRef(null);
  look.current = desk.look;
  const onLook = useCallback((id, node) => look.current(id, node), []);
  const width = useWidth(root);
  // The whole screen is the cloth the book lies on.
  useLayoutEffect(() => {
    const ground = document.getElementById("root");
    ground?.classList.add("dk", "sb-cloth");
    return () => ground?.classList.remove("dk", "sb-cloth");
  }, []);
  const out = useOutOfTheBook(root, width > 0 && months.length > 0);
  const [come, setCome] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setCome(true), 700);
    return () => clearTimeout(timer);
  }, []);
  const choose = (key) => {
    setShow(key);
    if (params.has("whose")) setParams((next) => (next.delete("whose"), next), { replace: true });
  };
  return (
    <div className="app-screen scrapbook dk" data-in={come ? "" : undefined} data-out={out} data-choosing={choosing.on ? "" : undefined}>
      <header className="app-section__head" inert={desk.busy}>
        <button type="button" className="app-screen__back" onClick={back}>
          play
        </button>
        <h1 className="app-section__title">our sketchbook</h1>
        <div className="app-section__actions">
          <button type="button" className="app-action" aria-label="add a picture of something you made" onClick={() => setAdding(true)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
          <button type="button" className="app-action scrapbook__draw" aria-label="draw" onClick={() => desk.draw({ place: "page" })}>
            <PencilMark />
          </button>
        </div>
      </header>
      <div className="app-section__body" ref={root} inert={desk.busy}>
        {pieces.length > 0 && (
          <div className="scrapbook__sort">
            <div className="scrapbook__whose" role="radiogroup" aria-label="which">
              {[["all", "all"], ["theirs", `${name}’s`], ["mine", "mine"], games && ["games", "games"]].filter(Boolean).map(([key, label]) => (
                <button key={key} type="button" role="radio" aria-checked={show === key} onClick={() => choose(key)}><span>{label}</span></button>
              ))}
            </div>
            {shown.length > 0 && !failed && (
              <button type="button" className="scrapbook__select" aria-pressed={choosing.on} onClick={choosing.turn}>{choosing.on ? "done" : "select"}</button>
            )}
          </div>
        )}
        {desk.landed && (
          <p key={desk.landed.id} className="scrapbook__landed" role="status"><b>{desk.landed.title}</b> {desk.landed.words}</p>
        )}
        {choosing.said && <p className="scrapbook__landed" role="status">{choosing.said}</p>}
        {withNews.length > 0 && show !== "theirs" && !choosing.on && (
          <button type="button" className="sb-slip" onClick={() => desk.look(withNews[0].id)}>
            <LetterIcon size={20} />
            <span>{withNews.length === 1 ? `${names.signature} left you a note` : `${names.signature} left you notes on ${withNews.length} drawings`}</span>
          </button>
        )}
        {failed ? (
          <section className="scrapbook__empty">
            <strong>the book didn’t open</strong>
            <button type="button" onClick={retry}>try again</button>
          </section>
        ) : ready && !shown.length ? (
          <Empty words={show === "theirs" ? [`nothing from ${name} yet`, "draw them something. it’s hard not to answer."] : ["the first page is still white", "what you two draw gathers here, month by month."]} onDraw={() => desk.draw({ place: "page" })} />
        ) : (
          width > 0 && months.map((month) => <Month key={month.key} month={month} width={width} name={name} up={holds(month, desk.up) ? desk.up : null} choosing={choosing.on ? choosing : RESTING} onLook={onLook} />)
        )}
        <span ref={end} className="scrapbook__end" aria-hidden="true" />
      </div>
      <ChoosingBar choosing={choosing} name={name} />
      {desk.inFront}
      <AddSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setWidth(ref.current?.clientWidth ?? 0);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [ref]);
  return width;
}

const holds = (month, id) => Boolean(id) && [...month.drawn, ...month.games].some((piece) => piece.id === id);
// Nobody picks anything: always the same, so a month has nothing new to hear.
const RESTING = { on: false, has: () => false, touch: (piece, onLook) => ({ onClick: (event) => onLook(piece.id, event.currentTarget) }) };
const ROOM = 8 + 27 + 15; // the boards beside a page, its margin at the thread and at the edge
const Month = memo(function Month({ month, width, name, up, choosing, onLook }) {
  const screens = useScreens().data;
  const clock = usePartnerClock();
  const inner = width - ROOM;
  const rows = useMemo(() => rowsOf(month.drawn.map(sheetRatio), { width: inner, tall: Math.min(250, inner * 0.64) }), [month.drawn, inner]);
  return (
    <section className="scrapbook__month" aria-labelledby={`scrapbook-${month.key}`}>
      <div className="scrapbook__page">
        <header className="sb-when">
          <h2 id={`scrapbook-${month.key}`}>
            {month.label}
            <svg viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 4.700C22 1.800 41 2.200 60 3.900S99 5.800 118 3" fill="none" stroke={TONES[month.month]} strokeWidth="2.600" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
          </h2>
          <Season month={month.month} />
        </header>
        {rows.map((row) => (
          <div key={month.drawn[row.items[0]].id} className="scrapbook__row" data-loose={row.loose ? "" : undefined}>
            {row.items.map((i) => {
              const piece = month.drawn[i];
              return (
                <button key={piece.id} type="button" className="scrapbook__piece" data-piece={piece.id} data-up={up === piece.id ? "" : undefined} style={{ width: row.high * sheetRatio(piece), "--tilt": `${tiltOf(piece.id)}deg` }} {...choosing.touch(piece, onLook)} aria-label={`${wordsOf(piece, name)}, ${dayWords(piece.at)}${piece.reaction ? `, ${piece.mine ? `${name} loves it` : "you love it"}` : ""}${choosing.on ? "" : ". open it"}`}>
                  <Near ratio={sheetRatio(piece)}>
                    <Sheet piece={piece} screen={piece.kind === "phone" ? screens?.[piece.mine ? "theirs" : "mine"][piece.drawing.on] : null} tz={piece.mine ? clock.tz : undefined} />
                  </Near>
                  <Tick choosing={choosing} piece={piece} />
                  {piece.reaction && <i className="scrapbook__heart" aria-hidden="true">{piece.reaction === "heart" ? <HeartArt /> : piece.reaction}</i>}
                  {piece.mine && piece.notes.length > 0 && <i className="scrapbook__note" data-new={piece.notes.some((note) => !note.seenAt) ? "" : undefined} aria-hidden="true"><LetterIcon size={17} /></i>}
                  <span className="scrapbook__by" aria-hidden="true"><By who={piece.mine ? "you" : name} at={piece.at} /></span>
                </button>
              );
            })}
          </div>
        ))}
        {month.games.length > 0 && (
          <div className="scrapbook__games">
            <span>from games</span>
            <ul>
              {month.games.map((piece) => (
                <li key={piece.id}>
                  <button type="button" data-piece={piece.id} data-up={up === piece.id ? "" : undefined} {...choosing.touch(piece, onLook)} aria-label={`${wordsOf(piece, name)}${choosing.on ? "" : ". open it"}`}>
                    <Tick choosing={choosing} piece={piece} />
                    <span className="piece"><ArtThumb art={piece.art} /></span>
                    <KindIcon kind={piece.kind} size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
});

/** The month's own small drawing. */
function Season({ month }) {
  const url = usePicture(`sb-season:${month}`, <SeasonArt month={month} />, SEASON_BOX, 80);
  return <span className="sb-season" aria-hidden="true">{url && <img src={url} alt="" draggable="false" />}</span>;
}

/** Drawn only within a couple of screens of where one is: a long book stays light. */
function Near({ ratio, children }) {
  const [box, near] = useNear();
  return <span ref={box} className="scrapbook__near" style={{ aspectRatio: ratio }}>{near && children}</span>;
}

function Empty({ words: [title, text], onDraw }) {
  return (
    <section className="scrapbook__empty">
      <span className="book" aria-hidden="true">
        <BookArt />
        <i className="sb-wait" /><i className="sb-wait" />
      </span>
      <strong>{title}</strong>
      <p>{text}</p>
      <button type="button" onClick={onDraw}><PencilMark /> draw</button>
    </section>
  );
}

/** A picture of something made on real paper, into the book. */
function AddSheet({ open, onClose }) {
  const keep = useKeepDoodle();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState(null);
  const input = useRef(null);
  const pick = useRef(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (open) return;
    setFile(null);
    setTitle("");
  }, [open]);
  const add = useMutation({
    mutationFn: async () => {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file?.type)) throw new Error("a PNG, JPG or WebP picture, please ♡");
      const picture = await shrinkImage(file);
      const bitmap = await createImageBitmap(picture);
      const { width, height } = bitmap;
      bitmap.close();
      return keep({ file: picture, width, height, prompt: title.trim() || null });
    },
  });
  return (
    <EditSheet open={open} onClose={onClose} title="from real paper" subtitle="a photo of something you drew or made" saveLabel="Keep it" needs={[!file && { at: () => pick.current, say: "a picture" }]} so="it’s in the book" dirty={Boolean(file)} onSave={() => add.mutateAsync()}>
      <div className="scrap-add">
        <button ref={pick} type="button" className="scrap-add__pick" onClick={() => input.current?.click()}>
          {preview ? <img src={preview} alt="the picture you chose" /> : <span>choose a picture</span>}
        </button>
        <input ref={input} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <EditField label="a name, if you like">
          <input value={title} maxLength={300} onChange={(event) => setTitle(event.target.value)} placeholder="my little masterpiece" />
        </EditField>
      </div>
    </EditSheet>
  );
}
