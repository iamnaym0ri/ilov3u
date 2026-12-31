// Our sketchbook, the first thing on the play page (round 3; in this order of weight since round 11): the open book on its
// cloth, to be leafed through (Book.jsx); then, quieter, the card for the partner's lock screen, with their phone and their real
// wallpaper on it when they gave it (round 4); quietest, this person's own phone: does the partner's ink land here. Everything
// opens from its own place: the page and the phone into the canvas (Easel.jsx: the sketchbook, and the card), a drawing into the
// viewer, "see all" further into the book (Album.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useDoors, useScreens, useTheirDoors, useWished } from "../../lib/drawnScreens.js";
import { useResting } from "../../shared/resting.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { landing, mineSays } from "../draw/doors.js";
import { SCREEN_TALL } from "../draw/ink.js";
import { artTitle } from "../play/gallery/kinds.js";
import { LetterIcon } from "../play/gallery/GalleryParts.jsx";
import Book, { initialOf } from "./Book.jsx";
import { By, HeartArt, PencilMark } from "./marks.jsx";
import { dayOf, isFromGame, usePieces } from "./pieces.js";
import { halfDrawn, onDraft } from "./draft.js";
import { HELLO } from "./hello.js";
import { sheetWide, tiltOf } from "./rows.js";
import { leaveTheBook } from "./outOfTheBook.js";
import DraftSheet from "./DraftSheet.jsx";
import { GO, MOVE, glide, onto, place, spotOf } from "./glide.js";
import LockPeek, { CardInk, cardInk } from "./LockPeek.jsx";
import { phoneTall } from "./Phone.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
import "./desk.css";
import "./section.css";

const shown = new Set(); // the drawings the phone's film has shown since the app was opened: once each, then it rests

/** A drawing just sent or kept, as the piece it will be once it's in the store. */
export function pieceOf(done) {
  if (done.kind === "book") return { id: "landed", kind: "page", mine: true, at: done.at, ratio: 1 / done.page.aspect, page: done.page };
  const phone = done.kind === "phone";
  const h = phone ? done.tall : 1000;
  return { id: "landed", from: "chat", kind: phone ? "phone" : "note", mine: true, at: done.at, ratio: phone ? 1 / phoneTall(h) : 1, drawing: { on: done.on, h, paper: done.paper ?? "cream", strokes: done.strokes, under: done.under ?? [] } };
}

/**
 * `onDraw({ place, answer })`: open the canvas on the sketchbook ("page") or the card ("phone"), or on the answer to a drawing.
 * `onOpen(id, from)`: one drawing, big. `onAll()`: the whole book. `places`: elements the canvas opens out of and goes
 * back into. `away`: "page" or "phone" while that one is in the air; `took`: it comes back with something sent or kept. `up`: the drawing that's being
 * looked at. `landed`: what was just sent or kept, said here. `onMine()`: this person's own phone, its settings.
 */
export default function SketchSection({ onDraw, onOpen, onAll, onMine, away = null, took = false, up = null, landed = null, places, inert = false }) {
  const root = useRef(null);
  const { partner, signature, myName } = useNames();
  const name = partner === "your partner" ? "your person" : partner;
  const clock = usePartnerClock();
  const screens = useScreens();
  const doors = useDoors().data;
  const theirDoors = useTheirDoors();
  const { ready, pieces: stored, withNews } = usePieces({ first: 6 });
  // While something is on its way here the book shows what it showed: the new one comes with it, not before.
  const shownPieces = useRef(stored);
  if (!(away && took)) shownPieces.current = stored;
  const pieces = shownPieces.current;
  const [draft, setDraft] = useState(halfDrawn);
  useEffect(() => onDraft(() => setDraft(halfDrawn())), []);
  useResting(root);

  const own = useMemo(() => pieces.filter((piece) => !isFromGame(piece)), [pieces]);
  const [allTheirs, allMine] = useMemo(() => [own.filter((piece) => !piece.mine), own.filter((piece) => piece.mine)], [own]);
  const theirs = allTheirs[0] ?? null;
  const newest = allMine[0] ?? null;
  // What just landed is shown as it flew, until something newer comes: nothing blinks when the store has it.
  const just = useMemo(() => (landed ? pieceOf(landed) : null), [landed?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = just && (!newest || newest.at < just.at + 90_000) ? just : newest;
  const theirTurn = theirs && (!mine || theirs.at > mine.at); // they drew last: answer in one tap
  const theirLock = screens.data?.theirs.lock ?? null;
  const tall = theirLock?.tall ?? SCREEN_TALL;
  // On the card: the last one I put there, or anything of mine as it would look there.
  const inked = just?.kind === "phone" ? just : (own.find((piece) => piece.mine && piece.kind === "phone") ?? own.find((piece) => piece.mine && piece.drawing && !(landed && piece.at > landed.at - 60_000)));
  const onCard = useMemo(() => cardInk(inked?.drawing ?? { strokes: HELLO, h: SCREEN_TALL }, tall), [inked?.id, inked?.at, tall]); // eslint-disable-line react-hooks/exhaustive-deps

  const right = draft ? "draft" : mine ? "mine" : "fresh";
  const draw = () => onDraw({ place: draft?.place ?? "page" });
  const card = () => onDraw({ place: "phone" });

  // ---------- the older pages behind these two ----------
  const before = useMemo(() => {
    const rest = draft ? allMine : mine === just && just && newest && newest.at < just.at - 60_000 ? allMine : allMine.slice(1);
    return { left: [theirs, ...allTheirs.slice(1)], right: [mine, ...rest] };
  }, [allTheirs, allMine, draft, mine, just, newest, theirs]);
  const spreads = Math.max(1, Math.min(LEAVES, Math.max(before.left.length, before.right.length)));
  const [open, setOpen] = useState(0);
  const at = Math.min(open, spreads - 1);
  // The canvas opens out of the newest page and goes back into it; a drawing looked at goes back to where it lies.
  useEffect(() => {
    if (away || landed) setOpen(0);
  }, [away, landed?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!up) return;
    const there = [before.left, before.right].map((side) => side.findIndex((piece) => piece?.id === up)).find((i) => i >= 0);
    if (there !== undefined && there < spreads) setOpen(there);
  }, [up]); // eslint-disable-line react-hooks/exhaustive-deps

  const page = (side, i) => {
    if (i > 0) {
      const piece = before[side][i];
      return piece && <Laid key={piece.id} piece={piece} who={piece.mine ? "you" : signature} name={name} up={up} screen={piece.kind === "phone" ? screens.data?.[piece.mine ? "theirs" : "mine"][piece.drawing.on] : null} tz={piece.mine ? clock.tz : undefined} onOpen={onOpen} />;
    }
    if (side === "left") return <LeftPage piece={theirs} name={name} signature={signature} ready={ready} answer={theirTurn} refTo={places.theirs} up={up} screen={theirs?.kind === "phone" ? screens.data?.mine[theirs.drawing.on] : null} onOpen={onOpen} onDraw={onDraw} />;
    if (right === "fresh")
      return ready && (
        <button type="button" className="sb-first" onClick={draw}>
          <Waiting />
          <span>your page</span>
          <small>tap, and draw</small>
        </button>
      );
    return (
      <>
        <button key={draft ? "draft" : mine.id} type="button" className="book__sheet" data-side="right" data-piece={draft ? undefined : (mine === just ? newest?.id : mine.id)} data-up={up && up === (mine === just ? newest?.id : mine?.id) ? "" : undefined} data-draft={draft ? "" : undefined} data-just={!draft && mine === just ? landed.kind : undefined} style={{ width: `${sheetWide(draft ? (draft.place === "phone" ? 1 / phoneTall(draft.tall) : 1 / (draft.aspect ?? 1.25)) : sheetRatio(mine))}cqw` }} onClick={(event) => (draft ? draw() : onOpen(mine === just ? newest?.id : mine.id, event.currentTarget))} aria-label={draft ? "a drawing you started. go on with it" : `what you drew ${dayOf(mine.at)}. open it`}>
          {draft || mine.page ? <DraftSheet draft={draft ?? mine.page} tape={!draft} screen={draft?.place === "phone" ? (screens.data?.theirs[draft.on ?? "lock"] ?? null) : null} tz={clock.tz} /> : <Sheet piece={mine} eager screen={mine.kind === "phone" ? screens.data?.theirs[mine.drawing.on] : null} tz={clock.tz} />}
          {!draft && mine.reaction && <Hearted reaction={mine.reaction} />}
        </button>
        {draft ? (
          <button type="button" className="book__back" onClick={draw}><PencilMark /> go on</button>
        ) : (
          <span className="book__name"><By who="you" at={mine.at} /></span>
        )}
      </>
    );
  };

  const inBook = landed && landed.kind === "book" ? landed : null;
  return (
    <section ref={root} className="sketch dk" aria-labelledby="sketch-title" data-away={away ?? undefined} inert={inert}>
      <div className="sketch__desk dk-cloth">
        <header className="sketch__head">
          <h2 id="sketch-title" hidden={Boolean(inBook)}>our sketchbook</h2>
          {/* (said in the title's place: nothing below it moves) */}
          {inBook && <p key={inBook.id} className="sketch__kept" role="status">{inBook.title}<span className="sr-only"> {inBook.words}</span></p>}
          {pieces.length > 0 && (
            <button type="button" className="sketch__all" onPointerDown={() => void import("./Album.jsx").catch(() => {})} onClick={() => (leaveTheBook(root.current?.querySelector('.sb-face[data-side="right"][data-on]')), onAll())}>
              see all
            </button>
          )}
        </header>
        <Book spreads={spreads} at={at} onAt={setOpen} page={page} covered={Boolean(away)} used={Boolean(draft) || took} initials={[initialOf(myName), initialOf(partner === "your partner" ? "" : partner)]} onFresh={right === "mine" ? () => onDraw({ place: "page" }) : null}>
          <i ref={places.next} className="book__next" aria-hidden="true" />
        </Book>
        {withNews.length > 0 && (
          <button type="button" className="sb-slip" onClick={() => onOpen(withNews[0].id, null)}>
            <LetterIcon size={20} />
            <span>{withNews.length === 1 ? `${signature} left a note on ${withNews[0].prompt ? `“${artTitle(withNews[0])}”` : "your drawing"}` : `${signature} left you notes on ${withNews.length} drawings`}</span>
          </button>
        )}
      </div>

      <div className="sketch__lock">
        <div className="sketch__card">
          <div className="sketch__words">
            {landed && !inBook ? (
              <div key={landed.id} className="sketch__landed" role="status">
                <h3>{landed.title}</h3>
                <p>{landed.words}</p>
              </div>
            ) : (
              <>
                <h3>draw {name} a card</h3>
                <p>{landing({ doors: theirDoors, name }).door ? "it lands on their lock screen, all by itself." : "it comes to them as a notification, with the drawing on it."}</p>
              </>
            )}
          </div>
          <button type="button" className="sketch__draw" onClick={card}>
            <PencilMark /> {draft?.place === "phone" ? "go on" : "draw"}
          </button>
          <PhoneFilm refTo={places.phone} name={name} strokes={onCard} which={inked?.id ?? "hello"} off={!inked || inked.id === mine?.id} ready={ready} landed={landed?.kind === "phone" ? landed : null} seen={Boolean(landed)} away={Boolean(away)} tall={tall} screens={screens.data?.theirs} page={places.next} tz={clock.tz} onDraw={() => onDraw({ place: "phone" })} />
        </div>
        {doors?.available && <MyPhone doors={doors} screen={screens.data?.mine.lock ?? null} name={name} onOpen={onMine} />}
      </div>
    </section>
  );
}

const LEAVES = 6; // so many spreads can be leafed back; the rest is in "see all"

const Hearted = ({ reaction }) => <span className="book__heart" aria-hidden="true">{reaction === "heart" ? <HeartArt /> : reaction}</span>;
/** Where a drawing will lie: four corners stuck on already. */
const Waiting = () => <i className="sb-wait" aria-hidden="true" />;

/** An older page: what one of them drew then. */
function Laid({ piece, who, name, up, screen, tz, onOpen }) {
  return (
    <>
      <button type="button" className="book__sheet" data-side={piece.mine ? "right" : "left"} data-piece={piece.id} data-up={up === piece.id ? "" : undefined} style={{ width: `${sheetWide(sheetRatio(piece))}cqw`, "--tilt": `${tiltOf(piece.id)}deg` }} onClick={(event) => onOpen(piece.id, event.currentTarget)} aria-label={`what ${piece.mine ? "you" : name} drew ${dayOf(piece.at)}. open it`}>
        <Sheet piece={piece} eager screen={screen} tz={tz} />
        {piece.reaction && <Hearted reaction={piece.reaction} />}
      </button>
      <span className="book__name"><By who={who} at={piece.at} /></span>
    </>
  );
}

/** This person's own phone, small: where the partner's drawings land on it. */
function MyPhone({ doors, screen, name, onOpen }) {
  const { open, title, words } = mineSays(doors, name);
  const wish = useWished();
  return (
    <button type="button" className="sketch__mine" data-open={open ? "" : undefined} onClick={onOpen}>
      <span className="sketch__mini" aria-hidden="true">
        {screen?.url && <img src={screen.url} alt="" draggable="false" />}
        <i>{open && <HeartArt />}</i>
      </span>
      <span className="sketch__state">
        <b>{title}</b>
        <span>{wish && open ? `${name} would love your wallpaper ♡` : words}</span>
      </span>
    </button>
  );
}

/** What they drew last, on the left. */
function LeftPage({ piece, name, signature, ready = true, answer = false, screen = null, refTo, up = null, onOpen, onDraw }) {
  if (!piece)
    return ready && (
      <span className="sb-first" data-quiet="">
        <Waiting />
        <span>{name}’s page</span>
        <small>nothing on it yet</small>
      </span>
    );
  const drawing = piece.drawing;
  return (
    <>
      <button key={piece.id} type="button" className="book__sheet" data-side="left" data-piece={piece.id} data-up={up === piece.id ? "" : undefined} style={{ width: `${sheetWide(sheetRatio(piece))}cqw` }} onClick={(event) => onOpen(piece.id, event.currentTarget)} aria-label={`what ${name} drew ${dayOf(piece.at)}. open it`}>
        <Sheet refTo={refTo} piece={piece} eager screen={screen} />
        {piece.reaction && <Hearted reaction={piece.reaction} />}
      </button>
      {answer ? (
        <button type="button" className="book__back" onClick={() => onDraw(drawing ? { place: drawing.on ? "phone" : "page", answer: { id: piece.id, mine: false, drawing }, from: drawing.on ? null : refTo.current } : { place: "page" })}>
          <PencilMark /> draw back
        </button>
      ) : (
        <span className="book__name"><By who={signature} at={piece.at} /></span>
      )}
    </>
  );
}

/**
 * Their lock screen, and what happens on it, once: the ink comes up off our page (`off`: it's the one that lies there), flies
 * over and lands on the card, and the phone buzzes. Then it rests, with the drawing on it. A tap draws right on the card.
 */
function PhoneFilm({ refTo, name, strokes, which, off, ready, landed, seen, away, tall, screens, page, tz, onDraw }) {
  const box = useRef(null);
  const ink = useRef(null);
  const [step, setStep] = useState("rest"); // "still" (only their wallpaper) → "fly" → "land" → "rest"
  useEffect(() => {
    box.current.closest(".sketch")?.toggleAttribute("data-flying", step === "fly");
  }, [step]);
  // One that was just sent came flying with its ink on: it's there, and the phone buzzes once.
  const film = landed ? `sent-${landed.id}` : which;
  if (seen) shown.add(film);
  useEffect(() => {
    if (!ready || away || (step === "rest" && seen)) return undefined;
    const node = ink.current;
    if (shown.has(film) || prefersLessMotion()) {
      place(node, {});
      setStep("rest");
      return undefined;
    }
    setStep("still");
    place(node, { opacity: "0" });
    let live = true;
    let timer = 0;
    const fly = async () => {
      const from = spotOf(page.current);
      const rest = (place(node, { opacity: "0" }), spotOf(node));
      if (!live || !from || !rest) return setStep("rest"), place(node, {});
      setStep("fly");
      if (off) {
        const lifted = { ...from, w: from.w * 0.94, y: from.y - 4, turn: 0 };
        place(node, { transform: onto(from, rest), opacity: "0" });
        await glide(node, { transform: onto(lifted, rest), opacity: "1" }, { ms: 420, ease: GO });
      } else place(node, { transform: "translate(-46%, -34%) rotate(-9deg) scale(1.2)", opacity: "0" });
      if (!(await glide(node, {}, { ms: 820, ease: MOVE, fade: [240, 0] })) || !live) return undefined;
      setStep("land");
      timer = setTimeout(() => setStep("rest"), 760);
      return undefined;
    };
    const watcher = new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting || timer) return;
      shown.add(film);
      watcher.disconnect();
      timer = setTimeout(fly, 900);
    }, { threshold: 0.7 });
    watcher.observe(box.current);
    return () => {
      live = false;
      watcher.disconnect();
      clearTimeout(timer);
    };
  }, [film, ready, away]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button ref={box} type="button" className="sketch__phone" data-step={step} data-buzz={landed || step === "land" ? "" : undefined} onClick={onDraw} aria-label={`${name}’s lock screen, with your drawing on its card. draw on it`}>
      <LockPeek refTo={refTo} screen={screens?.lock ?? null} tz={tz} tall={tall} />
      {/* over the phone, not in it: it comes from outside */}
      <span ref={ink} className="sketch__ink" aria-hidden="true"><CardInk strokes={strokes} /></span>
    </button>
  );
}
