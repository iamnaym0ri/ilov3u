// A message keeps 4,000 characters (lib/chatItems.js). Longer words go as several messages, cut where a
// paragraph, a line, a sentence or at least a word ends, so nothing they wrote is ever lost.
const ENDS = [/\n\s*\n/g, /\n/g, /[.!?…]["”’)]?\s/g, /\s/g];

/** Whole characters only: never between the two halves of an emoji. */
const whole = (text, at) => (/[\uD800-\uDBFF]/.test(text[at - 1] ?? "") && /[\uDC00-\uDFFF]/.test(text[at] ?? "") ? at - 1 : at);

/** `body` in parts of at most `max`, in order; one part when it fits. */
export function partsOf(body, max) {
  const parts = [];
  let rest = body;
  while (rest.length > max) {
    const page = rest.slice(0, max + 1);
    let cut = 0;
    for (const end of ENDS) {
      // The last place it ends in the page's second half; a cut near the top would leave a stub.
      for (const match of page.matchAll(end)) if (match.index + match[0].trimEnd().length <= max) cut = Math.max(cut, match.index + match[0].trimEnd().length);
      if (cut > max / 2) break;
      cut = 0;
    }
    if (!cut) cut = whole(rest, max);
    parts.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }
  if (rest || !parts.length) parts.push(rest);
  return parts.filter((part, i, all) => part || all.length === 1);
}
