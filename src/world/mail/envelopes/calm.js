// Painting an envelope (paint.js) takes a moment each time, so it's done while nothing moves: not under a finger that scrolls, not
// while an envelope flies.
let [flownAt, calmAt] = [0, 0];
/** Something flies for the next `ms`: nothing is painted until it has landed. */
export function holdStill(ms) {
  flownAt = Math.max(flownAt, performance.now() + ms);
  calmAt = Math.max(calmAt, flownAt);
}
if (typeof addEventListener === "function") addEventListener("scroll", () => (calmAt = Math.max(calmAt, performance.now() + 180)), { passive: true, capture: true });

const jobs = []; // [how soon (0 first), what]
let busy = false;
/** Does `job` as soon as it's quiet, one after the other. */
export function whenCalm(rank, job) {
  const at = jobs.findIndex((one) => one[0] > rank);
  jobs.splice(at < 0 ? jobs.length : at, 0, [rank, job]);
  if (!busy) work();
}
async function work() {
  busy = true;
  while (jobs.length) {
    await new Promise((go) => setTimeout(go, Math.max(0, calmAt - performance.now())));
    if (calmAt > performance.now()) continue;
    await jobs.shift()?.[1]().catch(() => {});
  }
  busy = false;
}
