// "what's what": the little things nobody tells you, section by section, each with a small drawing (first/things.jsx's own paints).
import { HEART, Strokes } from "./things.jsx";

const O = 1.6, I = 1.1;
const bubble = (paint, move) => [
  [paint, `${paint[0]}_`, O, "M12 8h27a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8H21l-9 6.500 1.500-7.200A8 8 0 0 1 4 24v-8a8 8 0 0 1 8-8Z", move],
  ["", `${paint[0]}+`, 1.800, "M8.500 17c0-2.800 1.800-4.700 4.500-4.700h9", move],
];
/** A fingertip, from below right, and what it does to the thing: nothing (it lies there), or rings where it taps. */
const finger = (x, y, turn = -24) => [
  ["p", "p_", O, "M-5.500 20V5.500a5.500 5.500 0 0 1 11 0V20", `translate(${x} ${y}) rotate(${turn})`],
  ["p+", "p_", 0.9, "M-3 6.500V5a3 3 0 0 1 6 0v1.500c0 1.800-1.300 3-3 3s-3-1.200-3-3Z", `translate(${x} ${y}) rotate(${turn})`],
];
const rings = (x, y, n) => Array.from({ length: n }, (_, i) => ["", "r", 1.700, `M${x - 7 - i * 4.500} ${y + 1}a${7 + i * 4.500} ${7 + i * 4.500} 0 0 1 ${7 + i * 4.500}-${7 + i * 4.500}`, "", i ? 0.55 : 1]);
const frame = (x, paint, turn) => [
  ["c", "g_", O, `M${x} 8h17a2 2 0 0 1 2 2v23a2 2 0 0 1-2 2H${x}a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z`, `rotate(${turn} ${x + 8} 22)`],
  [paint, "", 0, `M${x + 1} 11h15v21h-15z`, `rotate(${turn} ${x + 8} 22)`],
  ["c+", "", 0, HEART, `rotate(${turn} ${x + 8} 22) translate(${x + 8.500} 22) scale(.8)`],
];

const DRAWN = {
  turn: [...frame(7, "l+", -4), ...frame(31, "p", 4), ["", "r", 1.900, "M19 41c5 3 13 3 18 0M33.500 39l4 1.500-1.500 4M22.500 39l-4 1.500 1.500 4"]],
  hold: [...bubble("l"), ["", "#ffffff", 2, "M14 19h22M14 25h13"], ...rings(39, 26, 2), ...finger(41, 23)],
  answer: [...bubble("s"), ["", "#ffffff", 2, "M14 19h18M14 25h11"], ["", "r_", 4, "M52 20H36M42 14l-6.500 6 6.500 6"], ["", "r+", 2, "M52 20H36M42 14l-6.500 6 6.500 6"]],
  heart: [...bubble("c-"), ["", "c_", 2, "M14 18h19M14 24h12", "", 0.5], ["r", "#ffffff", 1, HEART, "translate(43 31) scale(1.5)"], ["", "r+", 1.400, "M37.500 27.500c.5-1.500 1.500-2.300 2.900-2.500"]],
  secret: [...bubble("k+"), ["c", "k_", O, "M10 20.500C14 14 20 11.500 25.500 11.500S37 14 41 20.500c-4 6-10 8.500-15.500 8.500S14 26.500 10 20.500Z"], ["l", "l_", I, "M25.500 14.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"], ["k_", "", 0, "M25.500 17.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z"], ["c+", "", 0, "M23.500 17a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3Z"]],
  make: [["r", "r_", O, HEART, "translate(23 24) scale(2.900)"], ["", "r+", 2.200, "M11 17c1-3 3-5 6-5.500"], ["g", "g_", I, "M44 3c1 5.500 2.500 7 8 8-5.500 1-7 2.500-8 8-1-5.500-2.500-7-8-8 5.500-1 7-2.500 8-8Z"], ["g", "g_", 0.9, "M46 29c.6 3 1.400 3.800 4.500 4.500-3.100.6-3.900 1.400-4.500 4.500-.6-3.100-1.400-3.900-4.500-4.500 3.100-.7 3.900-1.500 4.500-4.500Z"], ["", "c+", 2.600, "M23 19v10M18 24h10"]],
  wait: [["c", "c_", O, "M5 12h38a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V14a2 2 0 0 1 2-2Z"], ["", "c_", I, "M4 13.500 24 28l20-14.500M4 37l14-13M44 37 30 24"], ["r", "r_", I, "M24 21.500a5.500 5.500 0 1 1 0 11 5.500 5.500 0 0 1 0-11Z"], ["c+", "", 0, HEART, "translate(24 27.300) scale(.5)"], ["l+", "l_", O, "M44 3a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19Z"], ["", "l_", 1.800, "M44 7.500v5l3.500 2"]],
  card: [["k", "k_", O, "M18 2h20a4 4 0 0 1 4 4v33a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Z"], ["s", "", 0, "M17.500 5h21v35h-21z"], ["", "#ffffff", 2.200, "M23 10.500h10"], ["c", "c_", I, "M9 19h38a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V22a3 3 0 0 1 3-3Z"], ["", "l", 2, "M13 30c2-6 4.500-6 6 0M17 26.500h-2"], ["r", "", 0, HEART, "translate(28 27.500) scale(.9)"], ["", "r", 2, "M37 30c2-6 4.500-6 6 0"]],
  thumbs: [["r", "r_", O, HEART, "translate(28 17) scale(2.300)"], ["", "r+", 2, "M18.500 12c.8-2.300 2.200-3.600 4.500-4"], ...finger(17, 21, 24).map(([, , ...one], i) => [i ? "l+" : "l", "l_", ...one]), ...finger(39, 21, -24)],
  half: [["l+", "l_", O, "M28 4a16 16 0 1 1 0 32 16 16 0 0 1 0-32Z"], ["", "l_", 2, "M20.500 18.500c1.200-1.800 3.200-1.800 4.400 0M31 18.500c1.200-1.800 3.200-1.800 4.400 0M23.500 24.500c2.300 3.300 6.700 3.300 9 0"], ["r", "", 0, "M17 23.500a2.300 1.500 0 1 1 4.600 0 2.300 1.500 0 1 1-4.600 0ZM34.400 23.500a2.300 1.500 0 1 1 4.600 0 2.300 1.500 0 1 1-4.600 0Z", "", 0.4], ["", "#ffffff", 2, "M16.500 14.500c1.300-3 3.500-5 6.500-6"], ...rings(44, 32, 1), ...finger(44, 31)],
  brush: [["l", "l_", O, "M5 33c6-1 7-5 11-5 4.500 0 6.500 3 5.500 6.500C20 40 11 41 5 33Z"], ["g", "g_", I, "M18 29 24 21l5 5-7.500 6.500Z"], ["w", "w_", O, "M24 21 43 4.500c2-1.700 5.500 1.700 3.800 3.800L29 26Z"], ["", "w+", 1.600, "M28.500 19.500 42.500 7"], ["p", "", 0, HEART, "translate(42 30) scale(1.100)"], ["g", "", 0, HEART, "translate(33 38) scale(.7)"]],
};
export const Drawn = ({ of }) => (
  <svg className="fs-thing" viewBox="0 0 56 45" aria-hidden="true" focusable="false">
    <Strokes of={DRAWN[of]} />
  </svg>
);

/** By section, as they stand in the tab bar: [drawing, line]. */
export const WHATS = (name) => [
  ["shrine", [["turn", "swipe across the page, and you’re at the other shrine"]]],
  ["notes", [["wait", "a letter can wait for a day you choose, and only opens then"]]],
  ["chat", [
    ["hold", "hold a message to react, answer, or keep it in your memories"],
    ["answer", "swipe a message aside to answer just that one"],
    ["heart", `tap twice on what ${name} wrote, and it gets a heart`],
    ["secret", `the little eye hides your words until ${name} taps them`],
    ["make", "beside the kiss you can make signals of your own"],
  ]],
  ["play", [["card", `a card you draw comes up right on ${name}’s lock screen`]]],
  ["us", [
    ["thumbs", "both your thumbs on the heart at the same time: a kiss"],
    ["half", `tap your own picture to tell ${name} how you are`],
    ["brush", "the brush changes how this page looks, for both of you"],
  ]],
];
