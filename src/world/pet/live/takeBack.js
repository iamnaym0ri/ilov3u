// Two taps on a card, the second one a little late: the card has opened by then, but it's the pet that was meant (callTap.js). What has
// just come over the page goes again, the way it always does when somebody presses Escape: each of them has that already, with its own
// way home, and a game its step back. If one doesn't, it simply stays open.
import { coveredNow } from "../../companions/engine/cover.js";
import { stepNow } from "./callTap.js";

const COMES = 900; // (a game's code may still be on its way)
const GOES = 2500;
const AGAIN = 600;
const TIMES = 3;
const OVER = '[aria-modal="true"], [role="dialog"], dialog[open], .pswp, .game-sheet';

/**
 * `stage`: the pet's own layer; `step`: how far into the app it was before (a card that leads to a page of its own: one step back).
 * Calls `done(true)` once nothing lies over the page, `done(false)` when it stays open, or nothing came.
 */
export function takeBack(stage, step = null, done = () => {}) {
  const began = performance.now();
  let asked = 0;
  let times = 0;
  const look = () => {
    const covered = coveredNow(stage());
    const now = performance.now();
    if (asked && !covered) return done(true);
    // (A game and a page of its own are a step further into the app: that step back, and only once.)
    const further = step !== null && stepNow() === step + 1;
    if (!asked && further && (covered || now - began > 120)) {
      asked = now;
      times = TIMES;
      history.back();
    }
    // (Whatever is still on its way up may not listen yet: then it's asked again.)
    if (covered && times < TIMES && now - asked > AGAIN) {
      asked = now;
      times++;
      shut(stage());
    }
    if (now - (asked || began) > (asked ? GOES : COMES)) return done(false);
    setTimeout(look, 50);
    return undefined;
  };
  look();
}
/** As if somebody pressed Escape on whatever lies on top. (A real dialog hears of that in its own way.) */
function shut(stage) {
  const over = [...document.querySelectorAll(OVER)].filter((el) => !stage?.contains(el)).at(-1);
  if (over?.matches("dialog")) return void over.dispatchEvent(new Event("cancel", { cancelable: true }));
  const at = over?.contains(document.activeElement) ? document.activeElement : (over ?? document.body);
  at.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
}
