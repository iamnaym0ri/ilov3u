// Our sketchbook, the first thing on the play page (round 3): the open book with what each of them drew last, and the
// partner's phone beside it, with their real wallpaper on it when they gave it (round 4): a drawing leaves the page and
// lands there. Under it, this person's own phone: does the partner's ink land here, or is it still to be set up. Everything opens from its own place: the page and the phone into the
// canvas (Easel.jsx), a drawing into the viewer, "see all" further into the book (Album.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useDoors, useScreens, useTheirDoors } from "../../lib/drawnScreens.js";
import { useResting } from "../../shared/resting.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { landing, openDoors } from "../draw/doors.js";
import { SCREEN_TALL } from "../draw/ink.js";
import { artTitle } from "../play/gallery/kinds.js";
import { LetterIcon } from "../play/gallery/GalleryParts.jsx";
import { BookArt, BookPencil, CornerArt } from "./art.jsx";
import { By, HeartArt, PencilMark } from "./marks.jsx";
import { dayOf, isFromGame, usePieces } from "./pieces.js";
import { halfDrawn, onDraft } from "./draft.js";
import { HELLO } from "./hello.js";
import { sheetWide } from "./rows.js";
import { ontoPhone } from "./strokes.js";
import DraftSheet from "./DraftSheet.jsx";
import InkCanvas from "./InkCanvas.jsx";
import { GO, MOVE, glide, onto, place, spotOf } from "./glide.js";
import Phone, { phoneTall } from "./Phone.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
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
 * `onDraw({ place, on, answer })`: open the canvas on a page or on their phone, or on the answer to a drawing.
 * `onOpen(id, from)`: one drawing, big. `onAll()`: the whole book. `places`: elements the canvas opens out of and goes
 * back into. `away`: "page" or "phone" while that one is in the air. `up`: the drawing that's being
 * looked at. `landed`: what was just sent or kept, said here. `onMine(from)`: this person's own phone, to set up or change.
 */
export default function SketchSection({ onDraw, onOpen, onAll, onMine, away = null, up = null, landed = null, places, inert = false }) {
  const root = useRef(null);
  const { partner, signature } = useNames();
  const name = partner === "your partner" ? "your person" : partner;
  const clock = usePartnerClock();
  const screens = useScreens();
  const doors = useDoors().data;
  const theirDoors = useTheirDoors();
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
                {draft || mine.page ? <DraftSheet draft={draft ?? mine.page} tape={!draft} screen={draft?.place === "phone" ? (screens.data?.theirs[draft.on ?? "lock"] ?? null) : null} tz={clock.tz} /> : <Sheet piece={mine} eager screen={mine.kind === "phone" ? screens.data?.theirs[mine.drawing.on] : null} tz={clock.tz} />}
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
                keep it in our book, or put it on <b>{name}’s phone</b>: {WAY[landing({ on: "lock", doors: theirDoors, name }).door ?? "none"]}
              </p>
            </>
          )}
          <button type="button" className="sketch__draw" onClick={draw}>
            <PencilMark /> {draft ? "keep drawing" : "draw"}
          </button>
        </div>
        <PhoneFilm refTo={places.phone} name={name} strokes={onGlass} which={inked?.id ?? "hello"} off={!inked || inked.id === mine?.id} ready={ready} landed={landed?.kind === "phone" ? landed : null} seen={Boolean(landed)} away={Boolean(away)} tall={tall} screens={screens.data?.theirs} page={places.next} tz={clock.tz} onDraw={() => onDraw({ place: "phone", on: draft?.place === "phone" ? draft.on : "lock" })} />
      </div>

      {doors?.available && <MyPhone doors={doors} screen={screens.data?.mine.lock ?? null} name={name} onOpen={onMine} />}
    </section>
  );
}
const WAY = { wall: "it lands right on the real wallpaper.", lock: "it lands on the lock screen, all by itself.", widget: "it lands in the widget on the home screen.", none: "it comes as a message until that’s set up there." };

/** This person's own phone, small: is it open for the partner's drawings? */
function MyPhone({ doors, screen, name, onOpen }) {
  const phone = useRef(null);
  const open = openDoors(doors);
  const some = Object.keys(open).length > 0;
  return (
    <button type="button" className="sketch__mine" data-open={some ? "" : undefined} onClick={() => onOpen(some || doors.on === false ? null : phone.current)}>
      <span ref={phone} className="sketch__mini" aria-hidden="true">
        <Phone screen={screen} tall={screen?.tall ?? SCREEN_TALL} />
        {some && <HeartArt />}
      </span>
      <span className="sketch__state">
        <b>{some ? `${name} can draw on yours` : doors.on === false ? `${name}’s drawings stay in the chat` : `let ${name} draw on yours`}</b>
        <small>{some ? (open.wall ? "on your wallpaper and your lock screen" : open.lock ? "on your lock screen" : "in your widget") : doors.on === false ? "you switched it off" : "right on your lock screen and wallpaper"}</small>
      </span>
      {some || doors.on === false ? null : <span className="sketch__setup">set it up</span>}
    </button>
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

/**
 * Their phone, and what happens to it, once: the ink comes up off our page (`off`: it's the one that lies there), flies over
 * and lands on their screen, and the phone buzzes. Then it rests, with the drawing on it. A tap draws right on the glass.
 */
function PhoneFilm({ refTo, name, strokes, which, off, ready, landed, seen, away, tall, screens, page, tz, onDraw }) {
  const box = useRef(null);
  const ink = useRef(null);
  const [step, setStep] = useState("rest"); // "still" (only their wallpaper) → "fly" → "land" → "rest"
  const on = landed?.on ?? "lock";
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
    <button ref={box} type="button" className="sketch__phone" data-step={step} data-buzz={landed || step === "land" ? "" : undefined} onClick={onDraw} aria-label={`${name}’s phone, with your drawing on it. draw right on it`}>
      <Phone ref={refTo} which={on} screen={screens?.[on] ?? null} tz={tz} tall={tall}>
        <span className="sketch__on" aria-hidden="true"><PencilMark /> draw on it</span>
      </Phone>
      {/* over the phone, not in it: it comes from outside */}
      <span ref={ink} className="sketch__ink" aria-hidden="true"><InkCanvas strokes={strokes} h={tall} edge /></span>
    </button>
  );
}
