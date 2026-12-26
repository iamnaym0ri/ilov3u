// The couple's own emoji inside the field they write in: each is one picture among the letters, so the caret steps over
// it, one backspace takes it and it copies as its name. The words themselves keep `:name:` for it, as every message does
// (shared/emoji.js), so nothing about sending, editing or an older phone changes.

const TOKEN = /:([a-z0-9_]{2,20}):/gi;

const nameOf = (node) => (node?.nodeName === "IMG" ? (node.dataset.emoji ?? null) : null);
export const isEmojiNode = (node) => Boolean(nameOf(node));

/** One of them, as the field shows it. */
export function emojiNode(emoji) {
  const img = document.createElement("img");
  img.className = "cemoji cemoji--field";
  img.dataset.emoji = emoji.name;
  img.alt = `:${emoji.name}:`;
  img.draggable = false;
  img.decoding = "sync";
  img.src = emoji.url;
  return img;
}

/** The words a picture stands for. A space first where the letters before it would swallow its colon (`10:30` then `:nap:`). */
export const wordsOf = (node, before) => `${/:[a-z0-9_]{2,20}$/.test(before) ? " " : ""}:${nameOf(node)}:`;

/** `text` as nodes: its letters, and a picture for each `:name:` that is one of `byName`. */
function nodesOf(text, byName) {
  const out = [];
  let last = 0;
  let match;
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(text))) {
    const emoji = byName?.get(match[1].toLowerCase());
    if (!emoji) {
      TOKEN.lastIndex -= 1; // its last colon may be the next one's first
      continue;
    }
    if (match.index > last) out.push(document.createTextNode(text.slice(last, match.index)));
    out.push(emojiNode(emoji));
    last = match.index + match[0].length;
  }
  if (!out.length) return null;
  if (last < text.length) out.push(document.createTextNode(text.slice(last)));
  return out;
}

/** Puts `text` in the field, its emoji drawn. */
export function fillField(field, text, byName) {
  const nodes = nodesOf(text ?? "", byName);
  if (nodes) field.replaceChildren(...nodes);
  else field.textContent = text ?? "";
}

/** Draws every `:name:` typed or pasted as letters; the caret stays where it was among the words. */
export function drawTyped(field, byName) {
  if (!byName?.size) return false;
  const selection = window.getSelection?.();
  let drawn = false;
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (const text of texts) {
    const nodes = nodesOf(text.data, byName);
    if (!nodes) continue;
    const here = selection?.focusNode === text ? selection.focusOffset : -1;
    // Where the caret comes to stand: after as many letters (a picture counts as its name) as before.
    let at = 0;
    let after = null;
    for (const node of nodes) {
      const length = nameOf(node) ? nameOf(node).length + 2 : node.data.length;
      if (here >= 0 && here <= at + length) {
        after = nameOf(node) ? [node, null] : [node, here - at];
        break;
      }
      at += length;
    }
    text.replaceWith(...nodes);
    if (after) {
      const range = document.createRange();
      if (after[1] === null) range.setStartAfter(after[0]);
      else range.setStart(after[0], after[1]);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    nodes.filter(nameOf).forEach((node) => node.classList.add("cemoji--fresh"));
    drawn = true;
  }
  return drawn;
}

// Where the caret was when the field let go of the keyboard: the list puts its emoji there, and its backspace takes from
// there. (A live range: it follows whatever changes in the field.)
const places = new WeakMap();
export function keepPlace(field) {
  const selection = window.getSelection?.();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (field.contains(range.commonAncestorContainer)) places.set(field, range.cloneRange());
}
function placeIn(field) {
  if (document.activeElement === field) keepPlace(field);
  const kept = places.get(field);
  if (kept && field.contains(kept.commonAncestorContainer)) return kept;
  const end = document.createRange();
  end.selectNodeContents(field);
  end.collapse(false);
  places.set(field, end);
  return end;
}
function settle(field, range) {
  range.collapse(true);
  places.set(field, range);
  if (document.activeElement === field) {
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range.cloneRange());
  }
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
}

/** The keyboard back in the field, the caret where it was left (or after what the list put there meanwhile). */
export function takeUp(field) {
  if (!field) return;
  if (field.contentEditable !== "true") return field.focus({ preventScroll: true });
  const place = document.activeElement === field ? null : placeIn(field).cloneRange();
  field.focus({ preventScroll: true });
  if (!place) return;
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(place);
  places.set(field, place);
}

/** The words before the caret (a picture as one space), for what's being typed there. */
export function wordsBefore(field) {
  const caret = placeIn(field);
  const range = document.createRange();
  range.selectNodeContents(field);
  range.setEnd(caret.endContainer, caret.endOffset);
  const copy = range.cloneContents();
  copy.querySelectorAll("img").forEach((img) => img.replaceWith(" "));
  copy.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  return copy.textContent.replace(/ /g, " ");
}

/** Puts one in at the caret, over the last `typed` letters (the `:na` it was found by). Returns its node. */
export function putEmoji(field, emoji, { typed = 0 } = {}) {
  const range = placeIn(field);
  range.deleteContents();
  if (typed && range.startContainer.nodeType === 3 && range.startOffset >= typed) {
    range.setStart(range.startContainer, range.startOffset - typed);
    range.deleteContents();
  }
  const node = emojiNode(emoji);
  node.classList.add("cemoji--fresh");
  range.insertNode(node);
  range.setStartAfter(node);
  settle(field, range);
  // The line it's on stays in sight.
  node.scrollIntoView?.({ block: "nearest" });
  return node;
}

/** One backspace: the letter, emoji or line break before the caret. */
export function takeBack(field) {
  const range = placeIn(field);
  if (!range.collapsed) {
    range.deleteContents();
    return settle(field, range);
  }
  let { startContainer: node, startOffset: at } = range;
  if (node.nodeType !== 3 || at === 0) {
    let before = node.nodeType === 3 ? node.previousSibling : node.childNodes[at - 1];
    while (before && ((before.nodeType === 3 && !before.data) || (before.nodeType === 1 && before.nodeName !== "BR" && !nameOf(before) && !before.childNodes.length))) before = before.previousSibling;
    if (!before) return undefined;
    if (before.nodeType !== 3) {
      if (before.lastChild) {
        range.selectNodeContents(before);
        range.collapse(false);
        places.set(field, range);
        return takeBack(field);
      }
      range.setStartBefore(before);
      before.remove();
      return settle(field, range);
    }
    node = before;
    at = before.data.length;
  }
  const letters = node.data.slice(0, at);
  const last = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(letters)].at(-1)?.segment : [...letters].at(-1);
  range.setStart(node, at - (last?.length ?? 1));
  range.setEnd(node, at);
  range.deleteContents();
  return settle(field, range);
}
