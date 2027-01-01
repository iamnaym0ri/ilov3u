// A drawing's `transform` as one matrix (shared/layers.jsx). Pure: no DOM.
const RAD = Math.PI / 180;
/** `translate(4 5) rotate(-12) scale(.9)` as one matrix; null when it's nothing we know. Pure. */
export function matrixOf(text) {
  let [a, b, c, d, e, f] = [1, 0, 0, 1, 0, 0];
  const times = (A, B, C, D, E, F) => ([a, b, c, d, e, f] = [a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f]);
  const rest = String(text).replace(/(\w+)\s*\(([^)]*)\)/g, (_, what, list) => {
    const [x = 0, y, z = 0] = list.trim().split(/[\s,]+|(?<=\d)(?=-)/).map(Number);
    if (what === "translate") times(1, 0, 0, 1, x, y ?? 0);
    else if (what === "scale") times(x, 0, 0, y ?? x, 0, 0);
    else if (what === "rotate") {
      const [cos, sin] = [Math.cos(x * RAD), Math.sin(x * RAD)];
      if (y != null) times(1, 0, 0, 1, y, z);
      times(cos, sin, -sin, cos, 0, 0);
      if (y != null) times(1, 0, 0, 1, -y, -z);
    } else if (what === "skewX") times(1, 0, Math.tan(x * RAD), 1, 0, 0);
    else if (what === "matrix") times(...list.trim().split(/[\s,]+/).map(Number));
    else return "?";
    return "";
  });
  return rest.trim() ? null : [a, b, c, d, e, f];
}
