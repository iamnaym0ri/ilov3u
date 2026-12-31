// What the page on the canvas belongs to: our sketchbook, open on the cloth. Its fold is at the page's left side with the
// other half going off the screen; at the right the block of pages and the raspberry cover under them; a ribbon hangs out
// below, a small heart at its end. It's one drawing as large as the stage: zoomed in it shows less of the same (`view`),
// so it's never bigger than the screen. The page itself is a canvas over it (Easel.jsx).
import { memo } from "react";

/** `page`: where the page lies on the stage. `room`: the stage. `view`: { z, x, y }, how it's zoomed (lens.js). `name`: for a second one beside it. */
export default memo(function Leaf({ page, room, view, name = "near" }) {
  const [farId, coverId] = [`ezl-far-${name}`, `ezl-cover-${name}`];
  const { x, y, w, h } = page;
  const [r, b] = [x + w, y + h];
  const far = Math.max(x, 0) + 44; // how far the other half goes on to the left
  const block = [[4.5, 5], [3, 3.400], [1.500, 1.800]];
  const at = (n) => Math.round(n * 10) / 10;
  return (
    <svg className="ez-leaf easel__around" data-near={view.z > 1 ? "" : undefined} style={{ width: room.w, height: room.h }} viewBox={[-view.x / view.z, -view.y / view.z, room.w / view.z, room.h / view.z].map(at).join(" ")} aria-hidden="true">
      <defs>
        <linearGradient id={farId} gradientUnits="userSpaceOnUse" x1={x} x2={x - 70} y1="0" y2="0">
          <stop offset="0" stopColor="#8a4a3c" stopOpacity="0.5" /><stop offset="0.09" stopColor="#8a4a3c" stopOpacity="0.24" /><stop offset="0.3" stopColor="#8a4a3c" stopOpacity="0.06" /><stop offset="1" stopColor="#8a4a3c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={coverId} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#cf3e58" /><stop offset="0.05" stopColor="#b92a47" /><stop offset="1" stopColor="#a3203b" /></linearGradient>
      </defs>
      {/* its shadow on the cloth, softer the further out */}
      {[[13, 0.035], [9, 0.05], [5.5, 0.08], [2.500, 0.11]].map(([out, dark]) => (
        <path key={out} d={`M${x - far} ${y}H${r + 7 + out * 0.5}a9 9 0 0 1 9 9V${b + 5 + out}a9 9 0 0 1-9 9H${x - far}Z`} fill="#6b2236" opacity={dark} />
      ))}
      {/* the cover */}
      <path d={`M${x - far} ${y - 7}H${r + 1}a8 8 0 0 1 8 8V${b + 1}a8 8 0 0 1-8 8H${x - far}Z`} fill={`url(#${coverId})`} />
      <path d={`M${x - far} ${y - 6.200}H${r + 1}a7.200 7.200 0 0 1 7.200 7.200V${b}`} fill="none" stroke="#f0909c" strokeWidth="1" opacity="0.75" />
      {/* the ribbon that keeps the place, out from under the pages */}
      <path d={`M${x + 25} ${b}h9l.8 13.500-5.300-3-5.300 3.600Z`} fill="#8f63cf" stroke="#573391" strokeWidth="0.700" strokeLinejoin="round" />
      <path d={`M${x + 26} ${b + 5}h7.500`} stroke="#573391" strokeWidth="3" opacity="0.35" />
      {/* the block of pages */}
      {block.map(([dx, dy], i) => (
        <path key={dx} d={`M${x - far} ${y + 1}H${r + dx - 2}q2 0 2 2V${b + dy - 2.500}q0 2.500-2.500 2.500H${x - far}Z`} fill={i % 2 ? "#fff6ea" : "#f0dcca"} stroke="#b98a74" strokeWidth="0.500" />
      ))}
      {/* the other half, going down into the fold */}
      <path d={`M${x - far} ${y}H${x}V${b}H${x - far}Z`} fill="#fffaf1" />
      <path d={`M${x - far} ${y}H${x}V${b}H${x - far}Z`} fill={`url(#${farId})`} />
    </svg>
  );
});

/** The page's own light: into the fold at its left, up again, and a breath of shade at the far corner. Only on the screen, never in what's kept. */
export function paintFold(ctx, width, height, win, k) {
  ctx.save();
  ctx.setTransform(k, 0, 0, k, -win.x * k, -win.y * k);
  const fold = ctx.createLinearGradient(0, 0, 110, 0);
  for (const [at, dark] of [[0, 0.4], [0.05, 0.22], [0.16, 0.1], [0.42, 0.03], [1, 0]]) fold.addColorStop(at, `rgba(138,74,60,${dark})`);
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, 110, height / k + win.y + 2);
  // The thread it's sewn with, in the fold.
  ctx.strokeStyle = "#c2243f";
  ctx.lineWidth = 3.600;
  ctx.lineCap = "round";
  for (const [from, to] of [[0.06, 0.13], [0.16, 0.23], [0.77, 0.84], [0.87, 0.94]]) {
    ctx.beginPath();
    ctx.moveTo(3, from * 1000);
    ctx.lineTo(3, to * 1000);
    ctx.stroke();
  }
  ctx.restore();
}
