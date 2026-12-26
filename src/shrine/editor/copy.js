// The editor lays an exact copy of the page over the page and then moves the copy, so the shrine itself seems to
// step back and let itself be changed (round 2). This is what makes the two the same picture: where the page
// is, the few things of the page that only it has (its top buttons, the app's own bars), and every idle motion
// at the same moment of its loop.

/** The page this phone makes, from any node in it (there are two shrines side by side). */
export const pageOf = (node) => node?.closest?.(".shrine--stage") ?? document.querySelector('.shrine--stage[data-page="theirs"]:not(.live-shrine)') ?? document.querySelector(".shrine--stage:not(.live-shrine)");
/** The row at the page's top (pencil, names, speaker): both shrines' own, or the page's. */
export const topRowOf = (page) => page?.closest(".shrines")?.querySelector(":scope > .shrine-top") ?? page?.querySelector(".shrine-top") ?? null;

/** Where the page's contents are on the glass now: the corner of its name, the first thing on it. */
export function homeOf(page) {
  const box = page?.querySelector(".shrine-name")?.getBoundingClientRect?.();
  return box?.width ? { x: box.left, y: box.top } : null;
}

/** Puts still copies of `nodes` into `into`, each where it is. They only fade. */
function still(into, nodes) {
  into.replaceChildren(
    ...nodes.filter(Boolean).map((node) => {
      const twin = node.cloneNode(true);
      twin.removeAttribute("id");
      twin.classList.add("lent");
      for (const one of twin.querySelectorAll("[id]")) one.removeAttribute("id");
      return twin;
    }),
  );
}
/** The page's own top row (pencil, names, speaker), in the copy's empty one. */
export const lendTop = (into, page) => into && still(into, [...(topRowOf(page)?.children ?? [])]);
/** The app's bars: the tab bar the tools come up over, and the small title bar if the page is scrolled. */
export const lendBars = (into) => into && still(into, [document.querySelector(".app-topbar-strip"), document.querySelector('.app-topbar[data-shown="true"]'), document.querySelector(".app-tabs")]);

const nameOf = (motion, count) => {
  const { target, pseudoElement } = motion.effect;
  const key = `${motion.animationName}|${pseudoElement ?? ""}|${target.getAttribute?.("class") ?? ""}|${target.tagName}`;
  const n = count.get(key) ?? 0;
  count.set(key, n + 1);
  return `${key}|${n}`;
};
/** What moves in there now: the loops by name, and what only happens once. */
const motionsOf = (root) => {
  const count = new Map();
  const loops = new Map();
  const once = [];
  for (const motion of root?.getAnimations?.({ subtree: true }) ?? []) {
    if (!motion.animationName || !motion.effect) continue;
    if (motion.effect.getTiming().iterations > 1) loops.set(nameOf(motion, count), motion);
    else once.push(motion);
  }
  return { loops, once };
};
/**
 * Every loop of `to` goes on from where the same one of `from` is. `arrived`: and what only arrives once (a line that
 * fades in, a frame that settles) has arrived already. (All is read first and written after: one style pass, not three.)
 */
export function sameMoment(from, to, arrived = false) {
  try {
    const [then, now] = [motionsOf(from), motionsOf(to)];
    const times = [...now.loops].map(([key, motion]) => [motion, then.loops.get(key)?.currentTime]);
    for (const [motion, at] of times) if (typeof at === "number") motion.currentTime = at;
    if (arrived) for (const motion of now.once) motion.finish();
  } catch {
    // An older WebKit without them: the loops simply start again.
  }
}

/** Once the pictures of `root` are there, or after `most` ms. (Those the page shows already are: no wait at all.) */
export function drawn(root, most = 90) {
  const coming = [...(root?.querySelectorAll(".shrine-portrait img, .scene img") ?? [])].filter((img) => !(img.complete && img.naturalWidth));
  if (!coming.length) return Promise.resolve();
  return Promise.race([Promise.all(coming.map((img) => new Promise((done) => (img.onload = img.onerror = done)))), new Promise((done) => setTimeout(done, most))]);
}

/** Brings the part that was changed into view on the page below, so closing leaves them looking at it. */
export function lookAt(page, part) {
  const node = page?.querySelector({ pins: ".shrine-board", song: ".shrine-song" }[part] ?? ".none");
  if (!node) return;
  const box = node.getBoundingClientRect();
  const tall = window.innerHeight;
  const most = document.documentElement.scrollHeight - tall;
  const to = window.scrollY + box.top - (part === "pins" ? tall * 0.18 : (tall - box.height) * 0.42);
  window.scrollTo(0, Math.max(0, Math.min(most, Math.round(to))));
}
