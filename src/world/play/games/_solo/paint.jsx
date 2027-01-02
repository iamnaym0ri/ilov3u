// Finely drawn things: painted once, then moved as a picture. A petal with its veins or a skirt with its folds has hundreds of
// lines; an iPhone can't draw those anew sixty times a second, but it can move a finished picture. So: write the art as plain SVG
// components, `Painted` shows it on the page, `PaintedIn` inside an <svg>, `whole` makes one picture of many pieces to keep or send.
//
// Art for this file is a plain function of its props: no hooks in it (no useId either), only SVG elements. Ids of gradients and clips
// may repeat between pieces: every piece gets its own here. No `filter` in it (Safari draws those coarse), gradients instead.
import { Fragment, useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------- elements to text
const KEEP = new Set(["viewBox", "gradientUnits", "gradientTransform", "patternUnits", "patternTransform", "patternContentUnits", "preserveAspectRatio", "clipPathUnits", "maskUnits", "maskContentUnits", "spreadMethod", "pathLength", "textLength", "lengthAdjust"]);
const NAMES = { className: "class", xlinkHref: "href" };
const attribute = (name) => NAMES[name] ?? (KEEP.has(name) ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`));
const safe = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const styled = (style) => Object.entries(style).map(([name, value]) => `${name.startsWith("--") ? name : attribute(name)}:${value}`).join(";");

/** Art as SVG text. `own`: put before every id in it, so that pieces can stand side by side. */
export function markup(node, own = "") {
  const write = (one) => {
    if (one == null || typeof one === "boolean") return "";
    if (typeof one === "string" || typeof one === "number") return safe(one);
    if (Array.isArray(one)) return one.map(write).join("");
    if (typeof one.svg === "string") return one.svg; // (drawn as text already: `{ svg: "<path …/>" }`)
    let { type, props } = one;
    while (type && typeof type === "object" && type.type) type = type.type; // (memo)
    if (type === Fragment) return write(props.children);
    if (typeof type === "function") return write(type(props));
    let text = `<${type}`;
    for (const [name, value] of Object.entries(props)) {
      if (name === "children" || name === "ref" || value == null || value === false || typeof value === "function") continue;
      text += ` ${attribute(name)}="${safe(name === "style" ? styled(value) : value === true ? "" : value)}"`;
    }
    const inside = write(props.children);
    return inside ? `${text}>${inside}</${type}>` : `${text}/>`;
  };
  const text = write(node);
  return own ? text.replace(/ id="/g, ` id="${own}`).replace(/url\(#/g, `url(#${own}`).replace(/ href="#/g, ` href="#${own}`) : text;
}
/** (A function may answer a list of pieces, back to front: each then has ids of its own, as in `whole`.) */
const inked = (art, own = "") => {
  const drawn = typeof art === "function" ? art() : art;
  return typeof art === "function" && Array.isArray(drawn) ? drawn.map((piece, i) => markup(piece, `${own}p${i}-`)).join("") : markup(drawn, own);
};
const sheet = (inside, [x, y, w, h], wide, high) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${wide}" height="${high}">${inside}</svg>`;

// ---------------------------------------------------------------- text to a picture
function loaded(url) {
  return new Promise((done, failed) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => failed(new Error("a drawing didn’t load"));
    image.src = url;
  });
}
async function onto(canvas, svg) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    canvas.getContext("2d").drawImage(await loaded(url), 0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
  return canvas;
}
const sharp = () => Math.min(3, Math.max(1, window.devicePixelRatio || 1));

const made = new Map(); // key -> { url, wide, high, users, used, making }
const ROOM = 26e6; // so many dots stay ready (about 100 MB when all are shown); what nobody shows goes first
function tidy() {
  let dots = 0;
  for (const one of made.values()) dots += one.wide * one.high;
  if (dots <= ROOM) return;
  for (const [key, one] of [...made].filter(([, one]) => one.url && !one.users).sort((a, b) => a[1].used - b[1].used)) {
    if (dots <= ROOM) return;
    dots -= one.wide * one.high;
    URL.revokeObjectURL(one.url);
    made.delete(key);
  }
}
// One after the other, with a breath between them: a drawer full of new things never holds up a finger. What's `soon` goes first.
const waiting = [];
let busy = false;
const breath = () => new Promise((go) => setTimeout(go, 0));
function queue(job, soon) {
  const done = new Promise((go) => {
    const one = { soon, run: async () => go(await job()) }, at = soon ? waiting.findIndex((each) => !each.soon) : -1;
    if (at < 0) waiting.push(one);
    else waiting.splice(at, 0, one);
  });
  if (!busy) work();
  return done;
}
async function work() {
  busy = true;
  while (waiting.length) {
    await breath();
    await waiting.shift()?.run();
  }
  busy = false;
}

// ---------------------------------------------------------------- kept on this phone
// Painting is quick, a whole room of it isn't: what has been painted once is there at once the next time. Only art, nothing of anybody's;
// after an update of the app a picture is used on if its drawing is still the same, line for line, and painted anew if it isn't.
// (In the lab nothing is kept: there the art changes under its name.)
/* global __APP_BUNDLE_VERSION__ */
const VERSION = typeof __APP_BUNDLE_VERSION__ === "string" ? __APP_BUNDLE_VERSION__ : null;
const [MOST, LARGEST] = [900, 2.5e6]; // pictures, bytes of one
const WAY = "2"; // how a drawing becomes a picture, below: another number, and all of them are painted anew
/** What tells one drawing from another: its text, boiled down. */
export function markOf(text) {
  let [a, b] = [0x811c9dc5, 0x9e3779b9];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ (c + i), 2246822519);
  }
  return `${text.length}.${a >>> 0}.${b >>> 0}`;
}
const soonOr = (promise, ms) => Promise.race([promise, new Promise((go) => setTimeout(go, ms, null))]);
let shelf = null;
const opening = () => (shelf ??= !VERSION || typeof indexedDB === "undefined" ? Promise.resolve(null) : new Promise((go) => {
  try {
    const request = indexedDB.open("ilov3u-pictures", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("all");
    request.onerror = request.onblocked = () => go(null);
    request.onsuccess = () => {
      const db = request.result, all = db.transaction("all", "readwrite").objectStore("all"), of = all.get("version");
      db.onversionchange = () => (db.close(), (shelf = Promise.resolve(null)));
      of.onerror = () => go(null);
      of.onsuccess = () => {
        if (of.result !== WAY) (all.clear(), all.put(WAY, "version"));
        go(db);
      };
    };
  } catch {
    go(null);
  }
}));
// (Late once, as the app starts and has its hands full, isn't never: what's kept there is looked for again with the next one. And a
// little patience costs far less than painting it anew.)
const asked = async (mode, ask, patience = 900) => {
  const db = await soonOr(opening(), patience);
  if (!db) return null;
  return soonOr(new Promise((go) => {
    try {
      const request = ask(db.transaction("all", mode).objectStore("all"));
      request.onsuccess = () => go(request.result ?? null);
      request.onerror = () => go(null);
    } catch {
      go(null);
    }
  }), patience);
};
async function keep(name, blob, { box, wide, high }, mark) {
  if (!VERSION || blob.size > LARGEST) return;
  // (Full: what older versions left lies there too. It starts again with what is used now.)
  if ((await asked("readonly", (all) => all.count())) > MOST) await asked("readwrite", (all) => (all.clear(), all.put(WAY, "version")));
  const bytes = await blob.arrayBuffer();
  await asked("readwrite", (all) => all.put({ bytes, box, wide, high, mark, version: VERSION }, name));
}

/** What of a drawing isn't empty paper, in its own units, with a little air. */
function covered(image, [x, y, w, h]) {
  const k = 220 / w, canvas = Object.assign(document.createElement("canvas"), { width: 220, height: Math.ceil(h * k) });
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data, width, height } = pen.getImageData(0, 0, canvas.width, canvas.height);
  let left = width, top = height, right = -1, bottom = -1;
  for (let i = 3, n = 0; i < data.length; i += 4, n++) {
    if (data[i] < 6) continue;
    const at = n % width, line = (n / width) | 0;
    if (at < left) left = at;
    if (at > right) right = at;
    if (line < top) top = line;
    bottom = line;
  }
  canvas.width = canvas.height = 0;
  if (right < 0) return [x, y, 1, 1];
  const air = 1.5 / k, a = Math.max(x, x + left / k - air), b = Math.max(y, y + top / k - air);
  return [a, b, Math.min(x + w, x + (right + 1) / k + air) - a, Math.min(y + h, y + (bottom + 1) / k + air) - b];
}
const nameOf = (key, wide, { cut, within } = {}) => `${key}@${within ? within.join("x") : wide}${cut ? "c" : ""}`;

/**
 * The picture of `art` for `key` (the same key: the same picture). `width`: how wide `box` is on the page. `cut`: only what isn't
 * empty (its `box` says which part that is); `within`: [w, h, most] px it's cut and fitted into (`most`: px for one unit at the most); `soon`: before what else is waiting.
 */
export function picture(key, art, box, width, how = {}) {
  const wide = Math.max(1, Math.ceil(width * sharp())), high = Math.max(1, Math.ceil((wide * box[3]) / box[2]));
  const name = nameOf(key, wide, how), { cut, within, soon } = how;
  let one = made.get(name);
  if (!one) {
    one = { url: null, box, wide: cut || within ? 1 : wide, high: cut || within ? 1 : high, users: 0, used: performance.now(), making: null };
    made.set(name, one);
    const drawing = () => sheet(inked(art), box, wide, high);
    const paint = async () => {
      if (!one.users && !soon) return (made.delete(name), one); // (nobody waits for it any more: another drawer is open)
      try {
        const canvas = document.createElement("canvas"), svg = drawing();
        if (cut || within) {
          const from = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
          try {
            const image = await loaded(from), [x, y, w, h] = (one.box = covered(image, box));
            const k = within ? Math.min(within[0] / w, within[1] / h, within[2] ?? Infinity) * sharp() : wide / box[2];
            one.wide = canvas.width = Math.max(1, Math.ceil(w * k));
            one.high = canvas.height = Math.max(1, Math.ceil(h * k));
            canvas.getContext("2d").drawImage(image, (box[0] - x) * k, (box[1] - y) * k, box[2] * k, box[3] * k);
          } finally {
            URL.revokeObjectURL(from);
          }
        } else {
          Object.assign(canvas, { width: wide, height: high });
          await onto(canvas, svg);
        }
        const blob = await new Promise((go) => canvas.toBlob(go, "image/png"));
        canvas.width = canvas.height = 0; // (Safari keeps a canvas's memory otherwise)
        const url = URL.createObjectURL(blob);
        await loaded(url); // ready to show at once, without a blink
        one.url = url;
        tidy();
        keep(name, blob, one, markOf(svg)).catch(() => {});
      } catch {
        made.delete(name);
      }
      return one;
    };
    const take = async (kept) => {
      const url = URL.createObjectURL(new Blob([kept.bytes], { type: "image/png" }));
      try {
        await loaded(url);
      } catch {
        URL.revokeObjectURL(url);
        return null;
      }
      Object.assign(one, { url, box: kept.box, wide: kept.wide, high: kept.high });
      tidy();
      return one;
    };
    // Kept by an older version of the app: the drawing is written out once more and compared, which is far less than painting it.
    const compare = async (kept) => {
      if (!one.users && !soon) return paint();
      try {
        if (kept.mark !== markOf(drawing()) || !(await take(kept))) return paint();
      } catch {
        return paint();
      }
      asked("readwrite", (all) => all.put({ ...kept, version: VERSION }, name)).catch(() => {});
      return one;
    };
    one.making = !VERSION ? queue(paint, soon) : asked("readonly", (all) => all.get(name), soon ? 900 : 4000).then(async (kept) => {
      if (!kept?.bytes) return queue(paint, soon);
      if (kept.version !== VERSION) return queue(() => compare(kept), soon);
      return (await take(kept)) ?? queue(paint, soon);
    });
  }
  one.used = performance.now();
  return one;
}

/** The picture, { url, box }, as soon as it's painted (null until then; the last one stays while the next is on its way). */
export function usePiece(key, art, box, width, how = {}) {
  const [shown, setShown] = useState(() => { const one = made.get(nameOf(key, Math.max(1, Math.ceil(width * sharp())), how)); return one?.url ? one : null; });
  const latest = useRef(art);
  latest.current = art;
  const frame = box.join(" "), way = JSON.stringify(how);
  useEffect(() => {
    if (!key || !width) return undefined;
    let here = true;
    const one = picture(key, latest.current, frame.split(" ").map(Number), width, JSON.parse(way));
    one.users++;
    if (one.url) setShown(one);
    else one.making.then(() => here && one.url && setShown(one));
    return () => {
      here = false;
      one.users--;
      one.used = performance.now();
    };
  }, [key, frame, width, way]);
  return shown;
}
/** Only its address. */
export const usePicture = (key, art, box, width, how) => usePiece(key, art, box, width, how)?.url ?? null;
const SOON = { soon: true };

let many = 0;
/** The drawing itself, for as long as its picture isn't there. */
function Drawn({ box, art, className, style, nodeRef }) {
  const [text] = useState(() => inked(art, `d${++many}-`));
  return <svg ref={nodeRef} className={className} style={style} viewBox={box.join(" ")} aria-hidden="true" dangerouslySetInnerHTML={{ __html: text }} />;
}
/**
 * On the page: `<Painted id="rose:0" box={[x, y, w, h]} width={64}><Rose c="…" /></Painted>`; `id` names what can be seen (kind, colours).
 * `now`: a place that looks empty would mislead (a board): until the picture is there, the drawing itself is shown. Only for a few.
 */
export function Painted({ id, box, width, className, style, label = "", nodeRef, now = false, children }) {
  const url = usePicture(id, children, box, width, now ? SOON : undefined);
  const size = { width, height: (width * box[3]) / box[2], ...style };
  if (!url && now) return <Drawn key={id} box={box} art={children} className={className} style={size} nodeRef={nodeRef} />;
  if (!url) return <span ref={nodeRef} className={className} style={{ display: "inline-block", ...size }} aria-hidden="true" />;
  return <img ref={nodeRef} className={className} style={size} src={url} alt={label} draggable="false" />;
}
/**
 * Something large that stands still: a room, a box, a wall. Its drawing itself is the picture, the phone paints it once onto a layer of
 * its own: no packing of a million dots, so it's there several times sooner. Not for what changes its size while one looks.
 */
export function Still({ id, box, width, className, style, label = "", children }) {
  const [url, setUrl] = useState(null);
  const latest = useRef(children);
  latest.current = children;
  const frame = box.join(" ");
  useEffect(() => {
    let here = true;
    const own = URL.createObjectURL(new Blob([sheet(inked(latest.current), frame.split(" ").map(Number), box[2], box[3])], { type: "image/svg+xml;charset=utf-8" }));
    loaded(own).then(() => here && setUrl(own), () => {});
    return () => {
      here = false;
      setTimeout(() => URL.revokeObjectURL(own), 1000);
    };
  }, [id, frame]); // eslint-disable-line react-hooks/exhaustive-deps
  const size = { width, height: (width * box[3]) / box[2], ...style };
  if (!url) return <span className={className} style={{ display: "inline-block", ...size }} aria-hidden="true" />;
  return <img className={className} style={{ willChange: "transform", ...size }} src={url} alt={label} draggable="false" />;
}
/** Inside an <svg>, in its units; `scale`: how many px one unit is on the page. */
export function PaintedIn({ id, box, scale = 1, children, ...rest }) {
  const url = usePicture(id, children, box, box[2] * scale);
  return url ? <image href={url} x={box[0]} y={box[1]} width={box[2]} height={box[3]} preserveAspectRatio="none" {...rest} /> : null;
}

/** A drawing as a canvas of its own, `wide` dots across: for what a game paints frame by frame. */
export async function stamp(art, box, wide) {
  const canvas = Object.assign(document.createElement("canvas"), { width: wide, height: Math.max(1, Math.round((wide * box[3]) / box[2])) });
  await onto(canvas, sheet(inked(art), box, canvas.width, canvas.height));
  return canvas;
}

/**
 * Many pieces as one drawing on a canvas, sharp at any size: what's kept, sent or shown large. (Never copy an <svg> with `PaintedIn` in
 * it for that: the pictures inside don't come along.) `pieces`: elements from back to front; one that is moved sits in a <g transform>.
 */
export async function whole(pieces, box, wide, high = Math.round((wide * box[3]) / box[2])) {
  const canvas = Object.assign(document.createElement("canvas"), { width: wide, height: high });
  return onto(canvas, sheet(pieces.map((piece, i) => markup(piece, `p${i}-`)).join(""), box, wide, high));
}
