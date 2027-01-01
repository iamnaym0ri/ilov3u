// The photos and films along the whole road at work (round 13): their small pictures are there only near the screen, and a tap
// opens the full-screen viewer out of the very one that was tapped. Swiping there goes on along the road in the order of time,
// and the road goes along behind it, so the last one looked at goes back to where it stands.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { flushSync } from "react-dom";
import { haptic } from "../../../lib/native.js";
import { sensitivity } from "../../../lib/sensitive.js";
import { clockWords, upNow } from "./roadKept.js";
import { keyOf } from "./roadRows.js";
import { smallPart } from "./roadStands.jsx";
import { useShelfViewer, useWho } from "./MemoryGrid.jsx";

const NEAR = "900px 0px"; // so far off the screen a picture is fetched, and let go again
const LATER = 380; // the road follows once a swipe is over

const put = (img) => {
  if (img.getAttribute("src") === img.dataset.src) return;
  img.onload = () => (img.dataset.in = "");
  img.src = img.dataset.src;
};
/** Fetches the pictures of one stand. `anyway`: also what may be sensitive (it was tapped). */
function fetchIn(card, anyway = false) {
  for (const img of card.querySelectorAll("img[data-src]")) {
    const [guard, mine, src] = [sensitivity(), "mine" in img.dataset, img.dataset.src];
    const may = anyway || img.dataset.bared === src || guard.known(src, { mine }) === "show";
    if (may) {
      if (anyway) img.dataset.bared = src;
      img.parentElement.removeAttribute("data-veil");
      put(img);
      continue;
    }
    img.parentElement.dataset.veil = "";
    guard.check(src, { mine }).then((found) => {
      if (found !== "show" || img.dataset.src !== src || !img.isConnected) return;
      img.parentElement.removeAttribute("data-veil");
      put(img);
    });
  }
}
function letGo(card) {
  for (const img of card.querySelectorAll("img[src]")) {
    img.onload = null;
    img.removeAttribute("src");
    delete img.dataset.in;
  }
}

/**
 * `pieces`: all of them along the road (roadKept.js), `rows`: the hills as they lie in `behind`, `draw(key)`: has a hill drawn and laid out, now. Returns
 * { watch: the ref of every stand's button, open(stand, button) }.
 */
export function useRoadPictures({ pieces, rows, ready, scroll, bar, behind, draw }) {
  const show = useShelfViewer(useWho());
  const now = useRef({});
  now.current = { pieces, rows, draw, show };

  const all = useRef(null);
  all.current ??= new Set();
  const eye = useRef(null);
  useEffect(() => {
    if (!ready) return undefined;
    if (typeof IntersectionObserver === "undefined") return void all.current.forEach((card) => fetchIn(card));
    const one = new IntersectionObserver((reports) => reports.forEach(({ target, isIntersecting }) => (isIntersecting ? fetchIn : letGo)(target)), { root: scroll.current, rootMargin: NEAR });
    eye.current = one;
    all.current.forEach((card) => one.observe(card));
    return () => (one.disconnect(), (eye.current = null));
  }, [ready, scroll]);
  const watch = useCallback((card) => {
    all.current.add(card);
    eye.current?.observe(card);
    return () => (all.current.delete(card), eye.current?.unobserve(card));
  }, []);

  /** Where each one stands: its hill, and its stand's name. */
  const where = useMemo(() => {
    const found = new Map();
    rows.forEach((row, i) => (row.along ?? row.kept ?? []).forEach((stand) => stand.pieces.forEach((piece) => found.set(piece.key, { i, name: keyOf(row), stand: stand.key }))));
    return found;
  }, [rows]);
  const at = useRef(where);
  at.current = where;
  const cardOf = (piece) => { const spot = at.current.get(piece.key); return spot ? behind.current?.querySelector(`[data-stand="${spot.stand}"]`) ?? null : null; };

  /** This one lies on top of its stack, and its stand is in sight. */
  const come = (piece) => {
    const spot = at.current.get(piece.key);
    const hill = spot && behind.current?.children[spot.i];
    if (!hill) return;
    flushSync(() => now.current.draw(spot.name));
    const card = cardOf(piece);
    const node = scroll.current;
    const [box, over] = [(card ?? hill).getBoundingClientRect(), bar.current.offsetHeight];
    if (box.top < over + 6 || box.bottom > node.offsetHeight - 16) {
      hill.dataset.come = "yes"; // (it hangs there already)
      node.scrollTop += box.top + box.height / 2 - (over + node.offsetHeight) / 2;
    }
    if (!card) return;
    const img = card.querySelector("[data-pic] img");
    const src = smallPart(piece.item);
    if (img && src && img.dataset.src !== src) {
      img.dataset.src = src;
      img.toggleAttribute("data-mine", piece.mine);
      card.dataset.top = piece.key;
      card.toggleAttribute("data-plays", piece.kind === "video");
      const long = card.querySelector(".rm-long");
      if (long) long.textContent = piece.kind === "video" ? clockWords(piece.item.duration) : "";
    }
    fetchIn(card, true);
  };

  const open = useCallback((stand, card) => {
    if (card.querySelector("[data-pic][data-veil]")) return fetchIn(card, true);
    haptic("light");
    const along = now.current.pieces;
    const index = Math.max(0, along.findIndex((piece) => piece.key === (card.dataset.top ?? stand.pieces[0].key)));
    let [looked, late, asked] = [null, 0, []];
    const settle = () => {
      if (!late) return;
      clearTimeout(late);
      late = 0;
      come(looked);
    };
    const turned = () => {
      const next = upNow(asked, looked);
      asked = [];
      if (next === looked) return;
      clearTimeout(late);
      looked = next;
      late = setTimeout(settle, LATER);
    };
    /** The picture on the road that belongs to one of them. Asked again for the one that's up, it's on its way back: then it's there. */
    const nodeOf = (piece) => {
      if (looked) {
        if (!asked.length) queueMicrotask(turned);
        asked.push(piece);
        if (piece === looked) settle();
      }
      return cardOf(piece)?.querySelector("[data-pic]") ?? null;
    };
    // (The viewer gives the focus back to where it was, and the page would jump there: it goes to where they are now.)
    card.blur();
    const closed = () => (settle(), cardOf(looked)?.focus({ preventScroll: true }));
    const shown = now.current.show(along, index, nodeOf, closed);
    looked = along[index];
    return shown?.catch?.(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { watch, open };
}
