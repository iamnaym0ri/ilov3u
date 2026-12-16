import { useMemo, useState } from "react";
import { SIZES, canSlide, gapOf, isSolved, slide } from "../../../../../../shared/games/slidePuzzle.js";
import { mediaRefOf, mediaUrl } from "../../../../../lib/media.js";
import { shrinkImage, uploadFile } from "../../../../../lib/uploads.js";
import { haptic } from "../../../../../lib/native.js";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { MakerFrame, Sent, Wrapped } from "../_made/Made.jsx";
import { sealMade } from "../_made/send.js";
import "./pieces.css";

// Us, in pieces (phase 7b): a photo sent as a slide puzzle. The photo is sealed media and its caption
// rides in the same sealed `play` item (part "photo": { media, text, n }); the server never sees
// either. It deals only the tiles' order, and replays the slides that put them back.

const CAPTION_MAX = 120;

function Board({ src, puzzle, onTap, solved, size = 300 }) {
  const n = puzzle.n;
  const gap = solved ? 0 : 3;
  const cell = (size - gap * (n - 1)) / n;
  const hole = gapOf(puzzle);
  return (
    <div className="pieces-board" style={{ width: size, height: size }} role="group" aria-label={`a photo in ${n} by ${n} pieces`}>
      {puzzle.tiles.map((tile, at) => {
        if (at === hole && !solved) return null;
        const home = { r: Math.floor(tile / n), c: tile % n };
        const r = Math.floor(at / n);
        const c = at % n;
        return (
          <button
            key={tile}
            type="button"
            className="pieces-tile"
            style={{ width: cell, height: cell, transform: `translate3d(${c * (cell + gap)}px, ${r * (cell + gap)}px, 0)` }}
            onClick={() => onTap?.(at)}
            disabled={!onTap}
            aria-label={`piece ${tile + 1}`}
          >
            <img src={src} alt="" draggable="false" style={{ width: size, height: size, transform: `translate3d(${-home.c * (cell + gap)}px, ${-home.r * (cell + gap)}px, 0)` }} />
          </button>
        );
      })}
    </div>
  );
}

function Maker({ duo }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState("");
  const [n, setN] = useState(4);
  return (
    <MakerFrame
      duo={duo}
      title="send a photo as a puzzle ♡"
      hint="it’s sealed: only the two of you can see it"
      canSend={Boolean(file)}
      onSend={async () => {
        const small = await shrinkImage(file, 1200);
        const { url } = await uploadFile(small, { folder: "photos" });
        const media = mediaRefOf(url);
        const item = await sealMade("us-in-pieces", "photo", { media, text: caption.replace(/\s+/g, " ").trim().slice(0, CAPTION_MAX), n });
        await duo.start({ item, n });
      }}
    >
      <label className="pieces-pick">
        {preview ? <img src={preview} alt="your photo" /> : <span>+ pick a photo</span>}
        <input
          type="file"
          accept="image/*"
          onChange={(event) => {
            const picked = event.target.files?.[0] ?? null;
            setFile(picked);
            setPreview((old) => {
              if (old) URL.revokeObjectURL(old);
              return picked ? URL.createObjectURL(picked) : null;
            });
          }}
        />
      </label>
      <label className="made-field">
        a caption
        <input value={caption} maxLength={CAPTION_MAX} placeholder="us at the lake" onChange={(event) => setCaption(event.target.value)} />
      </label>
      <div className="made-chips" role="radiogroup" aria-label="how many pieces">
        {SIZES.map((size) => (
          <button key={size} type="button" role="radio" aria-checked={size === n} className="made-chip" onClick={() => setN(size)}>
            {size}×{size}
          </button>
        ))}
      </div>
    </MakerFrame>
  );
}

function Play({ duo, src, caption }) {
  const start = useMemo(() => ({ n: duo.view.n, tiles: [...duo.view.tiles], moves: 0 }), [duo.view.n, duo.view.tiles]);
  // Every slide so far is kept on this phone: the puzzle comes back as it was left.
  const replay = (list) => list.reduce((now, at) => (canSlide(now, at) ? slide(now, at) : now), start);
  const [slides, setSlides] = useKept("us-in-pieces", duo.match.id, "slides", [], Array.isArray);
  const [puzzle, setPuzzle] = useState(() => replay(slides));
  const solved = isSolved(puzzle);
  function tap(at) {
    if (solved || !canSlide(puzzle, at)) return;
    const next = slide(puzzle, at);
    haptic("light");
    const list = [...slides, at];
    setPuzzle(next);
    setSlides(list);
    if (isSolved(next)) duo.move({ type: "solve", slides: list });
  }
  return (
    <div className="made-sent">
      <Board src={src} puzzle={puzzle} onTap={solved ? undefined : tap} solved={solved} />
      <p className="made-sent__line">
        {puzzle.moves} {puzzle.moves === 1 ? "move" : "moves"}
        {solved ? " ♡" : ""}
      </p>
      {solved && caption && <p className="made-card__note">{caption}</p>}
      {!solved && slides.length > 0 && (
        <button
          type="button"
          className="duo-button duo-button--soft"
          onClick={() => {
            setPuzzle(start);
            setSlides([]);
          }}
        >
          start again
        </button>
      )}
    </div>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const photo = view?.item ? body(view.item) : null;
  const [opened, setOpened] = useState(false);
  if (duo.making) return <Maker duo={duo} />;
  if (!view) return null;
  const src = photo?.media ? mediaUrl(photo.media) : null;
  const solvedBoard = { n: view.n, tiles: view.tiles.map((_, i) => i), moves: 0 };
  if (view.making || done)
    return (
      <Sent duo={duo} line={done ? (view.making ? `they put it back in ${view.slides} moves ♡` : `back together in ${view.slides} moves ♡`) : undefined}>
        {src ? <Board src={src} puzzle={solvedBoard} solved /> : <p className="made-sent__line">opening…</p>}
        {photo?.text && <p className="made-card__note">{photo.text}</p>}
      </Sent>
    );
  if (!opened) return <Wrapped duo={duo} what="a photo puzzle" label="open the pieces ♡" onOpen={async () => setOpened(true)} />;
  if (!src) return <p className="made-sent__line">opening…</p>;
  return <Play duo={duo} src={src} caption={photo?.text} />;
}
