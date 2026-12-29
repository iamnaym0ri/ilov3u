import { useEffect, useMemo, useState } from "react";
import { SIZES, canSlide, isSolved, slide, solved as wholeTiles } from "../../../../../../shared/games/slidePuzzle.js";
import { mediaRefOf, mediaUrl } from "../../../../../lib/media.js";
import { shrinkImage, uploadFile } from "../../../../../lib/uploads.js";
import { haptic } from "../../../../../lib/native.js";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import { PeekButton, PieceBoard } from "../../../games/pastime/slide-us/Pieces.jsx";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { useDraft } from "../_made/draft.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import PiecesGift from "../_made/PiecesGift.jsx";
import { sealMade } from "../_made/send.js";
import "./pieces.css";

// Us, in pieces (phase 7b): a photo sent as a slide puzzle. The photo is sealed media and its caption
// rides in the same sealed `play` item (part "photo": { media, text, n }); the server never sees
// either. It deals only the tiles' order, and replays the slides that put them back.

const CAPTION_MAX = 120;
const TAG = [30, 45];
const OPEN_MS = 1150;
const HOW = { 3: "easy", 4: "medium", 5: "tricky" };

/** The photo in its white paper frame: the picture above, the strip to write on under it. */
function Print({ children, strip, done }) {
  return (
    <div className="uip-room">
      <div className="uip-print" data-done={done || undefined}>
        <div className="uip-print__picture">{children}</div>
        <div className="uip-print__strip">{strip}</div>
      </div>
    </div>
  );
}

function Maker({ duo }) {
  const [draft, setDraft, clearDraft] = useDraft("us-in-pieces", { file: null, caption: "" });
  const [n, setN] = useKept("us-in-pieces", "maker", "n", 3, (kept) => SIZES.includes(kept));
  const { file, caption } = draft;
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const them = duo.names?.[duo.them] ?? "them";
  return (
    <Making
      duo={duo}
      title={file ? "how small shall we cut it?" : `a photo for ${them} to put together`}
      canSend={Boolean(file)}
      why="only the two of you will ever see it"
      sendLabel={`box it up for ${them} ♡`}
      onSend={async () => {
        const small = await shrinkImage(file, 1200);
        const { url } = await uploadFile(small, { folder: "photos" });
        const item = await sealMade("us-in-pieces", "photo", { media: mediaRefOf(url), text: caption.replace(/\s+/g, " ").trim().slice(0, CAPTION_MAX), n });
        const match = await duo.start({ item, n });
        if (match) clearDraft();
        return match;
      }}
    >
      <Print strip={<input className="uip-caption" value={caption} maxLength={CAPTION_MAX} placeholder="write under it" aria-label="a caption" enterKeyHint="done" onChange={(event) => setDraft((old) => ({ ...old, caption: event.target.value }))} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />}>
        <label className="uip-pick" data-empty={!preview || undefined}>
          {preview ? (
            <>
              <img src={preview} alt="your photo" />
              <Cuts n={n} />
              <span className="uip-pick__change">another photo</span>
            </>
          ) : (
            <span className="uip-pick__ask">
              <PhotoDrawing />
              pick a photo
            </span>
          )}
          <input
            type="file"
            accept="image/*"
            aria-label="pick a photo"
            onChange={(event) => {
              const picked = event.target.files?.[0];
              if (!picked) return;
              haptic("light");
              setDraft((old) => ({ ...old, file: picked }));
            }}
          />
        </label>
      </Print>
      <div className="uip-sizes" role="radiogroup" aria-label="how many pieces">
        {SIZES.map((size) => (
          <button key={size} type="button" role="radio" aria-checked={size === n} onClick={() => (setN(size), haptic("light"))}>
            <b>
              {size}×{size}
            </b>
            {HOW[size]}
          </button>
        ))}
      </div>
    </Making>
  );
}

function Cuts({ n }) {
  const lines = Array.from({ length: n - 1 }, (_, i) => ((i + 1) * 100) / n);
  return (
    <svg className="uip-cuts" key={n} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {lines.map((at) => (
        <path key={at} d={`M${at} 0V100M0 ${at}H100`} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

function PhotoDrawing() {
  return (
    <svg viewBox="0 0 120 92" aria-hidden="true">
      <rect x="4" y="4" width="112" height="84" rx="12" fill="#dfe9f3" stroke="#5b4569" strokeWidth="2.6" />
      <path d="M5.5 66C24 50 36 50 52 62S86 74 114.5 54V76a10.5 10.5 0 0 1-10.5 10.5H16A10.5 10.5 0 0 1 5.5 76Z" fill="#9dbb9a" stroke="#5b4569" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx="94" cy="26" r="9" fill="#f3cd7f" stroke="#5b4569" strokeWidth="2.2" />
      <path d="M50 58C38 50 33 44 33 37C33 31 37 27 42 27C46 27 49 29 50.5 32C52 29 55 27 59 27C64 27 68 31 68 37C68 44 62 50 50 58Z" fill="#e0465f" stroke="#5b4569" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

/** Putting it back, and the whole photo once it is: the same print the whole time. */
function Table({ duo, src, caption }) {
  const { view, done } = duo;
  const start = useMemo(() => ({ n: view.n, tiles: [...view.tiles], moves: 0 }), [view.n, view.tiles]);
  const whole = useMemo(() => ({ n: view.n, tiles: wholeTiles(view.n), moves: 0 }), [view.n]);
  // Every slide so far is kept on this phone: the puzzle comes back as it was left.
  const [slides, setSlides] = useKept("us-in-pieces", duo.match.id, "slides", [], Array.isArray);
  const [puzzle, setPuzzle] = useState(() => slides.reduce((now, at) => (canSlide(now, at) ? slide(now, at) : now), start));
  const [peek, setPeek] = useState(false);
  const finished = done || isSolved(puzzle);
  const them = duo.names?.[duo.them] ?? "them";
  useSays(duo, done ? null : finished ? "all in one piece ♡" : "put us back together ♡");
  // The last piece settles before the words and the hearts.
  useEffect(() => {
    if (!done || duo.revealed) return undefined;
    const timer = setTimeout(() => duo.reveal?.(), prefersLessMotion() ? 0 : 800);
    return () => clearTimeout(timer);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  // Solved, but the answer never got through (no connection): it goes again when it's opened.
  useEffect(() => {
    if (!done && slides.length && isSolved(puzzle)) duo.move({ type: "solve", slides });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function go(at) {
    if (finished || !canSlide(puzzle, at)) return;
    const next = slide(puzzle, at);
    const list = [...slides, at];
    const last = isSolved(next);
    haptic(last ? "success" : "light");
    setPuzzle(next);
    setSlides(list);
    if (last) duo.move({ type: "solve", slides: list });
  }
  const moves = done ? view.slides : puzzle.moves;
  const count = `${moves} ${moves === 1 ? "move" : "moves"}`;
  return (
    <div className="gift gift--make" data-open>
      <div className="gift__table">
        <Print done={finished} strip={finished ? <p className="uip-words">{caption || (view.making ? `for ${them}` : `from ${them}`)}</p> : <p className="uip-count">{puzzle.moves ? count : "slide the pieces home"}</p>}>
          <PieceBoard src={src} puzzle={done ? whole : puzzle} solved={finished} onSlide={finished ? undefined : go} peek={peek} label={`the photo in ${view.n} by ${view.n} pieces`} />
        </Print>
      </div>
      <div className="gift__foot">
        {finished ? (
          !view.making && done && <Loved id={duo.match?.id} words="i love this one of us ♡" />
        ) : (
          <>
            <PeekButton src={src} onPeek={setPeek} />
            <button
              type="button"
              className="gift__keep"
              disabled={!slides.length}
              onClick={() => {
                setPuzzle(start);
                setSlides([]);
                haptic("light");
              }}
            >
              start again
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const photo = view?.item ? body(view.item) : null;
  const src = photo?.media ? mediaUrl(photo.media) : null;
  const [opened, setOpened] = useKept("us-in-pieces", duo.match?.id ?? "first", "opened", false);
  if (duo.making) return <Maker duo={duo} />;
  if (!view) return null;
  if (view.making && !done) return <OnItsWay duo={duo} what="the photo" draw={(open) => <PiecesGift src={src} n={view.n} tiles={wholeTiles(view.n)} whole open={open} />} tag={TAG} openMs={OPEN_MS} />;
  if (!opened && !done)
    return <Unwrap duo={duo} what="a photo in pieces" label="lift the lid ♡" ready={Boolean(src)} draw={(open) => <PiecesGift src={src} n={view.n} tiles={view.tiles} open={open} />} tag={TAG} openMs={OPEN_MS} onOpened={() => setTimeout(() => setOpened(true), 260)} />;
  if (!src) return <p className="gift__wait">opening it…</p>;
  return <Table duo={duo} src={src} caption={photo?.text} />;
}
