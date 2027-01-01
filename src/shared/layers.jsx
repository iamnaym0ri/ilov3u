// A drawing whose parts move, laid out in sheets (round 13). What moves inside an <svg> has to be drawn anew by the page on every frame, on an
// iPhone the whole of it. A box that only moves (transform, opacity) is moved by the screen itself and costs the page nothing. So the
// drawing is taken apart where it moves: each moving part becomes a box with the same name, the same pivot and the same place in the order, and what
// is still between two of them stays together on one small <svg>. Styles and scripts find everything under its own name, as before.
//
// Asked of a drawing: it moves its parts by class, with `transform` and `opacity` only; pivots in its own units (transform-box:
// view-box); no mask or clip round a moving part; no rule that counts on `>` or `+` between a moving part and a still one.
import { matrixOf } from "./matrix.js";
import "./layers.css";

// What a <g> hands down to what's in it, when it isn't a <g> any more.
const HANDED = ["fill", "fillRule", "fillOpacity", "stroke", "strokeWidth", "strokeLinecap", "strokeLinejoin", "strokeOpacity", "strokeDasharray", "paintOrder", "color"];
const names = (one) => String(one.props.className ?? "").split(/\s+/);

/** Every component written out into what it draws, every list and fragment into its things. (Hooks in them, a useId for a gradient, count as the caller's own.) */
function flat(node, out = []) {
  if (node == null || typeof node === "boolean") return out;
  if (Array.isArray(node)) return node.forEach((one) => flat(one, out)), out;
  let { type } = node;
  while (typeof type === "object" && type?.type) type = type.type; // (memo)
  if (typeof type === "function") return flat(type(node.props), out);
  if (typeof type === "symbol") return flat(node.props.children, out); // (a fragment)
  out.push({ type, props: node.props });
  return out;
}

/**
 * `node`: the drawing (what is in its <svg>); `moves`: the names of its moving parts (a Set), and whatever has `data-p`;
 * `whole`: names that stay one drawing, whatever is in them; `round`: circles that turn round their own middle; `box`: its viewBox. Returns what goes into a `.lay`.
 */
export function laid(node, { moves, whole = null, round = null, box }) {
  const own = (one) => one.props["data-p"] !== undefined || names(one).some((name) => moves.has(name));
  const seal = (one) => whole && names(one).some((name) => whole.has(name));
  const alive = (one) => {
    if (typeof one !== "object" || seal(one)) return false;
    return own(one) || (one.type === "g" && one.kids.some(alive));
  };
  const read = (list) =>
    flat(list).map((one) => {
      if (one.type !== "g") return one;
      return { ...one, kids: read(one.props.children) };
    });
  // (Back into elements: a still part is drawn as it was written.)
  const drawn = (one, key) => {
    const { type: Type } = one;
    const { children, ...props } = one.props;
    return <Type key={key} {...props}>{one.kids ? one.kids.map(drawn) : children}</Type>;
  };
  const sheet = (list, paint, key) => (
    <svg key={key} className="lay__s" viewBox={box} aria-hidden="true" focusable="false" {...paint}>
      {list.map(drawn)}
    </svg>
  );
  const lay = (list, paint) => {
    const out = [];
    let still = [];
    const put = () => still.length && (out.push(sheet(still, paint, out.length)), (still = []));
    for (const one of list) {
      if (!alive(one)) {
        still.push(one);
        continue;
      }
      put();
      const { className = "", style, transform, opacity, children: _, ...rest } = one.props;
      const at = transform && matrixOf(transform);
      const look = { ...(at && { transform: `matrix(${at.map((n) => +n.toFixed(5)).join(",")})`, transformOrigin: "0 0" }), ...(opacity != null && { opacity }), ...style };
      const kept = Object.fromEntries(Object.entries(rest).filter(([name]) => /^(data-|aria-)/.test(name)));
      let inside;
      if (one.type === "g") {
        const more = Object.fromEntries(HANDED.filter((name) => rest[name] != null).map((name) => [name, rest[name]]));
        inside = lay(one.kids, { ...paint, ...more });
      } else {
        if (round && names(one).some((name) => round.has(name))) look.transformOrigin = `${rest.cx}px ${rest.cy}px`;
        const bare = Object.fromEntries(Object.entries(rest).filter(([name]) => !/^data-/.test(name)));
        inside = sheet([{ type: one.type, props: bare }], paint, 0);
      }
      out.push(
        <span key={out.length} className={`lay__p ${className}`.trim()} style={look} {...kept}>
          {inside}
        </span>,
      );
    }
    put();
    return out;
  };
  return lay(read(node), {});
}
