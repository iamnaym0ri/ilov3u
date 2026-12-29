// A press on something the two of them put there: it performs, what stands beside it takes notice, and the card with
// its words comes when the best of it is over, or at once when it's pressed a second time.
import "./index.js";
import { lookOver, play, still } from "../items/motion.js";
import { thingKey } from "../items/places.js";
import { sceneNow, setScene } from "../items/scene.js";
import { reply } from "../items/stories.js";
import { perform, performing } from "./perform.js";
import { roomUnder } from "./room.js";

/** The one whose card is on its way. */
let coming = null;
const stop = () => {
  if (!coming) return;
  clearTimeout(coming.timer);
  document.removeEventListener("pointerdown", coming.away, true);
  coming = null;
};
function show({ node, home, thing, own, y }) {
  stop();
  if (!node.isConnected || Math.abs(window.scrollY - y) > 24 || sceneNow().placing || sceneNow().lift) return;
  const { left, top, width, height, bottom } = node.getBoundingClientRect();
  // (they went to another page in the meantime)
  const there = document.elementFromPoint(left + width / 2, top + height / 2);
  if (!width || (there && !home.closest(".shrine--stage")?.contains(there))) return;
  setScene({ card: { own, node: home, thing, rect: { left, top, width, height, bottom } } });
}

/** `node`: the thing (`…__act`); `home`: its button's box; `beside`: what stands near it, `[{ node, side }]`, `side` where the pressed one is from there. */
export function pressed({ node, home, thing, own, beside = [] }) {
  const said = perform(node);
  if (!said) reply(node);
  const mine = sceneNow().card && thingKey(sceneNow().card.thing) === thingKey(thing);
  if (said?.again) {
    if (!mine) show({ node, home, thing, own, y: window.scrollY });
    return;
  }
  stop();
  const what = { node, home, thing, own, y: window.scrollY };
  const { bottom } = node.getBoundingClientRect();
  const away = (event) => !home.contains(event.target) && stop();
  // under it the card is in nobody's way; over it, it waits until the show is as good as over
  coming = { away, timer: setTimeout(() => show(what), !said ? 700 : roomUnder(bottom) ? said.card : still() ? said.card : said.ms * 0.9) };
  document.addEventListener("pointerdown", away, true);
  if (still()) return;
  beside.forEach(({ node: other, side }, i) => {
    if (!other || performing(other)) return;
    const fire = other.querySelector(".it-fire");
    if (fire) flare(fire, side, 160 + i * 90);
    else setTimeout(() => !performing(other) && lookOver(other, side), 260 + i * 140);
  });
}

/** A flame leans over to see, and burns up a moment. */
function flare(fire, side, delay) {
  const at = (r, sx, sy) => `rotate(${r}deg) scale(${sx}, ${sy})`;
  setTimeout(() => fire.isConnected && play(fire, [{ transform: "none" }, { transform: at(side * -4, 0.96, 0.86), offset: 0.12 }, { transform: at(side * 15, 1.06, 1.34), offset: 0.34 }, { transform: at(side * 9, 1.02, 1.12), offset: 0.55 }, { transform: at(side * 12, 1.04, 1.22), offset: 0.72 }, { transform: "none" }], { duration: 1300, easing: "ease-in-out" }), delay);
}
