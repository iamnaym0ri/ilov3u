// The things on the first-run stage (stage.js): real things in their materials (the palette's mat-*
// tokens, journey.css), drawn flat with one line round them, the way the slideshow draws its own.
// Each is a still picture, some in pieces that move on their own (`data-piece`). Sizes are in points;
// a thing stands on the middle of its bottom edge unless `foot` says where.
import { smallLtSvg, smallThreeSvg } from "../../../shared/logo/art.js";

const svg = (w, h, inner, extra = "") => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"${extra}>${inner}</svg>`;
/** A piece that moves by itself: its own layer over the whole thing, turning about `at` (in %). */
const piece = (name, inner, at = "50% 50%") => `<i class="jy-piece" data-piece="${name}" style="transform-origin:${at}">${inner}</i>`;
const line = (colour, width = 1.8) => `stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

/** The heart every screen shares (the slideshow's own outline), around 0,0 and 20 wide. */
export const HEART = "M0 9C-7 4-10 0-10-4-10-7.5-7.5-10-4.6-10-2.6-10-1-8.9 0-7.3 1-8.9 2.6-10 4.6-10 7.5-10 10-7.5 10-4 10 0 7 4 0 9Z";
const heartAt = (x, y, s, fill = "var(--jy-ruby)", extra = "") => `<path d="${HEART}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}" ${extra}/>`;
const shinyHeart = (x, y, s) => heartAt(x, y, s) + `<path d="M-6.6-4.2c.2-1.7 1.1-2.6 2.4-2.8" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#fffbf9" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;

// ---------- sign-in: a little world for two ----------
const flower = (angle, petal) =>
  `<g transform="rotate(${angle} 90 90)"><path d="M90 14V3" ${line("var(--jy-leaf-line)", 2)}/><g transform="translate(90 1)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-3.6" r="2.9" transform="rotate(${a})" fill="${petal}"/>`).join("")}<circle r="2" fill="var(--jy-gold)"/></g></g>`;
const tree = (angle) =>
  `<g transform="rotate(${angle} 90 90)"><path d="M90 14V4" ${line("var(--jy-kraft-line)", 2.6)}/><circle cx="90" cy="-5" r="10" fill="var(--jy-leaf)" ${line("var(--jy-leaf-line)", 1.4)}/><path d="${HEART}" transform="translate(93 -5) scale(.28)" fill="var(--jy-ruby)"/></g>`;
const house = (angle) =>
  `<g transform="rotate(${angle} 90 90)"><path d="M79 13V-3h22V13Z" fill="var(--jy-cream)" ${line("var(--jy-cream-line)", 1.4)}/><path d="M75.5-2 90-14 104.5-2Z" fill="var(--jy-ruby)" ${line("var(--jy-ruby-line)", 1.4)}/><path d="M86.5 13V6.5a3.5 3.5 0 0 1 7 0V13Z" fill="var(--jy-satin)"/></g>`;
const globe = svg(
  180,
  180,
  `<circle cx="90" cy="90" r="77" fill="var(--jy-globe)" ${line("var(--jy-globe-line)", 2)}/>` +
    `<path d="M38 64c8-14 24-22 36-19s10 12 2 18-9 13-19 15-25 0-19-14Z" fill="var(--jy-globe-land)"/>` +
    heartAt(118, 92, 2.1, "var(--jy-globe-land)") +
    `<path d="M62 122c9-6 24-4 28 4s-3 18-14 20-26-16-14-24Z" fill="var(--jy-globe-land)"/><path d="M106 32c8-4 22 4 26 12s-6 9-13 5-20-13-13-17Z" fill="var(--jy-globe-land)"/>` +
    `<path d="M27 76A66 66 0 0 1 62 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="var(--jy-shine)"/>` +
    flower(58, "var(--jy-satin)") + tree(96) + flower(128, "#fff") + house(172) + flower(212, "var(--jy-satin)") + tree(252) + flower(296, "#fff"),
);

// ---------- age: a birthday cake, a candle for each figure ----------
const CANDLES = [35, 50, 65, 80];
const cake =
  svg(
    116,
    104,
    `<path d="M50 92h16l4 9H46Z" fill="var(--jy-white)" ${line("var(--jy-edge)")}/><rect x="6" y="85" width="104" height="8" rx="4" fill="var(--jy-white)" ${line("var(--jy-edge)")}/>` +
      `<path d="M17 52h82v33H17Z" fill="var(--jy-cream)" ${line("var(--jy-cream-line)")}/><path d="M17 68h82" stroke="var(--jy-satin-line)" stroke-width="3.5" opacity=".5"/>` +
      `<path d="M14 52c0-7 4-10 10-10h68c6 0 10 3 10 10v5c0 5-7 5-7 0 0-3-5-3-5 0v7c0 6-9 6-9 0v-6c0-3-5-3-5 0v2c0 5-8 5-8 0v-1c0-3-5-3-5 0v8c0 6-9 6-9 0v-8c0-3-5-3-5 0v1c0 5-8 5-8 0v-1c0-3-5-3-5 0v4c0 6-9 6-9 0v-6c0-3-6-2-6-2s-4 0-4-3Z" transform="translate(-1 0)" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/>` +
      CANDLES.map((x, i) => `<path d="M${x - 2.6} 43V25h5.2v18Z" fill="${i % 2 ? "var(--jy-satin)" : "var(--jy-white)"}" ${line("var(--jy-satin-line)", 1.3)}/><path d="M${x} 25v-3.5" ${line("var(--jy-plum)", 1.3)}/>`).join(""),
  ) +
  CANDLES.map((x, i) =>
    piece(`flame-${i}`, svg(116, 104, `<path d="M${x} 6c4.5 5 5.6 8.2 5.6 10.6a5.6 5.6 0 0 1-11.2 0C${x - 5.6} 14.2 ${x - 4.5} 11 ${x} 6Z" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.2)}/><path d="M${x} 13c2 2.4 2.5 3.6 2.5 4.8a2.5 2.5 0 0 1-5 0c0-1.2.5-2.4 2.5-4.8Z" fill="#fff8e4"/>`), `${(x / 116) * 100}% ${(21 / 104) * 100}%`),
  ).join("") +
  CANDLES.map((x, i) => piece(`smoke-${i}`, svg(116, 104, `<path d="M${x} 18c-4-4 4-6 0-11" fill="none" ${line("var(--jy-smoke)", 2.2)}/>`), `${(x / 116) * 100}% ${(18 / 104) * 100}%`)).join("");

// ---------- the keys, and the spare one ----------
const keyArt = (x, y, turn = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M0 8v29M0 37h8M0 29h6" fill="none" stroke="var(--jy-gold-line)" stroke-width="8.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 8v29M0 37h8M0 29h6" fill="none" stroke="var(--jy-gold)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${HEART}" transform="translate(0 0) scale(1.28)" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.4)}/><path d="${HEART}" transform="translate(0 -1) scale(.46)" fill="var(--jy-ground)" ${line("var(--jy-gold-line)", 2)}/><path d="M-8-5.5c.4-2.6 2-4.2 4.2-4.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/></g>`;
const keys =
  svg(84, 84, `<circle cx="42" cy="17" r="13" fill="none" stroke="var(--jy-gold-line)" stroke-width="5.6"/><circle cx="42" cy="17" r="13" fill="none" stroke="var(--jy-gold)" stroke-width="2.8"/>`) +
  piece("one", svg(84, 84, keyArt(33, 38, 16)), "45% 36%") +
  piece("two", svg(84, 84, keyArt(51, 38, -16)), "55% 36%");
const spareKey = svg(36, 56, keyArt(16, 15));

// ---------- the flowerpot: the spare key's hiding place, and the plant that grows all the way ----------
// Its parts come out one by one (stage.js `grow`): sprout, two leaves, bud, flower.
const leaf = (x, y, side, s) => `<path d="M0 0C${6 * side}-13 ${20 * side}-15 ${25 * side}-11 ${22 * side} 1 ${10 * side} 6 0 0Z" transform="translate(${x} ${y}) scale(${s})" fill="var(--jy-leaf)" ${line("var(--jy-leaf-line)", 1.5)}/><path d="M${3 * side * s + x} ${y - 2 * s}q${8 * side * s} ${-7 * s} ${16 * side * s} ${-7.5 * s}" fill="none" ${line("var(--jy-leaf-line)", 1.1)} opacity=".6"/>`;
const POT_W = 84, POT_H = 124;
const potOrigin = "50% 60%";
const pot =
  `<i class="jy-plant" style="transform-origin:${potOrigin}">` +
  piece("sprout", svg(POT_W, POT_H, `<path d="M42 76V64" ${line("var(--jy-leaf-line)", 3)}/>` + leaf(42, 66, 1, 0.55) + leaf(42, 66, -1, 0.55)), potOrigin) +
  piece("stem", svg(POT_W, POT_H, `<path d="M42 76C40 62 44 50 42 34" fill="none" ${line("var(--jy-leaf-line)", 3)}/>`), potOrigin) +
  piece("leaf-a", svg(POT_W, POT_H, leaf(42, 64, 1, 0.95)), "50% 52%") +
  piece("leaf-b", svg(POT_W, POT_H, leaf(42, 56, -1, 0.95)), "50% 45%") +
  piece("bud", svg(POT_W, POT_H, `<path d="M42 37c-7-2-9-9-6-15 2 1 4 0 6-4 2 4 4 5 6 4 3 6 1 13-6 15Z" fill="var(--jy-ruby)" ${line("var(--jy-ruby-line)", 1.4)}/><path d="M42 38c-5 0-8-3-9-8 4 1 7 2 9 5 2-3 5-4 9-5-1 5-4 8-9 8Z" fill="var(--jy-leaf)" ${line("var(--jy-leaf-line)", 1.4)}/>`), "50% 30%") +
  piece("bloom", svg(POT_W, POT_H, `<path d="M42 38c-5 0-8-3-9-8 4 1 7 2 9 5 2-3 5-4 9-5-1 5-4 8-9 8Z" fill="var(--jy-leaf)" ${line("var(--jy-leaf-line)", 1.4)}/><path d="${HEART}" transform="translate(42 18) scale(1.7)" fill="var(--jy-ruby)" ${line("var(--jy-ruby-line)", 0.9)}/><path d="M-6.6-4.2c.2-1.7 1.1-2.6 2.4-2.8" transform="translate(42 18) scale(1.7)" fill="none" stroke="#fffbf9" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>`), "50% 30%") +
  `</i>` +
  svg(
    POT_W,
    POT_H,
    `<path d="M20 80h44l-4.5 37a5 5 0 0 1-5 4.5h-25a5 5 0 0 1-5-4.5Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/><rect x="15.5" y="73" width="53" height="13" rx="5" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/>` +
      `<path d="M26 92l2.4 20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="var(--jy-shine)"/>` +
      heartAt(44, 103, 0.72, "#fff"),
  );

// ---------- you: the name tag, the picture, the birthday ----------
const tag =
  `<span class="jy-tag"><span class="jy-tag__hello">hello, i’m</span><b class="jy-tag__name" data-text="name"></b></span>`;
const photo =
  `<span class="jy-photo"><span class="jy-photo__window"><span class="jy-photo__empty">${svg(40, 40, `<path d="M13.5 12.5 16 9h8l2.5 3.5H31a3 3 0 0 1 3 3V28a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V15.5a3 3 0 0 1 3-3Z" fill="var(--jy-white)" ${line("var(--jy-ink)", 2)}/>` + heartAt(20, 21.5, 0.5, "var(--jy-ink)"))}</span><img alt="" data-picture hidden><i class="jy-photo__fresh" data-piece="fresh"></i></span><b class="jy-photo__name" data-text="name"></b></span>`;
const calendar =
  `<span class="jy-cal"><i class="jy-cal__rings"></i><i class="jy-cal__back"></i><span class="jy-cal__page" data-piece="page"><b class="jy-cal__month" data-text="month">your day</b><b class="jy-cal__day" data-text="day"></b><i class="jy-cal__heart" data-piece="day-heart">${svg(24, 24, shinyHeart(12, 12.5, 1.05))}</i></span></span>`;

// ---------- the bench, with room for two ----------
const plank = (x, y, w, h, r = 5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--jy-kraft)" ${line("var(--jy-kraft-line)", 1.6)}/>`;
const benchBack = svg(236, 122, `<path d="M36 10v84M200 10v84" ${line("var(--jy-kraft-line)", 8.5)}/><path d="M36 10v84M200 10v84" ${line("var(--jy-kraft)", 5.5)}/>` + plank(14, 10, 208, 17, 7) + plank(14, 36, 208, 17, 7) + heartAt(118, 19, 0.55, "var(--jy-kraft-line)"));
const benchSeat = svg(236, 62, `<path d="M34 14v42M202 14v42" ${line("var(--jy-kraft-line)", 9.5)}/><path d="M34 14v42M202 14v42" ${line("var(--jy-kraft)", 6.2)}/>` + plank(4, 3, 228, 15, 7) + `<path d="M16 8h60M92 8h28" ${line("#fff", 2)} opacity="var(--jy-shine)"/>`);
/** The little card that keeps the other seat. */
const saved = `<span class="jy-saved">${svg(22, 20, shinyHeart(11, 10.5, 0.82))}<b>saved</b></span>`;

/** Fairy lights along its back, for when it gets dark: bulb i of 8 hangs from three loops of cord. */
const BULBS = Array.from({ length: 8 }, (_, i) => {
  const x = 26 + i * 26.3, p = ((x - 14) / 208) * 3, loop = p - Math.floor(p);
  return { x, y: 15 + 60 * loop * (1 - loop) + 5 };
});
const bulbs = (odd, draw) => BULBS.filter((_, i) => i % 2 === odd).map(draw).join("");
const lights =
  svg(236, 122, `<path d="M14 15q34.700 30 69.300 0q34.700 30 69.300 0q34.700 30 69.300 0" fill="none" ${line("var(--jy-leaf-line)", 1.8)}/>`) +
  [0, 1].map((odd) => piece(`glow-${odd ? "b" : "a"}`, svg(236, 122, bulbs(odd, ({ x, y }) => `<circle cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" r="9.5" fill="var(--jy-gold)" opacity=".3"/>`)))).join("") +
  svg(236, 122, BULBS.map(({ x, y }) => `<path d="M${(x - 2.2).toFixed(1)} ${(y - 3).toFixed(1)}h4.400v3.400h-4.400Z" fill="var(--jy-leaf-line)"/><circle cx="${x.toFixed(1)}" cy="${(y + 4).toFixed(1)}" r="4.600" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.3)}/>`).join(""));

// ---------- the invite: a letter, its seal, the way it goes ----------
const letter =
  svg(132, 96, `<path d="M6 30h120v58a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="var(--jy-cream-deep)"/>`) +
  piece("note", svg(132, 96, `<rect x="17" y="10" width="98" height="76" rx="5" fill="var(--jy-paper)" ${line("var(--jy-paper-edge)", 1.6)}/><path d="M29 25h52M29 35h66M29 45h40" ${line("var(--jy-paper-line)", 2.2)} opacity=".35"/>` + heartAt(95, 24, 0.5)), "50% 100%") +
  svg(132, 96, `<path d="M6 32 58 66q8 5 16 0L126 32v56a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6Z" fill="var(--jy-cream)" ${line("var(--jy-cream-line)")}/><path d="M9 92 48 60M123 92 84 60" fill="none" ${line("var(--jy-cream-line)", 1.4)} opacity=".55"/>`) +
  piece("flap", svg(132, 96, `<path d="M8 31h116L74 65q-8 5-16 0Z" fill="var(--jy-cream)" ${line("var(--jy-cream-line)")}/>`), "50% 32.3%") +
  piece("seal", svg(132, 96, `<path d="M66 45.5c3-3 6-1 8 .5s5 1 6.5 4 .2 5 1.5 8-.5 6-3 8-2.5 5-6 6-5 .8-8 1-5.5-1.5-8-3-5.5-2-6.5-5.5-.5-5 .2-8 1.3-6 4.3-7.5 5.5-1.5 11-3.5Z" fill="var(--jy-ruby)" ${line("var(--jy-ruby-line)", 1.5)}/><circle cx="66.5" cy="60" r="8.6" fill="none" ${line("var(--jy-ruby-line)", 1.2)} opacity=".7"/>` + heartAt(66.5, 60.5, 0.52, "#ffe3ea")), "50% 62%");
const plane = svg(58, 46, `<path d="M4 22 54 4 34 42 25 29Z" fill="var(--jy-white)" ${line("var(--jy-plane-line)", 1.8)}/><path d="M54 4 25 29l-2.5 12L34 33" fill="var(--jy-plane-fold)" ${line("var(--jy-plane-line)", 1.8)}/>` + heartAt(33, 17.5, 0.34));
/** The letter's way across the sky: the part already flown is drawn stronger (`way(p)`, 0 to 1). */
export const ROUTE = { from: { x: -104, y: -206 }, over: { x: 10, y: -284 }, to: { x: 170, y: -200 } };
export function routeAt(p) {
  const q = 1 - p, a = ROUTE.from, b = ROUTE.over, c = ROUTE.to;
  return {
    x: q * q * a.x + 2 * q * p * b.x + p * p * c.x,
    y: q * q * a.y + 2 * q * p * b.y + p * p * c.y,
    turn: (Math.atan2(q * (b.y - a.y) + p * (c.y - b.y), q * (b.x - a.x) + p * (c.x - b.x)) * 180) / Math.PI,
  };
}
const route = svg(390, 290, `<g transform="translate(195 250)"><path d="M${ROUTE.from.x} ${ROUTE.from.y}Q${ROUTE.over.x} ${ROUTE.over.y} ${ROUTE.to.x} ${ROUTE.to.y}" fill="none" stroke="var(--jy-dash)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray=".1 8"/></g>`);

// ---------- their side of it: the mailbox, and the picture that comes with an invite ----------
const mailbox =
  svg(92, 132, `<path d="M39 76h14v54H39Z" fill="var(--jy-kraft)" ${line("var(--jy-kraft-line)")}/><path d="M8 74V38a24 24 0 0 1 24-24h34a18 18 0 0 1 18 18v42a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" fill="var(--jy-ruby)" ${line("var(--jy-ruby-line)")}/><path d="M42 20h22a12 12 0 0 1 10 6" fill="none" stroke="#fffbf9" stroke-width="2.6" stroke-linecap="round" opacity=".5"/><path d="M8 74V37a20.500 20.500 0 0 1 41 0v42H13a5 5 0 0 1-5-5Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/><path d="M21 34h15" ${line("var(--jy-satin-line)", 2.4)}/>` + heartAt(28.5, 56, 0.86, "#fff")) +
  piece("flag", svg(92, 132, `<path d="M66 54V20" ${line("var(--jy-gold-line)", 4.4)}/><path d="M66 18h17v13H66Z" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.6)}/><circle cx="66" cy="54" r="4" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.6)}/>`), "71.7% 40.9%");
const portrait = `<span class="jy-photo"><span class="jy-photo__window"><b class="jy-photo__initial" data-text="initial"></b><img alt="" data-picture="theirPicture" hidden></span><b class="jy-photo__name" data-text="theirs"></b></span>`;

// ---------- two cans and a string: a line of your own, with nobody in between ----------
const can = `<path d="M11 14h24q5 16 0 32H11Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/><path d="M20 14.500q4.500 15.500 0 31M28 14.500q4.500 15.500 0 31" fill="none" ${line("var(--jy-satin-line)", 1.3)} opacity=".7"/><ellipse cx="11" cy="30" rx="5.500" ry="16" fill="var(--jy-cream-deep)" ${line("var(--jy-satin-line)")}/>`;
const cans =
  piece("string", svg(176, 70, `<path d="M38 30Q88 64 138 30" fill="none" ${line("var(--jy-ruby)", 2.4)}/>`), "50% 42.860%") +
  piece("tight", svg(176, 70, `<path d="M38 30H138" ${line("var(--jy-ruby)", 2.6)}/>`), "50% 42.860%") +
  svg(176, 70, `${can}<g transform="translate(176 0) scale(-1 1)">${can}</g>`);
/** One can, its string come away: something didn't go through. */
const loose = piece("string", svg(120, 100, `<path d="M38 30c30 2 36 25 18 29s-22-16-4-19 38 12 31 42" fill="none" ${line("var(--jy-ruby)", 2.4)}/><path d="M83 82l-5 7M83 82l1 8M83 82l6 6" ${line("var(--jy-ruby)", 1.6)}/>`), "31.600% 30%") + svg(120, 100, can);

// ---------- something kept for someone else ----------
const parcel = svg(104, 92, `<path d="M11 36h82v48a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6Z" fill="var(--jy-kraft)" ${line("var(--jy-kraft-line)")}/><path d="M45 36h14v54H45Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)", 1.4)}/><rect x="5" y="22" width="94" height="17" rx="5" fill="var(--jy-kraft)" ${line("var(--jy-kraft-line)")}/><path d="M44 22h16v17H44Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)", 1.4)}/><path d="M52 21C45 4 25 2 26 13c1 8 15 9 26 8Zm0 0C59 4 79 2 78 13c-1 8-15 9-26 8Z" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/><rect x="46" y="15" width="12" height="10" rx="4" fill="var(--jy-satin)" ${line("var(--jy-satin-line)")}/>`);

// ---------- the sky over the bench ----------
const ray = (a) => `<path d="M24 5.5v-3" transform="rotate(${a} 24 24)" ${line("var(--jy-gold-line)", 2.2)}/>`;
const sun = piece("rays", svg(48, 48, [0, 45, 90, 135, 180, 225, 270, 315].map(ray).join(""))) + svg(48, 48, `<circle cx="24" cy="24" r="12.5" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.5)}/><path d="M16.5 21a8.5 8.5 0 0 1 5-5" fill="none" stroke="#fff8e4" stroke-width="2.2" stroke-linecap="round"/>`);
const moon = svg(48, 48, `<path d="M31 8a17 17 0 1 0 9.5 23A14.5 14.5 0 0 1 31 8Z" fill="var(--jy-gold)" ${line("var(--jy-gold-line)", 1.5)}/>`);
const starPath = "M0-7C1-2 2-1 7 0 2 1 1 2 0 7-1 2-2 1-7 0-2-1-1-2 0-7Z";
const stars =
  piece("star-a", svg(120, 60, `<path d="${starPath}" transform="translate(18 18) scale(.9)" fill="var(--jy-gold)"/>`), "15% 30%") +
  piece("star-b", svg(120, 60, `<path d="${starPath}" transform="translate(62 44) scale(.6)" fill="var(--jy-gold)"/>`), "52% 73%") +
  piece("star-c", svg(120, 60, `<path d="${starPath}" transform="translate(104 12) scale(.72)" fill="var(--jy-gold)"/>`), "87% 20%");
const cloud = svg(74, 40, `<path d="M18 35C9 35 4 30 4 24s5-10 11-10c2-7 8-11 15-11 8 0 14 5 16 12 2-1 4-1 6-1 8 0 14 5 14 11s-5 10-12 10Z" fill="var(--jy-white)" ${line("var(--jy-edge)")}/>`);

// ---------- a notification, as iOS shows it ----------
const icon = `<span class="jy-note__icon"><i>${smallLtSvg()}</i><i>${smallThreeSvg()}</i></span>`;
const note = `<span class="jy-note">${icon}<span class="jy-note__words"><b><span data-text="app">ilov3u</span><small>now</small></b><span data-text="says">your person is here</span></span></span>`;

// ---------- small things that come and go ----------
const heart = svg(26, 25, shinyHeart(13, 13, 1.1));
const music = svg(26, 30, `<path d="M9 23V7l13-3v16" fill="none" ${line("var(--jy-ink)", 2.6)}/><ellipse cx="6" cy="23.5" rx="4" ry="3.2" fill="var(--jy-ink)"/><ellipse cx="19" cy="20.5" rx="4" ry="3.2" fill="var(--jy-ink)"/>`);
const zed = svg(22, 22, `<path d="M5 5h12L5 17h12" fill="none" ${line("var(--jy-zed)", 3.4)}/>`);

export const THINGS = {
  globe: { w: 180, h: 180, html: globe, foot: { x: 90, y: 90 } },
  cake: { w: 116, h: 104, html: cake, foot: { x: 58, y: 101 } },
  keys: { w: 84, h: 84, html: keys, foot: { x: 42, y: 6 } },
  spareKey: { w: 36, h: 56, html: spareKey, foot: { x: 17, y: 30 } },
  pot: { w: POT_W, h: POT_H, html: pot, foot: { x: 42, y: 121 } },
  tag: { w: 138, h: 78, html: tag, foot: { x: 69, y: 4 } },
  photo: { w: 104, h: 126, html: photo, foot: { x: 52, y: 63 } },
  calendar: { w: 104, h: 112, html: calendar, foot: { x: 52, y: 110 } },
  benchBack: { w: 236, h: 122, html: benchBack },
  lights: { w: 236, h: 122, html: lights },
  benchSeat: { w: 236, h: 62, html: benchSeat, foot: { x: 118, y: 58 } },
  saved: { w: 66, h: 50, html: saved },
  letter: { w: 132, h: 96, html: letter, foot: { x: 66, y: 60 } },
  plane: { w: 58, h: 46, html: plane, foot: { x: 29, y: 23 } },
  mailbox: { w: 92, h: 132, html: mailbox, foot: { x: 46, y: 130 } },
  portrait: { w: 104, h: 126, html: portrait, foot: { x: 52, y: 63 } },
  cans: { w: 176, h: 70, html: cans, foot: { x: 88, y: 30 } },
  loose: { w: 120, h: 100, html: loose, foot: { x: 24, y: 30 } },
  parcel: { w: 104, h: 92, html: parcel, foot: { x: 52, y: 90 } },
  route: { w: 390, h: 290, html: route, foot: { x: 195, y: 250 } },
  sun: { w: 48, h: 48, html: sun, foot: { x: 24, y: 24 } },
  moon: { w: 48, h: 48, html: moon, foot: { x: 24, y: 24 } },
  stars: { w: 120, h: 60, html: stars, foot: { x: 60, y: 30 } },
  cloud: { w: 74, h: 40, html: cloud, foot: { x: 37, y: 20 } },
  note: { w: 244, h: 66, html: note, foot: { x: 122, y: 33 } },
  heart: { w: 26, h: 25, html: heart, foot: { x: 13, y: 13 } },
  music: { w: 26, h: 30, html: music, foot: { x: 13, y: 15 } },
  zed: { w: 22, h: 22, html: zed, foot: { x: 11, y: 11 } },
};
