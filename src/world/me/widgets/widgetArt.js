// The Home Screen widgets' small drawings, as plain SVG. This page shows them, and lab/widget-export.mjs makes the
// iPhone's pictures (ios/App/Widgets/Pictures) from the very same ones. Every colour is written out: a widget has no CSS.

const HEART = "M12 20.6S3 14.9 3 8.9A4.6 4.6 0 0 1 12 7.3a4.6 4.6 0 0 1 9 1.6c0 6-9 11.7-9 11.7Z";
const BIRDS = {
  lilac: { light: ["#cfb8f0", "#a98cd9", "#5e4689"], dark: ["#bfa6e2", "#9678c6", "#3f2a63"] },
  red: { light: ["#de3352", "#b21d40", "#6b1029"], dark: ["#e0455f", "#b0243f", "#4a0a1c"] },
};
/** One of the two birds from the shrine's log (items/friends.jsx), its feet on the ground, a leg's width simpler. */
function bird(who, dark, flip) {
  const [base, shade, line] = BIRDS[who][dark ? "dark" : "light"];
  const body = "M-15 -12C-15 -24 -7 -33.6 3 -33.6C11.6 -33.6 16.6 -27 16.6 -19C16.6 -8 9 -1 -1 -1C-9.6 -1 -15 -5 -15 -12Z";
  return `<g${flip ? ' transform="scale(-1 1)"' : ""} stroke-linejoin="round" stroke-linecap="round"><clipPath id="wb-${who}"><path d="${body}"/></clipPath><path d="M-13 -13L-27 -8.6L-25 -4L-12 -5Z" fill="${shade}" stroke="${line}" stroke-width="2.4"/><path d="${body}" fill="${shade}"/><g clip-path="url(#wb-${who})"><path d="${body}" fill="${base}" transform="translate(-3 -2.4)"/><ellipse cx="9" cy="-6" rx="11" ry="9.5" fill="#fff" opacity="${dark ? 0.32 : 0.45}"/></g><path d="${body}" fill="none" stroke="${line}" stroke-width="2.4"/><path d="M15.6 -23.8L23 -20.6L15.8 -17.6Z" fill="#f4b74e" stroke="#8e541b" stroke-width="1.8"/><circle cx="8.8" cy="-22.8" r="2.7" fill="#40293a"/><circle cx="7.9" cy="-23.8" r="1" fill="#fff"/><path d="M-12 -17C-6 -20.6 1.6 -18.6 3 -12.6C3 -7 -4 -4.4 -10 -6.6C-13.6 -8 -14 -14 -12 -17Z" fill="${shade}" stroke="${line}" stroke-width="2"/></g>`;
}

const mail = (p, p2, l) => `<rect x="-19" y="-12.5" width="38" height="25" rx="2.5" fill="${p}"/><path d="M-18-11 -2 2a3 3 0 0 0 4 0L18-11" fill="${p2}" stroke="${l}" stroke-width="1.5" stroke-linejoin="round"/><rect x="-19" y="-12.5" width="38" height="25" rx="2.5" fill="none" stroke="${l}" stroke-width="1.6"/><path d="M0 5.8C-5.3 2.3-6.7-1-5.4-3.2-4-5.4-1.1-4.8 0-2.6 1.1-4.8 4-5.4 5.4-3.2 6.7-1 5.3 2.3 0 5.8Z" fill="#be2e4d"/>`;

/** The shelf: a board from edge to edge, and the paper lace that hangs from it. 364 wide; narrower widgets show its middle. */
function shelf(dark) {
  const [top, front, low, line] = dark ? ["#8a5d49", "#6b4437", "#553429", "#36201a"] : ["#f6dcbb", "#ecc79d", "#dcb083", "#b98757"];
  const [lace, edge, hole] = dark ? ["#e9d3cb", "#a98a86", "#5a3a3d"] : ["#fffaf5", "#e5b9b4", "#f0cdc8"];
  const n = 26, w = 364 / n;
  let scallops = "M0 10V15.5", dots = "";
  for (let i = 0; i < n; i++) {
    scallops += `q${w / 2} 9.5 ${w} 0`;
    dots += `<circle cx="${((i + 0.5) * w).toFixed(2)}" cy="16.3" r="1.25"/>`;
  }
  let grain = "";
  for (const [x, y, l] of [[18, 6.6, 34], [70, 8.6, 22], [118, 6.4, 40], [176, 8.4, 28], [226, 6.6, 36], [280, 8.6, 24], [318, 6.5, 34]]) grain += `M${x} ${y}h${l}`;
  return `<path d="${scallops}V10Z" transform="translate(0 1.8)" fill="#46152a" opacity="${dark ? 0.35 : 0.1}"/><path d="${scallops}V10Z" fill="${lace}" stroke="${edge}" stroke-width="1"/><g fill="${hole}">${dots}</g><path d="M0 0H364V4H0Z" fill="${top}"/><path d="M0 4H364V11H0Z" fill="${front}"/><path d="M0 9.600H364V11H0Z" fill="${low}"/><path d="${grain}" stroke="${low}" stroke-width="1" stroke-linecap="round" opacity=".7"/><path d="M0 11.300H364" stroke="${line}" stroke-width=".8" opacity=".6"/>`;
}

/** The tag: the red thread goes once round the jar's neck, a little bow, and the paper hangs from it. */
function tag(dark) {
  const thread = dark ? "#f0586f" : "#cf2f4b";
  const [paper, line, hole] = dark ? ["#fdeedd", "#c39a72", "#7a4a3a"] : ["#fff8ea", "#cba06f", "#fbe3d6"];
  const cut = "M-11 0L-19 9V44a4 4 0 0 0 4 4H15a4 4 0 0 0 4-4V9L11 0a4 4 0 0 0-3-1.300H-8A4 4 0 0 0-11 0Z";
  return `<g fill="none" stroke="${thread}" stroke-linecap="round" stroke-linejoin="round"><path d="M33.5 63.500Q78 76 126.5 63.5" stroke-width="2.6"/><path d="M112 67.500Q115 74 118.5 82" stroke-width="2.2"/></g><g transform="translate(119 79) rotate(-7)"><path d="${cut}" transform="translate(1.5 2.6)" fill="#46152a" opacity="${dark ? 0.4 : 0.13}"/><path d="${cut}" fill="${paper}" stroke="${line}" stroke-width="2"/><circle cx="0" cy="6" r="3" fill="${hole}" stroke="${line}" stroke-width="1.6"/></g><g fill="none" stroke="${thread}" stroke-width="2.2" stroke-linecap="round"><path d="M112 67.500Q116 76 119.6 84.5"/><path d="M112 67.500C104 59 99 66 112 67.500C122 57 127 66 112 67.500M112 67.500L105.5 76"/></g><circle cx="112" cy="67.5" r="2.5" fill="${thread}"/>`;
}

const HEART_RED = ["#e23b57", "#a81b39"];
const ART = {
  "bird-you": { box: [-28.5, -35.5, 53, 36], draw: (dark) => bird("lilac", dark) },
  "bird-them": { box: [-24.5, -35.5, 53, 36], draw: (dark) => bird("red", dark, true) },
  // the heart on their thread, and the one that leaves a picture
  heart: { box: [1.5, 2.8, 21, 19.4], plain: true, draw: () => `<path d="${HEART}" fill="${HEART_RED[0]}" stroke="${HEART_RED[1]}" stroke-width="1.5" stroke-linejoin="round"/><path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.7" stroke-linecap="round"/>` },
  // the four drawn signals (chat/signalArt.jsx)
  "signal-thinking": { box: [0, 0, 24, 24], plain: true, draw: () => `<defs><linearGradient id="wh" x1=".15" y1=".1" x2=".95" y2="1"><stop offset="0" stop-color="#ff2d55"/><stop offset=".62" stop-color="#ff2d55"/><stop offset="1" stop-color="#c43cf0"/></linearGradient></defs><path d="${HEART}" fill="url(#wh)"/><path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>` },
  "signal-love": { box: [0, 0, 24, 24], plain: true, draw: () => `<path d="${HEART}" fill="#ff1f2e" stroke="#c41c2f" stroke-width="1.1" stroke-linejoin="round"/><path d="M7.4 7.6a2.4 2.4 0 0 0-2 2.1" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>` },
  "signal-night": { box: [0, 0, 24, 24], draw: (dark) => `<path d="M14.6 3.4A8.7 8.7 0 1 0 20.6 17a7.1 7.1 0 0 1-6-13.6Z" fill="${dark ? "#8792f0" : "#5d6bd8"}"/><path d="M18.6 4.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5Z" fill="#f5c95b"/><path d="M7.2 9.4a4.6 4.6 0 0 1 2.4-3" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>` },
  "signal-eat": { box: [0, 0, 24, 24], plain: true, draw: () => `<path d="M12 3.8c1.2 0 2 .6 2.7 1.7l5.4 9.4c1.2 2.2.1 4.6-2.6 4.6H6.5c-2.7 0-3.8-2.4-2.6-4.6l5.4-9.4c.7-1.1 1.5-1.7 2.7-1.7Z" fill="#fffaf4" stroke="#9068b8" stroke-width="1.5"/><rect x="8.6" y="13.4" width="6.8" height="6.1" rx=".9" fill="#3f3a4d"/><circle cx="10.4" cy="10.6" r=".9" fill="#b48cf2"/>` },
  // it went, and try once more
  "badge-sent": { box: [0, 0, 24, 24], plain: true, draw: () => `<circle cx="12" cy="12" r="11.5" fill="#fffaf7"/><circle cx="12" cy="12" r="9.3" fill="#cf2f4b"/><path d="M7.6 12.400l3 3 5.8-6.4" fill="none" stroke="#fffaf7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` },
  "badge-again": { box: [0, 0, 24, 24], plain: true, draw: () => `<circle cx="12" cy="12" r="11.5" fill="#fffaf7"/><circle cx="12" cy="12" r="9.3" fill="#7d4a5c"/><path d="M15.9 9.800A4.7 4.7 0 1 0 16.6 13M16.4 7.200v3h-3" fill="none" stroke="#fffaf7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>` },
  // the jar's things
  shelf: { box: [0, 0, 364, 24], draw: shelf },
  tag: { box: [30, 54, 116, 82], draw: tag },
  slip: { box: [-23, -17, 46, 34], plain: true, draw: () => `<g transform="rotate(-6)">${mail("#fff8ee", "#fff", "#cf9a8f")}</g>` },
};

/** Its width for a height of 1. */
export const wideOf = (name) => ART[name].box[2] / ART[name].box[3];
export const WIDGET_ART = Object.freeze(Object.keys(ART));
/** Whether it's the same by day and by night (one picture then). */
export const isPlain = (name) => Boolean(ART[name].plain);
/** One drawing as an SVG document. */
export const widgetArt = (name, dark = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${ART[name].box.join(" ")}">${ART[name].draw(dark)}</svg>`;
