// The keyboard slides the page; it never squeezes it (lists/146). The app (ios/App/App/KeyboardSlide.swift)
// moves the whole web view with the keyboard, in the keyboard's own time and curve, and asks here how far:
// enough for the field being typed in, and the button that sends it, to stand above the keyboard, and not
// a point more. Nothing is laid out again, so closing the keyboard puts back exactly what was there.
//
// A sheet keeps its top on screen (its save button is there): it slides as far as that lets it, and what's
// still missing its own contents scroll. The chat's writing row rides the keyboard by itself
// (world/chat/keyboard.js): here it asks for nothing.
//
// App builds before 1.0 (16) have no KeyboardSlide: there the web view is resized, as it was, and none of
// this runs.

const GAP = 12; // points between what's typed in and the keyboard
const BACK_MS = 340; // the sheet's contents are back where they were by then
const FIELDS =
  "textarea, [contenteditable=''], [contenteditable='true'], input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color], [type=image], [type=hidden], [type=date], [type=time], [type=datetime-local])";

/** Whether this app slides its page for the keyboard. */
export const pageSlides = () => Boolean(globalThis.window?.webkit?.messageHandlers?.keyboardSlide);

/**
 * How far the page goes up, and how far the sheet's contents scroll on. All in points from the page's top.
 * `height`: the page's. `overlap`: how much of it the keyboard covers. `safeTop`: the status bar's.
 * `field`: { top, bottom } of what's typed in. `line`: the one being written, for a field too tall to show whole.
 * `send`: { top, bottom } of its button, if that's under it. `sheet`: { top, body } of the sheet it's in and
 * of the part that scrolls.
 */
export function slideFor({ height, overlap, safeTop = 0, field, line = null, send = null, sheet = null }) {
  if (!(overlap > 0) || !field) return { slide: 0, scroll: 0 };
  const edge = height - overlap;
  // The highest the field may go: under the status bar, or under the sheet's own title and save.
  const least = sheet ? sheet.body + Math.min(0, safeTop - sheet.top) + 4 : safeTop + GAP;
  const room = edge - GAP - least;
  let { top, bottom } = field;
  if (bottom - top > room && line) ({ top, bottom } = line);
  if (send && send.bottom > bottom && send.bottom - top <= room) bottom = send.bottom;
  const need = Math.max(0, Math.min(bottom + GAP - edge, Math.max(0, top - least)));
  if (!sheet) return { slide: Math.round(need), scroll: 0 };
  const slide = Math.round(Math.min(need, Math.max(0, sheet.top - safeTop)));
  return { slide, scroll: Math.round(need) - slide };
}

// ---------- the page ----------
const box = (node) => {
  const { top, bottom, height } = node.getBoundingClientRect();
  return height ? { top, bottom } : null;
};

/** The line being written in a tall text area: the same words in the same lines, measured off the page. */
function lineOf(field) {
  if (!field.matches("textarea")) return null;
  const style = getComputedStyle(field);
  const copy = document.createElement("div");
  for (const name of ["font", "letterSpacing", "lineHeight", "padding", "border", "boxSizing", "textTransform"]) copy.style[name] = style[name];
  Object.assign(copy.style, { position: "fixed", left: "0", top: "0", visibility: "hidden", width: `${field.offsetWidth}px`, whiteSpace: "pre-wrap", overflowWrap: "break-word" });
  copy.textContent = `${field.value.slice(0, field.selectionEnd ?? field.value.length)}​`;
  document.body.append(copy);
  const tall = copy.offsetHeight - parseFloat(style.paddingBottom) - parseFloat(style.borderBottomWidth);
  copy.remove();
  const { top, bottom } = field.getBoundingClientRect();
  const under = Math.min(bottom, Math.max(top, top + tall - field.scrollTop));
  return { top: Math.max(top, under - (parseFloat(style.lineHeight) || 24)), bottom: under };
}

/** The sheet a field is in, and the part of it that scrolls. */
function sheetOf(field) {
  const panel = field.closest("[role=dialog], dialog");
  for (let node = field.parentElement; panel && node && panel.contains(node); node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node === panel ? null : { panel, body: node };
  }
  return null;
}

let kept = null; // the sheet that scrolls on: { panel, body, was, at, styles }
let asked = { overlap: 0, safeTop: 0 };

function putBack() {
  if (!kept) return;
  const { panel, body, was, at, styles } = kept;
  kept = null;
  const done = () => {
    if (kept?.body === body) return;
    [panel.style.height, body.style.paddingBottom] = styles;
  };
  if (!body.isConnected) return;
  // (Scrolled by hand since: it stays where they put it.)
  if (Math.abs(body.scrollTop - at) < 3) body.scrollTo({ top: was, behavior: "smooth" });
  setTimeout(done, BACK_MS);
}

function scrollOn({ panel, body }, by) {
  if (kept && kept.body !== body) putBack();
  if (!kept) {
    if (by <= 0) return;
    kept = { panel, body, was: body.scrollTop, at: 0, styles: [panel.style.height, body.style.paddingBottom] };
    // Room under its last line to scroll into. The sheet itself keeps its size.
    panel.style.height = `${panel.offsetHeight}px`;
    body.style.paddingBottom = `${parseFloat(getComputedStyle(body).paddingBottom) + asked.overlap}px`;
  }
  kept.at = Math.min(body.scrollTop + by, body.scrollHeight - body.clientHeight);
  body.scrollTo({ top: kept.at, behavior: "smooth" });
}

/** The app asks as the keyboard comes, changes or goes: `overlap` points of the page are under it. */
function answer(overlap, safeTop) {
  asked = { overlap, safeTop };
  const field = document.activeElement;
  if (!overlap || !field?.matches?.(FIELDS) || field.readOnly || field.closest(".chat, [data-rides-keyboard]")) {
    putBack();
    return 0;
  }
  const sheet = sheetOf(field);
  // Its form's button, wherever on the page that is, or the first run's main one.
  const button = [...(field.form?.elements ?? [])].find((one) => one.matches("[type=submit]")) ?? field.closest(".jy")?.querySelector(".jy-foot .app-signin__go");
  const { slide, scroll } = slideFor({
    height: window.innerHeight,
    overlap,
    safeTop,
    field: box(field),
    line: lineOf(field),
    send: button ? box(button) : null,
    sheet: sheet && { top: sheet.panel.getBoundingClientRect().top, body: sheet.body.getBoundingClientRect().top },
  });
  if (sheet) scrollOn(sheet, scroll);
  else putBack();
  return slide;
}

/** On, for as long as the app runs (main.jsx). */
export function startKeyboardSlide() {
  if (!pageSlides()) return;
  document.documentElement.classList.add("kb-slides");
  window.__ilov3uKeyboard = answer;
  const again = () => asked.overlap && window.webkit.messageHandlers.keyboardSlide.postMessage(null);
  // On to another field with the keyboard up; a line further down a long letter.
  document.addEventListener("focusin", (event) => event.target.matches?.(FIELDS) && again());
  document.addEventListener("input", (event) => event.target.matches?.("textarea") && again());
}
