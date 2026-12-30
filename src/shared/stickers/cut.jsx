// What makes a drawing a sticker: a white edge cut along its shape, a soft shadow that is wider under the corner that has come loose,
// and the light on the bent film there. Art for paint.jsx, 100 by 100; the edge is worked out from the drawing itself.
import { cloneElement, Fragment } from "react";
import { Glint, Under } from "../../world/play/games/_solo/charms.jsx";
import { markup } from "../../world/play/games/_solo/paint.jsx";

/** A drawing put in with ids of its own, so the same one can stand twice in a sticker. */
export const Own = ({ id, children }) => ({ svg: markup(children, id) });
/** A line that only counts for the edge (round something that comes as text); and what doesn't count: light, what's inside. */
export const Edge = () => null;
export const In = ({ children }) => children;
/** Without the drawing's own glints: white on the white edge, they'd only take a bite out of its line. */
export const Plain = ({ children }) => children;

const SHAPES = new Set(["path", "circle", "ellipse", "rect"]), INSIDE = new Set(["defs", "clipPath", "mask", "linearGradient", "radialGradient", "text"]);
const WHERE = ["d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "transform"];
const grown = (transform) => { let s = 1; for (const [, k] of (transform ?? "").matchAll(/scale\(\s*(-?[\d.]+)/g)) s *= Math.abs(k); return s; };
const pale = (p) => (p.opacity ?? 1) < 0.55;
/** Every shape of a drawing that has a say in its outline, `by` wider, without a colour of its own. */
function outline(node, by, s = 1, from = {}) {
  if (node == null || typeof node !== "object" || typeof node.svg === "string") return null;
  if (Array.isArray(node)) return node.map((one, i) => <Fragment key={i}>{outline(one, by, s, from)}</Fragment>);
  let { type, props } = node;
  while (type && typeof type === "object" && type.type) type = type.type;
  if (type === Fragment) return outline(props.children, by, s, from);
  if (type === In || type === Under || type === Glint) return null;
  if (type === Edge) return <path {...props} strokeWidth={Math.round(((by * 2) / (s * grown(props.transform))) * 100) / 100} />;
  if (type === Own) return outline(props.children, by, s, from);
  if (typeof type === "function") return outline(type(props), by, s, from);
  if (INSIDE.has(type) || pale(props) || props.clipPath || (type === "circle" && props.r * s < 2.2)) return null; // (what's inside or only a breath)
  const mine = { fill: props.fill ?? from.fill, stroke: props.stroke ?? from.stroke, strokeWidth: props.strokeWidth ?? from.strokeWidth }, k = s * grown(props.transform);
  if (type === "g") return <g transform={props.transform}>{outline(props.children, by, k, mine)}</g>;
  if (!SHAPES.has(type) || (props.strokeOpacity ?? 1) < 0.55 || (mine.fill === "none" && !mine.stroke)) return null;
  const only = {};
  for (const name of WHERE) if (props[name] !== undefined) only[name] = props[name];
  const Shape = type, line = mine.stroke && mine.stroke !== "none" ? Number(mine.strokeWidth ?? 1) : 0;
  return <Shape {...only} fill={mine.fill === "none" ? "none" : undefined} strokeWidth={Math.round((line + (by * 2) / k) * 100) / 100} />;
}
/** Without the shadows a drawing throws on its own ground: a sticker lies flat. */
export function lifted(node, plain = false) {
  if (node == null || typeof node !== "object" || typeof node.svg === "string") return node;
  if (Array.isArray(node)) return node.map((one, i) => <Fragment key={i}>{lifted(one, plain)}</Fragment>);
  const { type, props } = node;
  if (type === Fragment || type === "g") return cloneElement(node, {}, lifted(props.children, plain));
  if (type === Under) return null;
  if (type === Glint) return plain ? null : node;
  if (type === Edge) return node;
  if (type === Own || type === In || type === Plain) return cloneElement(node, {}, lifted(props.children, plain || type === Plain));
  if (typeof type === "function") return lifted(type(props), plain);
  return type === "ellipse" && pale(props) && props.fill && /^#(3a1c30|4c1f3f|23366f|2a1a10|3a1206)$/.test(props.fill) ? null : node;
}

/** `lift`: which corner has come loose, "right" or "left" (always a lower one). */
export function Cut({ children, by = 4.6, lift = "right" }) {
  const art = lifted(children), k = lift === "left" ? -1 : 1, x = lift === "left" ? 92 : 8;
  const Layer = ({ c, o, t }) => <g opacity={o} transform={t} fill={c} stroke={c} strokeLinejoin="round" strokeLinecap="round"><use href="#cut" /></g>;
  return (
    <>
      <defs>
        <g id="cut">{outline(art, by)}</g><g id="wide">{outline(art, by + 0.5)}</g>
        <mask id="film" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120"><g fill="#fff" stroke="#fff" strokeLinejoin="round" strokeLinecap="round"><use href="#cut" /></g></mask>
        <linearGradient id="bend" gradientUnits="userSpaceOnUse" x1={k > 0 ? 50 : 50} y1="50" x2={k > 0 ? 92 : 8} y2="92"><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".52" stopColor="#fff" stopOpacity=".42" /><stop offset=".68" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#7a4a78" stopOpacity=".3" /></linearGradient>
      </defs>
      <Layer c="#5b2a4e" o={0.09} t={`rotate(${k * 3.200} ${x} 10) translate(${k * 1.200} 3)`} /><Layer c="#5b2a4e" o={0.12} t={`rotate(${k * 2} ${x} 10) translate(${k * 0.800} 2)`} /><Layer c="#5b2a4e" o={0.16} t={`rotate(${k * 0.900} ${x} 10) translate(${k * 0.300} 1)`} />
      <g fill="#cdb7cb" stroke="#cdb7cb" strokeLinejoin="round" strokeLinecap="round"><use href="#wide" /></g>
      <Layer c="#fffdfb" />
      {art}
      <rect x="-10" y="-10" width="120" height="120" fill="url(#bend)" mask="url(#film)" />
    </>
  );
}
