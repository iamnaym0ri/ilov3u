import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { SIZES, canSlide, isSolved, slide, solved as wholeTiles } from "../../../../../../shared/games/slidePuzzle.js";
import { mediaRefOf, mediaUrl } from "../../../../../lib/media.js";
import { shrinkImage, uploadFile } from "../../../../../lib/uploads.js";
import { Choice, Tool } from "../../../games/_solo/Solo.jsx";
import { feel } from "../../../games/_solo/feel.js";
import { clear, hold, land, spring, stillness, sway } from "../../../games/_solo/motion.js";
import { Roll } from "../../../games/_solo/show.jsx";
import { PeekButton, PieceBoard, Pieces } from "../../../games/pastime/slide-us/Pieces.jsx";
import { useSealedParts } from "../../sealedParts.js";
import { useKept } from "../_kept/useKept.js";
import { useDraft } from "../_made/draft.js";
import { Loved, Making, OnItsWay, Unwrap, useSays } from "../_made/Gift.jsx";
import PiecesGift from "../_made/PiecesGift.jsx";
import { sealMade } from "../_made/send.js";
import { Cloth, Cup, Lid, PhotoDrawing, Scissors, Tray } from "./things.jsx";
import "./pieces.css";

// Us, in pieces (phase 7b): a photo sent as a slide puzzle. The photo is sealed media and its caption
// rides in the same sealed `play` item (part "photo": { media, text, n }); the server never sees
// either. It deals only the tiles' order, and replays the slides that put them back.
// All of it lies on one kitchen table: the paper print that's cut up beside the scissors, the box it comes in, and the box's tray,
// which is the board. Whole again, the photo comes out of the tray as the print it was.

const CAPTION_MAX = 120;
const TAG = [30, 45];
const OPEN_MS = 1150;
/** How the print lies once it's out: with its strip under it a little higher, and smaller where there's no room to go up. */
function lies(set) {
  const free = (set.parentNode.offsetHeight - set.offsetHeight) / 2 - 18;
  return free < 26 ? { y: -Math.max(0, free) - 5, scale: 0.95, rotate: -1.2 } : { y: -26, scale: 1, rotate: -1.2 };
}
const HOW = { 3: "easy", 4: "medium", 5: "tricky" };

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
  // Another photo falls onto the paper; another size is a snip, and the squares part, from the corner the scissors begin at.
  const photo = useRef(null);
  const cut = useRef(null);
  const [snip, setSnip] = useState(0);
  useLayoutEffect(() => {
    if (!preview) return;
    const before = cut.current;
    cut.current = { preview, n };
    if (!before && !fresh.current) return;
    const other = before?.preview !== preview;
    if (other) land(photo.current, { high: 70, lean: 5, hard: 0.5, hit: () => feel("set") });
    if (stillness()) return;
    photo.current.querySelectorAll(".pcs-tile").forEach((node, i) => {
      const [x, y] = [(i % n) - (n - 1) / 2, Math.floor(i / n) - (n - 1) / 2];
      spring(node, { x: -x * 3, y: -y * 3 }, { }, { kind: "lively", delay: (other ? 520 : 60) + ((i % n) + Math.floor(i / n)) * (150 / n) });
    });
    setSnip((times) => times + 1);
  }, [preview, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const fresh = useRef(false);
  return (
    <>
    <Cloth />
    <Making
      className="uip"
      duo={duo}
      title={file ? "how small shall we cut it?" : `a photo for ${them} to put together`}
      canSend={Boolean(file)}
      needs={[!file && { at: () => document.querySelector(".uip-pick"), say: "a photo" }]}
      so="we cut it"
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
      <div className="uip-room uip-room--make">
        <div className="uip-set">
          <Scissors snip={snip} />
          <div className="uip-print">
            <label className="uip-pick" data-empty={!preview || undefined}>
              {preview ? (
                <>
                  <span className="pcs uip-photo" ref={photo}>
                    <Pieces src={preview} n={n} tiles={wholeTiles(n)} whole />
                  </span>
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
                  feel("lift");
                  fresh.current = true;
                  setDraft((old) => ({ ...old, file: picked }));
                }}
              />
            </label>
            <input className="uip-caption" value={caption} maxLength={CAPTION_MAX} placeholder="write under it" aria-label="a caption" enterKeyHint="done" onChange={(event) => setDraft((old) => ({ ...old, caption: event.target.value }))} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
          </div>
        </div>
      </div>
      <Choice label="how many pieces" className="uip-sizes" value={n} options={SIZES.map((size) => [size, `${size}×${size}`, HOW[size]])} onChange={(size) => (setN(size), feel("slide"))} />
    </Making>
    </>
  );
}

/** Putting it back, and the whole photo once it is: the box's own tray is the board. `from`: where its tray and its lid lay as the box was opened. */
function Table({ duo, src, caption, from }) {
  const { view, done } = duo;
  const start = useMemo(() => ({ n: view.n, tiles: [...view.tiles], moves: 0 }), [view.n, view.tiles]);
  const whole = useMemo(() => ({ n: view.n, tiles: wholeTiles(view.n), moves: 0 }), [view.n]);
  // Every slide so far is kept on this phone: the puzzle comes back as it was left.
  const [slides, setSlides] = useKept("us-in-pieces", duo.match.id, "slides", [], Array.isArray);
  const [puzzle, setPuzzle] = useState(() => slides.reduce((now, at) => (canSlide(now, at) ? slide(now, at) : now), start));
  const [peek, setPeek] = useState(false);
  const finished = done || isSolved(puzzle);
  const them = duo.names?.[duo.them] ?? "them";
  useSays(duo, done && duo.revealed ? null : finished ? "all in one piece ♡" : "put us back together ♡");
  const [set, tray, print, small, lid] = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  // Out of the box and nearer: the same tray, with the pieces lying in it.
  useLayoutEffect(() => {
    if (!from || stillness()) return;
    const back = (node, was) => {
      const here = node.getBoundingClientRect();
      return { x: was.left + was.width / 2 - here.left - here.width / 2, y: was.top + was.height / 2 - here.top - here.height / 2, scale: was.width / here.width };
    };
    spring(set.current, back(tray.current, from.tray), {}, { kind: "soft" });
    if (from.lid) spring(lid.current, back(lid.current, from.lid), {}, { kind: "soft" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Whole again: its seams close, then the photo comes up out of the tray as the paper print it was, and the tray is taken away.
  const [out, setOut] = useState(finished);
  const since = useRef(0);
  useLayoutEffect(() => void (finished && hold(print.current, lies(set.current))), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!finished || out) return undefined;
    since.current = performance.now();
    if (stillness()) return hold(print.current, lies(set.current)), void setOut(true);
    const timer = setTimeout(() => {
      setOut(true);
      feel("win", 0);
      const { y, scale } = lies(set.current);
      spring(print.current, null, { y: y - 8, scale: scale + 0.05, rotate: -2 }, { kind: "soft", hold: true });
      clear([tray.current], { to: { y: 40, scale: 0.94, opacity: 0 }, ms: 300, delay: 90 });
      setTimeout(() => print.current && spring(print.current, null, lies(set.current), { kind: "lively", hold: true }), 460);
    }, 900);
    return () => clearTimeout(timer);
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps
  // Then the words and the hearts.
  useEffect(() => {
    if (!done || duo.revealed) return undefined;
    const timer = setTimeout(() => duo.reveal?.(), stillness() ? 0 : Math.max(0, 1750 - (performance.now() - since.current)));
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
    setPuzzle(next);
    setSlides(list);
    if (last) duo.move({ type: "solve", slides: list });
  }
  // (Something in the tray came to a stop: the tray feels it.)
  const knock = useCallback((x, y) => (x ? sway(set.current, -0.45 * x, { beat: 380, beats: 2 }) : spring(set.current, { y: 2.5 * y }, {}, { kind: "lively" })), []);
  const words = caption || (view.making ? `for ${them}` : `from ${them}`);
  return (
    <>
      <Cloth />
      <div className="gift gift--make uip" data-open data-out={out || undefined}>
        <div className="uip-room">
          <div className="uip-set" ref={set}>
            {!done && <Cup />}
            <Tray at={tray} gone={out} />
            <div className="uip-print" ref={print} data-in={!out || undefined}>
              <div className="uip-pick">
                <PieceBoard src={src} puzzle={done ? whole : puzzle} solved={finished} onSlide={finished ? undefined : go} onKnock={knock} peek={peek} peekFrom={small} opens={from ? "lie" : "deal"} label={`the photo in ${view.n} by ${view.n} pieces`} />
              </div>
              <p className="uip-words" aria-hidden={!out || undefined}>
                {out && words.split(" ").map((word, i) => <span key={i} style={{ "--i": Math.min(i, 9) }}>{word} </span>)}
              </p>
            </div>
          </div>
        </div>
        <div className="uip-row">
          {finished ? (
            !view.making && done && duo.revealed && <Loved id={duo.match?.id} words="i love this one of us ♡" />
          ) : (
            <>
              <Lid at={lid} />
              <PeekButton src={src} onPeek={setPeek} up={peek} from={small} />
              <p className="uip-count">
                {puzzle.moves ? (
                  <>
                    <Roll value={puzzle.moves} /> {puzzle.moves === 1 ? "move" : "moves"}
                  </>
                ) : (
                  "slide the pieces home"
                )}
              </p>
              <Tool
                icon="again"
                disabled={!slides.length}
                onClick={() => {
                  setPuzzle({ ...start });
                  setSlides([]);
                  feel("slide");
                }}
              >
                start again
              </Tool>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default function Game({ duo }) {
  const { view, done } = duo;
  const body = useSealedParts([view?.item]);
  const photo = view?.item ? body(view.item) : null;
  const src = photo?.media ? mediaUrl(photo.media) : null;
  const [opened, setOpened] = useKept("us-in-pieces", duo.match?.id ?? "first", "opened", false);
  const box = useRef(null);
  const [from, setFrom] = useState(null);
  if (duo.making) return <Maker duo={duo} />;
  if (!view) return null;
  if (view.making && !done) return <OnItsWay duo={duo} what="the photo" draw={(open) => <PiecesGift src={src} n={view.n} tiles={wholeTiles(view.n)} whole open={open} />} tag={TAG} openMs={OPEN_MS} />;
  if (!opened && !done)
    return (
      <>
        <Cloth />
        <div className="uip-box" ref={box}>
          <Unwrap
            duo={duo}
            what="a photo in pieces"
            label="lift the lid ♡"
            ready={Boolean(src)}
            draw={(open) => <PiecesGift src={src} n={view.n} tiles={view.tiles} open={open} />}
            tag={TAG}
            openMs={OPEN_MS}
            onOpened={() =>
              setTimeout(() => {
                const at = (part) => box.current?.querySelector(part)?.getBoundingClientRect();
                setFrom(at(".pcb-tray") ? { tray: at(".pcb-tray"), lid: at(".pcb-lid--side") } : null);
                setOpened(true);
              }, 60)
            }
          />
        </div>
      </>
    );
  if (!src) return <p className="gift__wait">opening it…</p>;
  return <Table duo={duo} src={src} caption={photo?.text} from={from} />;
}
