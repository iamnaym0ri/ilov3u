// boop the cats: kittens drawn to match the site's calico kitten (src/shared/Kitten.jsx), peeking
// out of cardboard boxes. Every face is drawn here, in the sticker line style.
import { INK, line, shape } from "../_kit/sprites.js";

const W = 112;
const H = 88;

const EYES = {
  open: (c) =>
    `<ellipse cx="43" cy="51" rx="4.6" ry="5.8" fill="${c.iris ?? INK}" ${c.iris ? line(1.4) : ""}/>
     <ellipse cx="69" cy="51" rx="4.6" ry="5.8" fill="${c.iris ?? INK}" ${c.iris ? line(1.4) : ""}/>
     ${c.iris ? `<ellipse cx="43" cy="51.5" rx="1.8" ry="4" fill="${INK}"/><ellipse cx="69" cy="51.5" rx="1.8" ry="4" fill="${INK}"/>` : ""}
     <circle cx="44.8" cy="48.6" r="1.8" fill="#fff"/><circle cx="70.8" cy="48.6" r="1.8" fill="#fff"/>`,
  wow: (c) =>
    `<circle cx="43" cy="51" r="6.2" fill="${c.iris ?? INK}" ${line(1.4)}/><circle cx="69" cy="51" r="6.2" fill="${c.iris ?? INK}" ${line(1.4)}/>
     <circle cx="43" cy="51.5" r="2.6" fill="${INK}"/><circle cx="69" cy="51.5" r="2.6" fill="${INK}"/>
     <circle cx="45" cy="48.4" r="2" fill="#fff"/><circle cx="71" cy="48.4" r="2" fill="#fff"/>`,
  happy: (c) => `<path d="M37.5 53q5.5-7.5 11 0M63.5 53q5.5-7.5 11 0" fill="none" stroke="${c.lines ?? INK}" stroke-width="3" stroke-linecap="round"/>`,
  closed: (c) => `<path d="M37.5 51q5.5 5 11 0M63.5 51q5.5 5 11 0" fill="none" stroke="${c.lines ?? INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  // booped, right on the nose
  squeeze: (c) => `<path d="M38 45.5l9.500 5.500-9.500 5M74 45.5l-9.500 5.500 9.500 5" fill="none" stroke="${c.lines ?? INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`.replaceAll(".500", ".5"),
  grumpy: (c) =>
    `<path d="M37 52.5h11.5M63.5 52.5H75" stroke="${c.lines ?? INK}" stroke-width="2.8" stroke-linecap="round"/>
     <path d="M36.5 44.5l11 3.2M75.5 44.5l-11 3.2" stroke="${c.lines ?? INK}" stroke-width="2.4" stroke-linecap="round"/>`,
};

const MOUTHS = {
  smile: (c) => `<path d="M56 60.5c-.8 2.8-4 3.4-6.2 1.8M56 60.5c.8 2.8 4 3.4 6.2 1.8" fill="none" stroke="${c.lines ?? INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  open: () => `<path d="M50.5 61q5.5 9 11 0z" fill="#d7385a" ${line(1.8)}/>`,
  o: () => `<ellipse cx="56" cy="63.5" rx="2.8" ry="3.4" fill="#d7385a" ${line(1.5)}/>`,
  grumpy: (c) => `<path d="M51.5 64.5q4.5-3.5 9 0" fill="none" stroke="${c.lines ?? INK}" stroke-width="1.9" stroke-linecap="round"/>`,
};

const COATS = {
  calico: {
    fur: "#fffaf4",
    ear: "#f7a9b4",
    patches: `<path d="M16 34c10-10 28-9 31 4 3 10-7 15-19 15S10 45 16 34z" fill="#f1a46c"/>
              <path d="M66 25c9-4 22-1 25 9 2 7-6 10-14 8s-17-13-11-17z" fill="#4b3540"/>`,
  },
  grey: {
    fur: "#d3cfdf",
    ear: "#f7a9b4",
    patches: `<path d="M47 23l2.4 9M56 21.5v10M65 23l-2.4 9M20 47l8 1.4M19 54l8-.2M92 47l-8 1.4M93 54l-8-.2" stroke="#9a8fb0" stroke-width="3.4" stroke-linecap="round"/>`,
  },
  black: {
    fur: "#4b3540",
    ear: "#e98a9b",
    iris: "#ffe28a",
    lines: "#fff1ee",
    patches: `<path d="M44 74q12 6 24 0" fill="none" stroke="#6a4d5a" stroke-width="3" stroke-linecap="round"/>`,
    extra: `<path d="M84 18c-6-7-15-6-14 0s9 5 14 0zm0 0c6-7 15-6 14 0s-9 5-14 0z" fill="#d7385a" ${line(1.8)}/><circle cx="84" cy="18" r="3" fill="#ffd9de" ${line(1.5)}/>`,
  },
  chonk: {
    fur: "#f6bd85",
    ear: "#f7a9b4",
    wide: true,
    patches: `<path d="M40 66c4-7 28-7 32 0 2 6-8 11-16 11s-18-5-16-11z" fill="#fff4e6"/>
              <path d="M46 22l2.4 8M56 20.5v9M66 22l-2.4 8" stroke="#e39253" stroke-width="3.4" stroke-linecap="round"/>`,
  },
  sleepy: {
    fur: "#f3e9fa",
    ear: "#e3c9f5",
    patches: `<path d="M24 35c6-6 14-6 16 1" fill="none" stroke="#d8c3ea" stroke-width="3" stroke-linecap="round"/>`,
    extra: `<path d="M70 20c4-12 20-17 30-6l-4 8z" fill="#a98be0" ${line(2)}/><path d="M69 22c9-4 19-3 27 0" fill="none" ${line(2)}/>
            <circle cx="101" cy="13" r="4.4" fill="#fff" ${line(1.8)}/>`,
  },
};

function catFace(coat, eyes, mouth, { blush = 0.6 } = {}) {
  const c = COATS[coat];
  const wide = c.wide ? `transform="translate(56 50) scale(1.12 1) translate(-56 -50)"` : "";
  const ears = `<path d="M27 38L30 8l23 18z" fill="${c.fur}" ${line()}/><path d="M85 38L82 8 59 26z" fill="${c.fur}" ${line()}/>
                <path d="M32.5 31l1.6-15 11 8.5z" fill="${c.ear}"/><path d="M79.5 31l-1.6-15-11 8.5z" fill="${c.ear}"/>`;
  return `<defs><clipPath id="head"><ellipse cx="56" cy="51" rx="36" ry="30"/></clipPath></defs>
    <g ${wide}>
      ${ears}
      <ellipse cx="56" cy="51" rx="36" ry="30" fill="${c.fur}"/>
      <g clip-path="url(#head)">${c.patches}</g>
      <ellipse cx="56" cy="51" rx="36" ry="30" fill="none" ${line()}/>
    </g>
    ${c.extra ?? ""}
    ${EYES[eyes](c)}
    <path d="M53.6 57.4h4.8L56 59.8z" fill="#d7385a" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
    ${MOUTHS[mouth](c)}
    <ellipse cx="34" cy="61" rx="5" ry="2.9" fill="#f08c9c" opacity="${blush}"/>
    <ellipse cx="78" cy="61" rx="5" ry="2.9" fill="#f08c9c" opacity="${blush}"/>
    <path d="M14 56l9 1.6M14 62.5l9-1M98 56l-9 1.6M98 62.5l-9-1" stroke="${c.lines ?? INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
}

function paws(coat) {
  const fur = COATS[coat].fur;
  const toe = COATS[coat].lines ?? INK;
  return `<ellipse cx="34" cy="12" rx="11.5" ry="8" fill="${fur}" ${line(2.2)}/><ellipse cx="78" cy="12" rx="11.5" ry="8" fill="${fur}" ${line(2.2)}/>
    <path d="M30 7.5v5M34 6.5v6M38 7.5v5M74 7.5v5M78 6.5v6M82 7.5v5" stroke="${toe}" stroke-width="1.3" stroke-linecap="round"/>`;
}

// What's stamped on the boxes, so the nine aren't one box nine times.
const PRINTS = [
  `<path d="M66 82c-14-10-18-17-15-24 3-6.5 12-6.2 15 .5 3-6.7 12-7 15-.5 3 7-1 14-15 24z"/>`,
  `<path d="M66 60c7 0 14 8 14 14.5S73 81 66 81s-14 0-14-6.5S59 60 66 60zM49 55c3.5-.5 6.5 2.5 6.8 6.5s-2 7-5.3 6.8-5.8-3-6-6.8 1.5-6 4.5-6.5zM83 55c-3.5-.5-6.5 2.5-6.8 6.5s2 7 5.3 6.8 5.8-3 6-6.8-1.5-6-4.5-6.5zM60 44.5c3.5 0 5.5 3 5.2 6.8s-2.4 6.5-5.4 6.2-5-3.2-4.8-7 1.5-6 5-6zM72 44.5c-3.5 0-5.5 3-5.2 6.8s2.4 6.5 5.4 6.2 5-3.2 4.8-7-1.5-6-5-6z"/>`,
  `<path d="M44 67c7-11 24-14 35-4l9-7c1.5 6 1.5 15 0 22l-9-7c-11 9.5-28 7-35-4z"/>`,
  `<path d="M66 45l6 12.5 13.5 1.8-9.9 9.4 2.5 13.5L66 75.6l-12.1 6.6 2.5-13.5-9.9-9.4L60 57.5z"/>`,
];
// Three kinds of cardboard: [front, its shade, its side, the print, the flaps, the inside].
const CARDS = [
  ["#ecc692", "#dcae75", "#e0b47e", "#c98f5a", "#f4d8ae", "#8f6345"],
  ["#d9caef", "#c4b1e2", "#cbb9e7", "#a68cd0", "#e9def7", "#766091"],
  ["#f6c9c2", "#e9aea8", "#eeb9b2", "#d3827f", "#fbdfd9", "#96565a"],
];
const boxFront = (print, [front, shade, side, ink]) => `
  <path d="M10 6h112v144H10z" fill="${front}"/>
  <path d="M10 6h112v14C84 26 48 26 10 20z" fill="${shade}"/>
  <path d="M104 6h18v144h-18z" fill="${side}"/>
  <g fill="${ink}">${print}</g>
  <path d="M20 102h26M20 111h16" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
  <path d="M10 150V6h112v144" fill="none" ${line(2.6)}/>`;
const boxBack = ([, , , ink, flap, inside]) => `
  <path d="M12 40V20q0-4 4-4h100q4 0 4 4v20z" fill="${inside}" ${line(2.4)}/>
  <path d="M13.5 19L1.5 5.5c-.8-1.5 0-3 1.8-3h29.5L41 19z" fill="${flap}" ${line(2.2)}/>
  <path d="M118.5 19l12-13.5c.8-1.5 0-3-1.8-3H99.2L91 19z" fill="${flap}" ${line(2.2)}/>
  <path d="M14 18L8 10M118 18l6-8" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
/** Box number `i`: which card, which print. */
export const boxLook = (i) => ({ card: (i + Math.floor(i / 3)) % 3, print: (i * 3 + Math.floor(i / 3)) % 4 });

export const SPRITES = {
  "calico.open": [catFace("calico", "open", "smile"), W, H],
  "calico.happy": [catFace("calico", "happy", "open", { blush: 0.95 }), W, H],
  "grey.open": [catFace("grey", "open", "smile"), W, H],
  "grey.happy": [catFace("grey", "happy", "open", { blush: 0.95 }), W, H],
  "black.open": [catFace("black", "open", "smile"), W, H],
  "black.happy": [catFace("black", "happy", "open", { blush: 0.95 }), W, H],
  "chonk.open": [catFace("chonk", "open", "smile"), W, H],
  "chonk.wow": [catFace("chonk", "wow", "o", { blush: 0.8 }), W, H],
  "chonk.happy": [catFace("chonk", "happy", "open", { blush: 0.95 }), W, H],
  "sleepy.open": [catFace("sleepy", "closed", "smile", { blush: 0.45 }), W, H],
  "sleepy.grumpy": [catFace("sleepy", "grumpy", "grumpy", { blush: 0.3 }), W, H],
  // Hit on the nose, and the blink in between.
  ...Object.fromEntries(["calico", "grey", "black", "chonk"].flatMap((coat) => [
    [`${coat}.squeeze`, [catFace(coat, "squeeze", "o", { blush: 1 }), W, H]],
    [`${coat}.blink`, [catFace(coat, "closed", "smile"), W, H]],
  ])),
  "calico.paws": [paws("calico"), W, 24],
  "grey.paws": [paws("grey"), W, 24],
  "black.paws": [paws("black"), W, 24],
  "chonk.paws": [paws("chonk"), W, 24],
  "sleepy.paws": [paws("sleepy"), W, 24],
  // A box is taller than it ever shows: the shelf's edge covers its foot.
  ...Object.fromEntries(CARDS.map((card, c) => [`boxBack${c}`, [boxBack(card), 132, 40]])),
  ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`boxFront${i}`, [boxFront(PRINTS[boxLook(i).print], CARDS[boxLook(i).card]), 132, 150]])),
  heart: [
    `<path d="M14 25C4 18 2 11.7 4 7.6 6 3.2 11.5 2.8 14 7c2.5-4.2 8-3.8 10 .6 2 4.1 0 10.4-10 17.4z" fill="#d7385a" ${line(1.9)}/>
     <path d="M7.6 10q.8-2.3 3.2-2.3" fill="none" stroke="#ffc9d3" stroke-width="2.2" stroke-linecap="round"/>`,
    28, 27,
  ],
  sparkle: [`<path d="M10 1l2.2 6.8L19 10l-6.8 2.2L10 19l-2.2-6.8L1 10l6.8-2.2z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.2" stroke-linejoin="round"/>`, 20, 20],
  puff: [`<path d="M3 11C1 8 3 4 7 4c1-3 6-3 8 0 4 0 5 4 3 7-2 4-13 4-15 0z" fill="#fffaf4" stroke="#d9b48f" stroke-width="1.5"/>`, 20, 16],
};

export const SOUNDS = {
  boop: [0.9, 0, 520, 0, 0.03, 0.12, 0, 1.5, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.02],
  nudge: [0.8, 0, 260, 0, 0.04, 0.14, 1, 1.2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.02],
  pop: [0.25, 0, 900, 0, 0.01, 0.05, 0, 1, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0.5],
  grumble: [0.9, 0.05, 180, 0.02, 0.12, 0.2, 1, 1.4, -2, 0, 0, 0, 0, 0.1, 6, 0, 0, 0.7],
  over: [0.8, 0, 523, 0.01, 0.1, 0.4, 1, 1, 0, 0, 262, 0.12, 0, 0, 0, 0, 0.12, 0.6],
};

const LOOK = {
  light: { wall: ["#dcefe3", "#f0f4ea", "#fff3e6"], stripe: "rgba(255, 255, 255, 0.42)", plank: "#dba877", lit: "#efc596", under: "#b98256", shade: "rgba(120, 70, 40, 0.13)", line: "#7d5439", floor: "#e6bd90" },
  dark: { wall: ["#26322f", "#2f3130", "#3a2a2e"], stripe: "rgba(255, 255, 255, 0.03)", plank: "#6d4c3a", lit: "#85604a", under: "#4a3227", shade: "rgba(0, 0, 0, 0.22)", line: "#2b1a13", floor: "#4f3a30" },
};
export const PLANK = 18;

/** The wall behind the shelves, with each box's shade on it, and the two uprights that carry them. `shelves`: the y of each plank. */
export const POST = 7;
export function paintWall(shelves, boxes) {
  return (ctx, width, height, { top, bottom, dark }) => {
    const c = LOOK[dark ? "dark" : "light"];
    const wall = ctx.createLinearGradient(0, -top, 0, height + bottom);
    c.wall.forEach((colour, i) => wall.addColorStop(i / 2, colour));
    ctx.fillStyle = wall;
    ctx.fillRect(0, -top, width, top + height + bottom);
    ctx.fillStyle = c.stripe;
    const wide = width / 9;
    for (let i = 0; i < 9; i += 2) ctx.fillRect(i * wide, -top, wide, top + height + bottom);
    // under each plank, a soft band of its shade
    ctx.fillStyle = c.shade;
    for (const y of shelves) ctx.fillRect(0, y + PLANK, width, 9);
    // each box's shade, down to the right of it: the light comes from above left
    for (const box of boxes) {
      const wide = 58 * box.scale;
      ctx.beginPath();
      ctx.moveTo(box.x + wide - 4, box.rim + 6);
      ctx.lineTo(box.x + wide + 11, box.rim + 20);
      ctx.lineTo(box.x + wide + 11, box.foot);
      ctx.lineTo(box.x + wide - 4, box.foot);
      ctx.fill();
    }
    ctx.fillStyle = c.floor;
    const last = shelves[shelves.length - 1] + PLANK;
    ctx.fillRect(0, last + 9, width, height + bottom - last);
    shape(ctx, `M0 ${last + 9.5}H${width}`, null, c.line, 1.6);
    for (const x of [0, width - POST]) {
      ctx.fillStyle = c.plank;
      ctx.fillRect(x, 0, POST, last + 26);
      ctx.fillStyle = x ? c.under : c.lit;
      ctx.fillRect(x ? x + 4 : x, 0, 3, last + 26);
      shape(ctx, `M${x ? x : x + POST} 0V${last + 26}M${x} 1H${x + POST}`, null, c.line, 2);
    }
  };
}

/** One plank of the shelf, the whole width. */
export function paintPlank(ctx, width, height, dark) {
  const c = LOOK[dark ? "dark" : "light"];
  ctx.fillStyle = c.plank;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = c.lit;
  ctx.fillRect(0, 0, width, 6);
  ctx.fillStyle = c.under;
  ctx.fillRect(0, height - 4, width, 4);
  shape(ctx, `M${width * 0.08} 11H${width * 0.2}M${width * 0.52} 11.5H${width * 0.7}`, null, c.under, 1.5);
  shape(ctx, `M0 1H${width}M0 ${height - 0.8}H${width}`, null, c.line, 2);
}
