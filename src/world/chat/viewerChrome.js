// What stands round a picture in the full-screen viewer (round 13): who sent it and when, at the top; at the foot the words
// it came with, a strip of small pictures when there are several, a film's line and two or three things to do; the rest
// behind "…". The page's own viewer draws it here, the app's in Swift (ViewerBars.swift), alike.
import { haptic } from "../../lib/native.js";
import { SIZES, cleanActions } from "./viewerRules.js";
import { FILLS, icon } from "./viewerIcons.js";

const made = (tag, className, rest = {}) => Object.assign(document.createElement(tag), { className, ...rest });
const press = (className, name, label, size) => {
  const node = made("button", className, { type: "button", innerHTML: icon(name, size) });
  node.setAttribute("aria-label", label);
  return node;
};
const AROUND = 30; // of a long row only the small ones near the open picture are in the page

/**
 * `slides`: as the viewer has them (the same list, it may grow). `once`: the note instead of anything to do. `onClose`,
 * `onGo(i)`, `onAct(id)`; `mark(i)`: whether a small one wears the little ribbon (it's kept).
 * Returns { node, line: where a film's line goes, draw(i, about, actions), shutMenu() }.
 */
export function makeChrome({ slides, once = false, onClose, onGo, onAct, mark = null }) {
  const node = made("div", "pv");
  const top = made("header", "pv-top");
  const close = press("pv-round", "close", "close");
  const who = made("p", "pv-who");
  const more = press("pv-round", "more", "more");
  more.setAttribute("aria-haspopup", "menu");
  top.append(close, who, more);
  const foot = made("footer", "pv-foot");
  const words = made("button", "pv-words", { type: "button" });
  const line = made("div", "pv-line");
  const strip = made("div", "pv-strip");
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", "all of them");
  const row = made("div", "pv-row");
  const note = made("p", "pv-once", { innerHTML: `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3.1 2.3"/><path d="M10.4 9.2 12.6 7.8V16.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>view once · it’s gone when you close it</span>` });
  foot.append(words, line, strip, once ? note : row);
  node.append(top, foot);
  let menu = null, at = 0, shown = { more: [] };

  close.addEventListener("click", () => onClose());
  words.addEventListener("click", () => words.toggleAttribute("data-whole"));
  const act = (one) => {
    haptic("light");
    onAct(one.id);
  };

  // ---------- "…" ----------
  function shutMenu() {
    if (!menu) return false;
    const gone = menu;
    menu = null;
    more.setAttribute("aria-expanded", "false");
    gone.dataset.leaving = "";
    setTimeout(() => gone.remove(), 160);
    return true;
  }
  function openMenu() {
    menu = made("div", "pv-over");
    const list = made("div", "pv-menu");
    list.setAttribute("role", "menu");
    for (const one of shown.more) {
      const item = made("button", "pv-item", { type: "button" });
      item.setAttribute("role", "menuitem");
      if (one.danger) item.dataset.danger = "";
      const say = (text) => (item.innerHTML = `<span></span>${icon(one.icon, 21)}`, (item.firstChild.textContent = text));
      say(one.label);
      item.addEventListener("click", () => {
        // (What can't be taken back asks once, in its own place.)
        if (one.ask && !("sure" in item.dataset)) {
          haptic("light");
          item.dataset.sure = "";
          return void say(one.ask);
        }
        shutMenu();
        act(one);
      });
      list.append(item);
    }
    menu.append(list);
    menu.addEventListener("click", (event) => event.target === menu && shutMenu());
    node.append(menu);
    more.setAttribute("aria-expanded", "true");
    list.querySelector("button")?.focus({ preventScroll: true });
  }
  more.addEventListener("click", () => {
    haptic("light");
    if (!shutMenu()) openMenu();
  });

  // ---------- the small pictures ----------
  let from = -1, drawn = 0;
  function drawStrip(index) {
    const many = slides.length > 1 && !once;
    strip.hidden = !many;
    if (!many) return;
    const start = Math.max(0, index - AROUND), end = Math.min(slides.length, index + AROUND + 1), step = SIZES.small + SIZES.gap;
    if (start !== from || drawn !== end - start) {
      from = start;
      drawn = end - start;
      strip.replaceChildren(
        ...slides.slice(start, end).map((slide, k) => {
          const one = made("button", "pv-small", { type: "button" });
          one.dataset.at = start + k;
          one.dataset.type = slide.type;
          const src = slide.thumb ?? slide.poster ?? (slide.type === "video" ? null : slide.src);
          if (src) one.append(made("img", "", { src, alt: "", draggable: false, decoding: "async" }));
          if (mark) one.insertAdjacentHTML("beforeend", `<i class="pv-dot" aria-hidden="true">${icon("ribbon", 11)}</i>`);
          one.addEventListener("click", () => onGo(start + k));
          return one;
        }),
      );
      strip.style.setProperty("--before", `${start * step}px`);
      strip.style.setProperty("--after", `${(slides.length - end) * step}px`);
    }
    for (const one of strip.children) {
      const i = Number(one.dataset.at), kept = Boolean(mark?.(i));
      one.toggleAttribute("data-kept", kept);
      if (i === index) one.setAttribute("aria-current", "true");
      else one.removeAttribute("aria-current");
      one.setAttribute("aria-label", `${slides[i].type === "video" ? "video" : "picture"} ${i + 1} of ${slides.length}${kept ? ", kept" : ""}`);
    }
    // (The open one in the middle; where they all fit nothing moves.)
    const here = index * step + SIZES.small / 2;
    const go = () => strip.scrollTo({ left: here + (parseFloat(getComputedStyle(strip).paddingLeft) || 0) - strip.clientWidth / 2, behavior: strip.dataset.set ? "smooth" : "instant" });
    if (strip.clientWidth) go();
    else requestAnimationFrame(go);
    strip.dataset.set = "1";
  }

  // ---------- the things to do ----------
  let told = "", sure = 0, last = [];
  const calm = () => {
    clearTimeout(sure);
    for (const button of row.children) delete button.dataset.sure;
    drawRow(last);
  };
  function drawRow(main) {
    last = main;
    const key = JSON.stringify(main.map(({ on: _, label: _l, text: _t, ...one }) => one)); // eslint-disable-line no-unused-vars
    if (key !== told) {
      told = key;
      row.replaceChildren(
        ...main.map((one) => {
          const button = press(one.text ? "pv-act pv-act--words" : "pv-act", one.icon, one.label, 22);
          if (one.danger) button.dataset.danger = "";
          if (FILLS.includes(one.icon)) button.dataset.fills = "";
          if (one.text) button.append(made("span", ""));
          button.addEventListener("click", () => {
            // (What asks first asks in its own words, for a moment.)
            if (one.ask && one.text && !("sure" in button.dataset)) {
              haptic("light");
              button.dataset.sure = "";
              button.lastChild.textContent = one.ask;
              button.setAttribute("aria-label", one.ask);
              sure = setTimeout(calm, 3200);
              return;
            }
            clearTimeout(sure);
            act(one);
          });
          return button;
        }),
      );
    }
    main.forEach((one, i) => {
      const button = row.children[i];
      if (typeof one.on === "boolean") button.setAttribute("aria-pressed", one.on);
      else button.removeAttribute("aria-pressed");
      if ("sure" in button.dataset) return;
      button.setAttribute("aria-label", one.label);
      if (one.text) button.lastChild.textContent = one.text;
    });
    row.hidden = !main.length;
  }

  function draw(index, about, actions) {
    const moved = index !== at;
    at = index;
    const said = about ?? {};
    who.replaceChildren(...[["b", said.who], ["span", said.when]].filter(([, text]) => text).map(([tag, text]) => made(tag, "", { textContent: text })));
    const text = once ? "" : (said.words ?? "");
    if (words.textContent !== text) {
      words.textContent = text;
      words.removeAttribute("data-whole");
      if (moved && text) words.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    }
    words.hidden = !text;
    line.hidden = slides[index]?.type !== "video";
    const { main, more: rest } = cleanActions(once ? null : actions);
    if (moved) {
      shutMenu();
      told = ""; // (another picture's buttons are new ones: nothing asked before counts for it)
      clearTimeout(sure);
    }
    shown = { more: rest };
    more.style.visibility = rest.length ? "" : "hidden";
    drawRow(main);
    drawStrip(index);
  }
  return { node, line, draw, shutMenu, hasMenu: () => Boolean(menu) };
}
