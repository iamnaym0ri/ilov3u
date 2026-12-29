// The three Home Screen widgets as the iPhone draws them, with the very same numbers (widgetSizes.js) and drawings
// (widgetArt.js): for the page that shows how to add them, and for the lab's sheet of every state (lab/widgets.html).
import { SIGNAL_LOOK } from "../../chat/signalArt.jsx";
import { SIGNALS } from "../../../../shared/taps.js";
import Jar from "../../mail/Jar.jsx";
import { widgetArt } from "./widgetArt.js";
import { HEART_AT, jarFill, jarPlaces, lineSize, noteLines, noteSize, NOTE_LINE, onThread, signalPlaces } from "./widgetSizes.js";
import "./widgetFaces.css";

const at = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
const DRAWN = new Set(["thinking", "love", "night", "eat"]);
/** What a new widget shows: the first four, or the first six. */
export const FOUR = ["thinking", "love", "hug", "kiss"];
export const SIX = ["thinking", "love", "hug", "kiss", "miss", "night"];

function Pic({ name, dark, style, className = "" }) {
  // the lab can look at the iPhone's own pictures instead
  const made = globalThis.WIDGET_PICTURES?.(name, dark);
  if (made) return <img className={`wg-pic ${className}`} style={style} src={made} alt="" />;
  return <span className={`wg-pic ${className}`} style={style} dangerouslySetInnerHTML={{ __html: widgetArt(name, dark) }} />;
}

/** One of the two, its feet at p.you or p.them. */
const Bird = ({ who, p, dark }) => <Pic name={`bird-${who}`} dark={dark} style={{ left: p[who].x - p.bird.w * (who === "you" ? 0.538 : 0.462), top: p[who].y - p.bird.h, width: p.bird.w, height: p.bird.h }} />;

/** A tile from a key of the seven ("hug"), or from one they made: { id, word, emoji, colour }. */
export function tileOf(signal) {
  if (typeof signal !== "string") return SIGNAL_LOOK[signal.id] ? tileOf(signal.id) : signal;
  const { word, color: colour, color2: colour2 } = SIGNAL_LOOK[signal];
  return { id: signal, word, colour, colour2, emoji: SIGNALS.find((s) => s.key === signal)?.emoji, drawn: DRAWN.has(signal) };
}
/** Halfway between two numbers (the lab's film strip of a press). */
const mix = (a, b, k) => a + (b - a) * k;
/** One signal's tile. `state`: idle, sending, sent, failed; ["sent", 0.4] is on its way there. */
function Tile({ look, place, u, state = "idle", dark }) {
  const [now, k] = Array.isArray(state) ? state : [state, 1];
  const size = 27 * u, word = { idle: look.word, sending: "sending", sent: "sent", failed: "tap again" }[now], sent = now === "sent";
  const badge = { left: place.w / 2 + 5.5 * u, top: 19 * u, width: 13 * u, height: 13 * u, opacity: k, transform: `scale(${mix(0.3, 1, k)})` };
  // from the middle of the picture to their corner
  const heart = (w, x, y, turn) => ({ left: mix(place.w / 2, x, k) - (w * u) / 2, top: mix(20 * u, y, k) - w * u * 0.462, width: w * u, height: w * u * 0.924, opacity: k, transform: `rotate(${turn}deg) scale(${mix(0.2, 1, k)})` });
  return (
    <span className="wg-tile" data-state={now} data-two={look.colour2 ? "" : undefined} style={{ ...at(place), "--wg-sig": look.colour, "--wg-sig-2": look.colour2, "--wg-u": `${u}px`, transform: sent && k < 1 ? `scale(${mix(0.94, 1, k)})` : undefined }}>
      <i className="wg-glint" />
      {sent && <i className="wg-ring" style={{ opacity: k, transform: `scale(${mix(0.9, 1, k)})` }} />}
      <span className="wg-thing" style={{ width: size, height: size, fontSize: size * 0.88 }}>
        {look.drawn ? <Pic name={`signal-${look.id}`} dark={dark} style={{ width: size, height: size }} /> : look.emoji}
      </span>
      <b className="wg-word">{word}</b>
      {sent && <Pic name="badge-sent" style={badge} />}
      {now === "failed" && <Pic name="badge-again" style={badge} />}
      {sent && <Pic name="heart" style={heart(11, place.w - 11.5 * u, 10.1 * u, 14)} />}
      {sent && <Pic name="heart" style={heart(6.6, place.w - 7.8 * u, 20 * u, -12)} />}
    </span>
  );
}

/** Little signals: `w` x `h`; `signals`: four or six keys or tiles (tileOf). `states`: { hug: "sent" }. `line`: the caption; `heart`: idle, sent, received, or how far along the thread. */
export function SignalsFace({ w = 158, h = 158, signals = w > h * 1.4 ? SIX : FOUR, states = {}, line, heart = "idle", dark = false, mono = false, off = false }) {
  const p = signalPlaces(w, h, signals.length), { u } = p, bead = onThread(p.thread, HEART_AT[heart] ?? heart), { a, b, sag } = p.thread;
  const size = lineSize([line ?? "", String(line).replace(/^to /, "sent to ")], p.caption.size, p.caption.w);
  return (
    <span className="wg-face wg-signals" data-dark={dark || undefined} data-mono={mono || undefined} data-off={off || undefined} style={{ width: w, height: h, "--wg-u": `${u}px` }}>
      <b className="wg-line" style={{ left: (w - p.caption.w) / 2, width: p.caption.w, top: p.caption.y - size * 0.65, fontSize: size }}>{line}</b>
      <svg className="wg-thread" width={w} height={h} viewBox={`0 0 ${w} ${h}`}><path d={`M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${a.y + sag} ${b.x} ${b.y}`} strokeWidth={1.2 * u} /></svg>
      <Pic name="heart" style={{ left: bead.x - 5.6 * u, top: bead.y - 3 * u, width: 11.2 * u, height: 10.35 * u }} />
      <Bird who="you" p={p} dark={dark} />
      <Bird who="them" p={p} dark={dark} />
      {signals.map(tileOf).map((look, i) => <Tile key={look.id} look={look} place={p.tiles[i]} u={u} state={states[look.id]} dark={dark} />)}
    </span>
  );
}

/** The jar. `total`, `fresh`: what's in it; `pulling`: its lid is off; `out`: how far a note has come out of the small one; `note`: { text, from, paper }; `blank`: words on an empty paper (medium);
 * `calm`: its line is only words, nothing to press. */
export function JarFace({ w = 158, h = 158, total = 6, fresh = 0, pulling = false, note = null, out = 1, blank = "", line, calm = false, dark = false, mono = false }) {
  const medium = w > h * 1.4, p = jarPlaces(w, h, medium), { u, jar } = p, k = jar.h / 174;
  return (
    <span className="wg-face wg-jar" data-dark={dark || undefined} data-mono={mono || undefined} style={{ width: w, height: h, "--wg-u": `${u}px` }}>
      <Pic name="shelf" dark={dark} style={{ left: (w - p.shelf.w) / 2, top: p.shelf.y, width: p.shelf.w, height: p.shelf.h }} />
      {(medium || !note) && <Bird who="you" p={p} dark={dark} />}
      <span className="wg-glass" style={at(jar)} hidden={mono && Boolean(note) && !medium}>
        {pulling && <Pic name="slip" className="wg-slip" style={{ left: 62 * k, top: 14 * k, width: 46 * k, height: 34 * k }} />}
        <JarPicture total={total} fresh={fresh} dark={dark} off={pulling} k={k} />
        {fresh > 0 && !pulling && !mono && <Pic name="tag" dark={dark} style={{ left: 16 * k, top: 51 * k, width: 116 * k, height: 82 * k }} />}
        {fresh > 0 && !pulling && !mono && <span className="wg-count" style={{ left: 82 * k, top: 88 * k, width: 44 * k, height: 38 * k }}><b style={{ fontSize: 13 * u }}>{Math.min(fresh, 99)}</b><small style={{ fontSize: 7.5 * u }}>new</small></span>}
      </span>
      {(note || (medium && blank)) && (
        <span className="wg-note" data-jar={note?.paper ?? "cream"} data-blank={!note || undefined} style={{ ...at(p.note), ...(out < 1 && { opacity: Math.min(1, out * 6), transform: `translateY(${12 * u * (1 - out)}px) scale(${mix(0.3, 1, out)})`, transformOrigin: "50% 0" }) }}>
          {note ? <NoteWords note={note} u={u} medium={medium} /> : <em style={{ fontSize: 15 * u }}>{blank}</em>}
        </span>
      )}
      <Bird who="them" p={note ? { ...p, them: { x: mix(p.them.x, p.themOnNote.x, out), y: mix(p.them.y, p.themOnNote.y, out) } } : p} dark={dark} />
      <b className="wg-line" data-do={calm ? undefined : ""} style={{ left: p.caption.x - p.caption.w / 2, width: p.caption.w, top: p.caption.y - p.caption.size * 0.65, fontSize: p.caption.size }}>{mono && fresh > 0 && !note && !pulling ? `${fresh} new, pull one` : line}</b>
    </span>
  );
}
function JarPicture({ total, fresh, dark, off, k }) {
  const [fill, notes] = jarFill(total), lid = { left: 0, top: 0, width: 132 * k, height: 56 * k };
  if (!globalThis.WIDGET_PICTURES) return <Jar total={notes} fresh={fresh > 0 ? Math.ceil(notes / 3) : 0} />;
  return (
    <>
      <Pic name={`jar-${fill}${fresh > 0 && notes ? "-new" : ""}`} dark={dark} style={{ left: 0, top: 43 * k, width: 132 * k, height: 131 * k }} />
      <Pic name={fresh > 0 || off ? "lid-awake" : "lid-asleep"} dark={dark} style={{ ...lid, transformOrigin: `${22 * k}px ${47 * k}px`, transform: off ? `rotate(-22deg)` : undefined }} />
    </>
  );
}
function NoteWords({ note, u, medium }) {
  const size = noteSize(note.text, medium), lines = noteLines(size);
  return (
    <>
      <span className="wg-text" style={{ fontSize: size * u, WebkitLineClamp: lines, maxHeight: lines * size * NOTE_LINE * u }}>{note.text}</span>
      <span className="wg-from" style={{ fontSize: 13 * u }}>{note.long && <i style={{ fontSize: 10 * u }}>read on</i>}<span>{note.from}</span></span>
    </>
  );
}
