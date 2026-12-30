import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { picture } from "../../_solo/paint.jsx";
import { dollPieces, lookKey } from "./Doll.jsx";
import { hairById } from "./hair.jsx";
import { useSwing } from "./swing.js";

// The doll in the dressing room: every piece of her is a picture of its own on the page, and swing.js moves them. (Pictures as page
// elements, not inside an <svg>: moving them costs an iPhone nothing.)
export const SPACE = [-60, -40, 360, 450]; // what's painted of her space: wide enough for wings and hats
const CUT = { cut: true, soon: true }, SEAM = 184;
const SPLIT = new Set(["dress", "outer", "top"]); // (these hang still above her waist and swing below it)

/** The pictures of a look: [{ piece, one }]. They change all at once, when the last new one is painted, so she never stands there half. */
function useLook(look, k) {
  const [shown, setShown] = useState([]);
  const key = `${lookKey(look)}@${k.toFixed(3)}`;
  useLayoutEffect(() => {
    let here = true;
    const list = dollPieces(look, { live: true }).map((piece) => ({ piece, one: picture(piece.id, piece.node, SPACE, SPACE[2] * k, CUT) }));
    const show = () => here && setShown(list.filter(({ one }) => one.url));
    for (const { one } of list) one.users++;
    if (list.every(({ one }) => one.url)) show();
    else Promise.all(list.map(({ one }) => one.making)).then(show);
    return () => {
      here = false;
      for (const { one } of list) (one.users--, (one.used = performance.now()));
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return shown;
}

function Layer({ piece, one, view, k, gone }) {
  const [x, y, w, h] = one.box, left = (x - view[0]) * k, top = (y - view[1]) * k;
  const facts = { "data-slot": piece.slot, "data-part": piece.part, "data-key": piece.key }, opacity = gone || piece.shut ? 0 : undefined;
  if (SPLIT.has(piece.moves) && y < SEAM - 2 && y + h > SEAM + 2) {
    const cut = Math.round((SEAM - y) * k);
    const half = (from, high, moves) => (
      <span key={from} className="pd-layer pd-layer--half" data-moves={moves} {...facts} style={{ left, top: top + from, width: w * k, height: high, transformOrigin: `${-x * k}px ${-y * k - from}px`, opacity }}>
        <img src={one.url} alt="" draggable="false" style={{ top: -from, width: w * k, height: h * k }} />
      </span>
    );
    return <>{half(0, cut + 1)}{half(cut, h * k - cut, piece.moves)}</>;
  }
  return <img className="pd-layer" src={one.url} alt="" draggable="false" data-moves={piece.moves} data-shut={piece.shut ? "" : undefined} {...facts} style={{ left, top, width: w * k, height: h * k, transformOrigin: `${-x * k}px ${-y * k}px`, opacity }} />;
}

/** `view`: which part of her space is shown; `k`: px for one unit; `away`: slots whose piece is in the air. `ref`: see below. */
const LiveDoll = forwardRef(function LiveDoll({ look, view, k, away, idle, label }, ref) {
  const box = useRef(null);
  const ties = (hairById(look.hair?.id).tails ?? []).map((tail) => tail.at);
  const swing = useSwing(box, idle, k, ties);
  const layers = useLook(look, k);
  useLayoutEffect(() => swing.draw()); // (what's new swings on)
  const pen = useRef(null);
  useImperativeHandle(ref, () => ({
    ...swing,
    /** What of her is at a place of her space: { slot, part } of the topmost piece, or null. `near`: how far off still counts (units). */
    at(x, y, near = 1.5) {
      const all = [...box.current.querySelectorAll("img")].reverse(), px = pen.current ??= Object.assign(document.createElement("canvas"), { width: 5, height: 5 }).getContext("2d", { willReadFrequently: true });
      for (const image of all) {
        const layer = image.closest("[data-key]");
        if (layer.dataset.shut != null || layer.style.opacity === "0" || !image.naturalWidth) continue;
        const [u, v] = swing.back(layer.dataset.moves, [x, y]);
        const own = image === layer ? layer : image, left = parseFloat(layer.style.left), top = parseFloat(layer.style.top) + (own === layer ? 0 : parseFloat(image.style.top));
        const wide = parseFloat(own.style.width), high = parseFloat(own.style.height), a = ((u - view[0]) * k - left) / wide, b = ((v - view[1]) * k - top) / high;
        if (a < -0.1 || b < -0.1 || a > 1.1 || b > 1.1 || (own !== layer && ((v - SEAM) * (parseFloat(layer.style.top) > top ? 1 : -1) < 0))) continue;
        const sx = image.naturalWidth, r = (near * k * sx) / wide;
        px.clearRect(0, 0, 5, 5);
        px.drawImage(image, a * sx - r, b * image.naturalHeight - r, r * 2, r * 2, 0, 0, 5, 5);
        const { data } = px.getImageData(0, 0, 5, 5);
        for (let i = 3; i < data.length; i += 4) if (data[i] > 90) return { slot: layer.dataset.slot ?? null, part: layer.dataset.part ?? null, key: layer.dataset.key };
      }
      return null;
    },
    /** What she wears in `slot`, taken off as a picture: { node, box } in her space, or null. */
    lift(slot) {
      const all = [...box.current.querySelectorAll(`[data-slot="${slot}"]`)];
      if (!all.length) return null;
      const put = all.map((one) => ({ one, x: parseFloat(one.style.left), y: parseFloat(one.style.top), w: parseFloat(one.style.width), h: parseFloat(one.style.height) }));
      const x = Math.min(...put.map((p) => p.x)), y = Math.min(...put.map((p) => p.y)), w = Math.max(...put.map((p) => p.x + p.w)) - x, h = Math.max(...put.map((p) => p.y + p.h)) - y;
      const node = document.createElement("span");
      for (const p of put) {
        const copy = node.appendChild(p.one.cloneNode(true));
        Object.assign(copy.style, { left: `${p.x - x}px`, top: `${p.y - y}px`, transform: "", opacity: "" });
        copy.removeAttribute("data-moves");
      }
      return { node, box: [x / k + view[0], y / k + view[1], w / k, h / k] };
    },
    /** Kept once everything of `next` (a look; or only what's worn in `slot`) is painted. */
    ready: (next, slot) => Promise.all(dollPieces(next, { live: true }).filter((one) => !slot || one.slot === slot).map((one) => picture(one.id, one.node, SPACE, SPACE[2] * k, CUT).making)),
  }), [swing, view, k]);
  return (
    <div className="pd-breath" data-idle={idle || undefined}>
      <div ref={box} className="pd-live" role="img" aria-label={label}>
        {layers.map(({ piece, one }) => <Layer key={piece.key} piece={piece} one={one} view={view} k={k} gone={piece.covered ? !piece.under.some((slot) => away?.includes(slot)) : piece.slot && away?.includes(piece.slot)} />)}
      </div>
    </div>
  );
});
export default LiveDoll;
