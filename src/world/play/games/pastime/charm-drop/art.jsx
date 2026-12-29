// Charm drop's charms: each falling piece is a string of one kind of charm, drawn for this app. The same
// flat little shapes paint the jar (as cached sprites) and the "next" pictures (SVG).
import { PIECES, cellsOf } from "./engine.js";

/** `fill`, a lighter `top`, the `edge` (its lower lip and outline) and a `motif` in a 20 × 20 box. */
export const CHARM_LOOKS = {
  ribbon: { fill: "#f283a8", top: "#fab3c8", edge: "#9b2c54", motif: "M8.300 8.200C6 4.500 2.300 3.600 1.800 6c-.4 2.200-.4 5.800 0 8 .5 2.400 4.200 1.500 6.500-2.200 1 .8 2.400.8 3.400 0 2.300 3.700 6 4.600 6.500 2.200.4-2.200.4-5.800 0-8-.5-2.400-4.200-1.500-6.500 2.200-1-.8-2.400-.8-3.400 0Z" },
  moon: { fill: "#6f9cf0", top: "#a5c3fa", edge: "#2f4f9f", motif: "M12.200 2.200C6.500 1.800 1.800 5.800 1.800 10.700c0 4.500 3.700 7.700 8.200 7.700 3.400 0 6.300-1.900 7.600-4.700-5 1.200-9.300-2-9.100-6.500.1-2 1.300-4 3.700-5Z" },
  star: { fill: "#fbc53d", top: "#ffe08c", edge: "#93600b", motif: "M10 1.700c.7 0 1.100.5 1.500 1.300l1.400 3.200 3.500.4c1.800.2 2.400 1.500 1.100 2.700l-2.600 2.400.7 3.500c.3 1.800-.8 2.600-2.300 1.700L10 15.100l-3.300 1.800c-1.500.9-2.600.1-2.300-1.700l.7-3.500-2.600-2.400C1.200 8.100 1.800 6.800 3.600 6.600l3.500-.4L8.500 3c.4-.8.800-1.300 1.500-1.300Z" },
  locket: { fill: "#ee5570", top: "#f98fa0", edge: "#8a1533", motif: "M10 17.500C4.200 13.700 1.900 10.600 1.900 7.300c0-2.700 1.900-4.500 4.200-4.500 1.700 0 3.200.9 3.900 2.500.7-1.600 2.200-2.500 3.900-2.500 2.300 0 4.200 1.800 4.200 4.500 0 3.300-2.300 6.400-8.100 10.200Z" },
  leaf: { fill: "#71c27f", top: "#a8e0a9", edge: "#23633f", motif: "M2.500 17.500C1.500 8.500 6.500 2.300 17.700 2.300c.4 9.700-4.200 15.200-11.500 14.100l3.300-6.200-5.300 6.100c-.5.500-1.100.900-1.700 1.200Z" },
  crown: { fill: "#a583e6", top: "#cbb5f7", edge: "#523390", motif: "M3.600 16.300 1.900 7c-.2-1.200.8-1.700 1.700-1l3.200 2.800 2.300-4.900c.4-.8 1.400-.8 1.800 0l2.300 4.900L16.400 6c.9-.7 1.900-.2 1.700 1l-1.700 9.300Z" },
  petal: { fill: "#f8954a", top: "#fdc08c", edge: "#8f4210", motif: "M10 1.800c2.300 0 3.700 1.700 3.300 3.900 2-1 4.100-.1 4.800 2 .7 2.100-.5 4-2.700 4.300 1.500 1.600 1.300 3.900-.5 5.200-1.800 1.300-4 .8-4.900-1.200-.9 2-3.100 2.500-4.900 1.200-1.800-1.300-2-3.600-.5-5.200C2.400 11.700 1.200 9.800 1.900 7.700c.7-2.100 2.800-3 4.800-2C6.300 3.500 7.700 1.800 10 1.800Z" },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** One charm per kind, painted once at the board's size. */
export function makeSprites(cell, dpr) {
  const sprites = {};
  for (const [type, look] of Object.entries(CHARM_LOOKS)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.ceil(cell * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const inset = Math.max(0.6, cell * 0.03), size = cell - inset * 2, r = size * 0.27, line = Math.max(1.1, cell * 0.055);
    // The outline and its lower lip, the face, a light along the top, the charm on it.
    ctx.fillStyle = look.edge;
    roundRect(ctx, inset, inset, size, size, r);
    ctx.fill();
    ctx.fillStyle = look.fill;
    roundRect(ctx, inset + line, inset + line, size - line * 2, size - line * 2 - cell * 0.07, r - line * 0.7);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = look.top;
    ctx.fillRect(0, 0, cell, inset + line + cell * 0.11);
    ctx.restore();
    const scale = (size * 0.56) / 20;
    ctx.translate(cell / 2 - 10 * scale, cell / 2 - 10 * scale + cell * 0.005);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fffaf5";
    ctx.fill(new Path2D(look.motif));
    sprites[type] = canvas;
  }
  return sprites;
}

export function drawCell(ctx, sprites, type, x, y, cell) {
  const sprite = sprites?.[type];
  if (sprite) ctx.drawImage(sprite, x, y, cell, cell);
}

/** A small picture of a whole piece, for "next" and "keep". */
export function CharmCell({ type, size = 14 }) {
  const look = CHARM_LOOKS[type];
  const cells = cellsOf({ type, x: 0, y: 0, dir: 0 });
  const xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const w = Math.max(...xs) - minX + 1, h = Math.max(...ys) - minY + 1;
  return (
    <svg className="drop-piece" viewBox={`0 0 ${w * 20} ${h * 20}`} width={w * size} height={h * size} aria-label={`${type} charm`} role="img">
      {cells.map(([x, y], i) => (
        <g key={i} transform={`translate(${(x - minX) * 20} ${(y - minY) * 20})`}>
          <Bead look={look} />
        </g>
      ))}
    </svg>
  );
}

const Bead = ({ look }) => (
  <>
    <rect x=".6" y=".6" width="18.800" height="18.800" rx="5.200" fill={look.edge} />
    <rect x="1.800" y="1.800" width="16.400" height="15" rx="4.200" fill={look.fill} />
    <path d="M1.800 4.200A4.200 4.200 0 0 1 6 1.800H14A4.200 4.200 0 0 1 18.200 4.200Z" fill={look.top} />
    <path d={look.motif} transform="translate(4.600 4.200) scale(.54)" fill="#fffaf5" />
  </>
);

export function CharmDropIcon() {
  const rows = [[14, 45, "crown"], [23, 45, "crown"], [32, 45, "star"], [41, 45, "star"], [14, 36, "leaf"], [32, 36, "star"], [23, 9, "locket"], [32, 9, "locket"], [23, 18, "locket"], [32, 18, "locket"]];
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round">
      <path d="M11 17H53V48C53 54.500 48.500 58 43 58H21C15.500 58 11 54.500 11 48Z" fill="#edf3ff" stroke="#4d63a8" strokeWidth="2.600" />
      {rows.map(([x, y, type]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(.45)`}>
          <Bead look={CHARM_LOOKS[type]} />
        </g>
      ))}
      <path d="M8 14.500H18M46 14.500H56" stroke="#4d63a8" strokeWidth="4.600" strokeLinecap="round" />
    </svg>
  );
}

export const PIECE_NAMES = Object.keys(PIECES);
