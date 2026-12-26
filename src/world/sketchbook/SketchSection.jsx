// Our sketchbook, the first thing on the play page (round 3): the open book with what each of them drew last, and the
// partner's phone beside it, where a drawing can go too. It replaces the doodle card, the gallery card and the
// lock-screen drawing that nobody found. Everything opens from its own place: the page and the phone into the
// canvas (Easel.jsx), a drawing into the viewer, "see all" further into the book (Album.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useDrawnPrefs, useScreens } from "../../lib/drawnScreens.js";
import { useResting } from "../../shared/resting.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { SCREEN_TALL } from "../draw/ink.js";
import { artTitle } from "../play/gallery/kinds.js";
import { LetterIcon } from "../play/gallery/GalleryParts.jsx";
import { BookArt, CornerArt, PencilArt } from "./art.jsx";
import { By, HeartArt, PencilMark } from "./marks.jsx";
import { dayOf, isFromGame, usePieces } from "./pieces.js";
import { halfDrawn, onDraft } from "./draft.js";
import { HELLO } from "./hello.js";
import { ontoPhone } from "./strokes.js";
import DraftSheet from "./DraftSheet.jsx";
import InkCanvas from "./InkCanvas.jsx";
import Phone, { phoneTall } from "./Phone.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
import "./section.css";

/** The room a drawing has on a page of the open book, in hundredths of the book's width. */
const ROOM = { w: 34.5, h: 40.5 };
export const sheetWide = (ratio) => Math.min(ROOM.w, ROOM.h * ratio);

const shown = new Set(); // the drawings the phone's film has shown since the app was opened: once each, then it rests

/** A drawing just sent or kept, as the piece it will be once it's in the store. */
export function pieceOf(done) {
  if (done.kind === "book") return { id: "landed", kind: "page", mine: true, at: done.at, ratio: 1 / done.page.aspect, page: done.page };
  const phone = done.kind === "phone";
  const h = phone ? done.tall : 1000;
  return { id: "landed", from: "chat", kind: phone ? "phone" : "note", mine: true, at: done.at, ratio: phone ? 1 / phoneTall(h) : 1, drawing: { on: done.on, h, paper: done.paper ?? "cream", strokes: done.strokes, under: done.under ?? [] } };
}

/**
 * `onDraw({ place, on, answer })`: open the canvas on a page or on their phone, or on the answer to a drawing.
 * `onOpen(id, from)`: one drawing, big. `onAll()`: the whole book. `places`: elements the canvas opens out of and goes
 * back into. `away`: "page" or "phone" while that one is in the air. `up`: the drawing that's being
 * looked at. `landed`: what was just sent or kept, said here.
 */
export default function SketchSection({ onDraw, onOpen, onAll, away = null, up = null, landed = null, places, inert = false }) {
  const root = useRef(null);
  const { partner, signature } = useNames();
  const name = partner === "your partner" ? "your person" : partner;
  const clock = usePartnerClock();
  const screens = useScreens();
  const prefs = useDrawnPrefs().data;
  const { ready, pieces, withNews } = usePieces({ first: 6 });
  const [draft, setDraft] = useState(halfDrawn);
  useEffect(() => onDraft(() => setDraft(halfDrawn())), []);
  useResting(root);

  const own = useMemo(() => pieces.filter((piece) => !isFromGame(piece)), [pieces]);
  const theirs = own.find((piece) => !piece.mine) ?? null;
  const newest = own.find((piece) => piece.mine) ?? null;
  // What just landed is shown as it flew, until something newer comes: nothing blinks when the store has it.
  const just = useMemo(() => (landed ? pieceOf(landed) : null), [landed?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = just && (!newest || newest.at < just.at + 90_000) ? just : newest;
  const theirTurn = theirs && (!mine || theirs.at > mine.at); // they drew last: answer in one tap
  const theirLock = screens.data?.theirs.lock ?? null;
  const tall = theirLock?.tall ?? SCREEN_TALL;
  // On the glass: the last one I put there, or anything of mine as it would look there.
  const inked = just?.kind === "phone" ? just : (own.find((piece) => piece.mine && piece.kind === "phone") ?? own.find((piece) => piece.mine && piece.drawing && !(landed && piece.at > landed.at - 60_000)));
  const onGlass = useMemo(() => (inked ? ontoPhone(inked.drawing, tall) : HELLO), [inked?.id, inked?.at, tall]); // eslint-disable-line react-hooks/exhaustive-deps

  const right = draft ? "draft" : mine ? "mine" : "fresh";
  const draw = () => onDraw({ place: draft?.place ?? "page", on: draft?.on });

  return (
    <section ref={root} className="sketch" aria-labelledby="sketch-title" data-away={away ?? undefined} inert={inert}>
      <header className="sketch__head">
        <h2 id="sketch-title">our sketchbook</h2>
        {pieces.length > 0 && (
          <button type="button" className="sketch__all" onClick={onAll}>
            see all
          </button>
        )}
      </header>

      <div ref={places.book} className="book">
        <BookArt />
        <LeftPage piece={theirs} name={name} signature={signature} ready={ready} answer={theirTurn} refTo={places.theirs} up={up} screen={theirs?.kind === "phone" ? screens.data?.mine[theirs.drawing.on] : null} onOpen={onOpen} onDraw={onDraw} />
        <div className="book__page" data-side="right">
          <i ref={places.next} className="book__next" aria-hidden="true" />
          {right === "fresh" ? (
            ready && (
              <button type="button" className="book__first" onClick={draw}>
                <span>your page</span>
                <small>tap, and draw</small>
              </button>
            )
          ) : (
            <>
              <button key={draft ? "draft" : mine.id} type="button" className="book__sheet" data-piece={draft ? undefined : (mine === just ? newest?.id : mine.id)} data-up={up && up === (mine === just ? newest?.id : mine?.id) ? "" : undefined} data-draft={draft ? "" : undefined} data-just={!draft && mine === just ? landed.kind : undefined} style={{ width: `${sheetWide(draft ? (draft.place === "phone" ? 1 / phoneTall(draft.tall) : 1 / (draft.aspect ?? 1.25)) : sheetRatio(mine))}cqw` }} onClick={(event) => (draft ? draw() : onOpen(mine === just ? newest?.id : mine.id, event.currentTarget))} aria-label={draft ? "a drawing you started. go on with it" : `what you drew ${dayOf(mine.at)}. open it`}>
                {draft || mine.page ? <DraftSheet draft={draft ?? mine.page} tape={!draft} picture={theirLock?.url} tz={clock.tz} /> : <Sheet piece={mine} eager screen={mine.kind === "phone" ? screens.data?.theirs[mine.drawing.on] : null} tz={clock.tz} />}
                {!draft && mine.reaction && <span className="book__heart" aria-hidden="true">{mine.reaction === "heart" ? <HeartArt /> : mine.reaction}</span>}
              </button>
              <span className="book__name">{draft ? "not finished yet" : <By who="you" at={mine.at} />}</span>
            </>
          )}
          <button type="button" className="book__corner" onClick={draw} aria-label="a fresh page" tabIndex={-1} aria-hidden="true">
            <CornerArt />
          </button>
        </div>
        <BookPencil />
      </div>

      {withNews.length > 0 && (
        <button type="button" className="sketch__news" onClick={() => onOpen(withNews[0].id, null)}>
          <LetterIcon size={20} />
          <span>{withNews.length === 1 ? `${signature} left you a note on ${withNews[0].prompt ? `“${artTitle(withNews[0])}”` : "your drawing"}` : `${signature} left you notes on ${withNews.length} drawings`}</span>
        </button>
      )}

      <div className="sketch__ways">
        <div className="sketch__words">
          {landed ? (
            <div key={landed.id} className="sketch__landed" role="status">
              <h3>{landed.title}</h3>
              <p>{landed.words}</p>
            </div>
          ) : (
            <>
              <h3>draw something</h3>
              <p>
                keep it in our book, or put it on <b>{name}’s phone</b>, right there on the lock screen.
              </p>
            </>
          )}
          <button type="button" className="sketch__draw" onClick={draw}>
            <PencilMark /> {draft ? "keep drawing" : "draw"}
          </button>
        </div>
        <PhoneFilm refTo={places.phone} name={name} strokes={onGlass} which={inked?.id ?? "hello"} ready={ready} landed={landed?.kind === "phone" ? landed : null} seen={Boolean(landed)} away={Boolean(away)} tall={tall} picture={theirLock?.url} tz={clock.tz} onDraw={() => onDraw({ place: "phone", on: draft?.place === "phone" ? draft.on : "lock" })} />
      </div>

      {prefs?.available && (
        <Link className="sketch__mine" to="/world/play?drawings=1">
          <span>{name}’s drawings on your phone</span>
          <b>{prefs.on ? "on" : prefs.on === false ? "off" : "not asked yet"}</b>
        </Link>
      )}
    </section>
  );
}

/**
 * What they drew last, on the left. `still`: only to look at, inside the big book while a page flies home (Where.jsx).
 */
export function LeftPage({ piece, name, signature, ready = true, answer = false, screen = null, refTo, up = null, still = false, onOpen, onDraw }) {
  const [Page, Pill] = still ? ["span", "span"] : ["button", "button"];
  const press = (fn) => (still ? {} : { type: "button", onClick: fn });
  if (!piece)
    return (
      <span className="book__page" data-side="left">
        {ready && (
          <span className="book__quiet">
            <span>{name}’s page</span>
            <small>nothing on it yet</small>
          </span>
        )}
      </span>
    );
  const drawing = piece.drawing;
  return (
    <span className="book__page" data-side="left">
      <Page key={piece.id} className="book__sheet" data-piece={piece.id} data-up={up === piece.id ? "" : undefined} style={{ width: `${sheetWide(sheetRatio(piece))}cqw` }} {...press((event) => onOpen(piece.id, event.currentTarget))} {...(still ? {} : { "aria-label": `what ${name} drew ${dayOf(piece.at)}. open it` })}>
        <Sheet refTo={refTo} piece={piece} eager screen={screen} />
      </Page>
      {answer ? (
        <Pill className="book__back" {...press(() => onDraw(drawing ? { place: drawing.on ? "phone" : "page", on: drawing.on ?? undefined, answer: { id: piece.id, mine: false, drawing }, from: drawing.on ? null : refTo.current } : { place: "page" }))}>
          <PencilMark /> draw back
        </Pill>
      ) : (
        <span className="book__name"><By who={signature} at={piece.at} /></span>
      )}
    </span>
  );
}
export const BookPencil = () => <span className="book__pencil" aria-hidden="true"><PencilArt /></span>;

/**
 * Their phone, and what happens on it, once: the lock screen, the drawing arriving there, a tap, and it draws itself
 * over everything. That's what their phone really does (world/draw/ScreenArrivals.jsx, the notification's and the lock
 * screen's own); then it rests, with the drawing on it. A tap draws right on the glass.
 */
function PhoneFilm({ refTo, name, strokes, which, ready, landed, seen, away, tall, picture, tz, onDraw }) {
  const box = useRef(null);
  const { myName } = useNames();
  const [step, setStep] = useState("rest"); // "still" (the lock screen) → "card" → "press" → "open" → "rest"
  const on = landed?.on ?? "lock";
  // One that was just sent came flying with its ink on: it's there, and the phone buzzes once.
  const film = landed ? `sent-${landed.id}` : which;
  if (seen) shown.add(film);
  useEffect(() => {
    if (!ready || away || (step === "rest" && seen)) return undefined;
    if (shown.has(film) || prefersLessMotion()) {
      setStep("rest");
      return undefined;
    }
    setStep("still");
    const timers = [];
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const watcher = new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting || timers.length) return;
      shown.add(film);
      watcher.disconnect();
      later(1000, () => setStep("card"));
      later(2800, () => setStep("press"));
      later(3000, () => setStep("open"));
    }, { threshold: 0.7 });
    watcher.observe(box.current);
    return () => {
      watcher.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [film, ready, away]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = step === "open" || step === "rest";
  return (
    <button ref={box} type="button" className="sketch__phone" data-step={step} data-buzz={landed ? "" : undefined} onClick={onDraw} aria-label={`${name}’s phone, with a drawing on it. draw right on it`}>
      <Phone ref={refTo} which={on} picture={on === "lock" ? picture : null} tz={tz} tall={tall}>
        <span className="sketch__card" aria-hidden="true">
          <i><InkCanvas strokes={strokes} h={tall} bold={[6, 3]} /></i>
          <span><b>{myName ?? "you"}</b>drew on your screen ♡</span>
        </span>
        <InkCanvas strokes={strokes} h={tall} play={open ? (step === "open" ? 1 : 0) : -1} most={2400} onPlayed={() => setStep("rest")} />
        <span className="sketch__on" aria-hidden="true"><PencilMark /> draw on it</span>
      </Phone>
    </button>
  );
}
