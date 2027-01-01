// Selectors a browser can look up by name (round 13). It keeps its rules sorted by the class, tag or attribute a selector ends
// in, and tries on an element only those that carry its names. One that ends in `:is(.a, .b)` has no name to be sorted by: it's
// tried on every element of the app, and there were four hundred of them. `.a, .b` says the very same, if all in the brackets
// weigh the same: only then it's written out. For the build (vite.config.js) and the lab; the stylesheets stay as they're written.
// Pure: no DOM.

/** Splits at the commas that stand in no bracket. */
function parts(text) {
  const out = [];
  let [deep, from] = [0, 0];
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"' || c === "'") i = text.indexOf(c, i + 1);
    else if (c === "\\") i += 1;
    else if (c === "(" || c === "[") deep += 1;
    else if (c === ")" || c === "]") deep -= 1;
    else if (c === "," && !deep) (out.push(text.slice(from, i).trim()), (from = i + 1));
    if (i < 0) return null;
  }
  out.push(text.slice(from).trim());
  return out;
}
/** Where the last compound of a selector begins (after its last space, >, + or ~). */
function lastFrom(text) {
  let deep = 0;
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const c = text[i];
    if (c === ")" || c === "]") deep += 1;
    else if (c === "(" || c === "[") deep -= 1;
    else if (!deep && /[\s>+~]/.test(c)) return i + 1;
  }
  return 0;
}
const PSEUDO = /:(?:active|hover|focus|focus-visible|focus-within|disabled|enabled|checked|empty|first-child|last-child|only-child|link|visited|placeholder-shown|nth-(?:last-)?child\([\dn+ -]+\))(?![\w(-])/g;
/** What a selector weighs, as [ids, classes, tags]; null: something in it can't be weighed here (:not, :has, a star …). */
export function weightOf(one) {
  const n = [0, 0, 0];
  for (let rest of one.split(/\s*[\s>+~]\s*(?![^[(]*[\])])/)) {
    const take = (test, at) => (rest = rest.replace(test, () => ((n[at] += 1), "")));
    if (!rest) return null;
    if (rest[0] === "*") rest = rest.slice(1);
    take(/\[[^\]]*\]/g, 1);
    take(PSEUDO, 1);
    take(/#[\w-]+/g, 0);
    take(/\.[\w-]+/g, 1);
    take(/^[a-z][\w-]*/i, 2);
    if (rest) return null;
  }
  return n;
}
const joined = (one) => /[\s>+~]/.test(one.replace(/\[[^\]]*\]|\([^)]*\)/g, "")); // (more than one compound)
/** Everything in the brackets as heavy as the heaviest, or null: a class said twice weighs twice, and `:not(_)`, which is always
    true, weighs as much as a tag. */
function level(list) {
  const weights = list.map(weightOf);
  if (weights.includes(null)) return null;
  const most = weights.reduce((a, b) => ([0, 1, 2].map((i) => a[i] - b[i]).find(Boolean) >= 0 ? a : b));
  const out = list.map((one, i) => {
    const [ids, classes, tags] = weights[i].map((n, at) => most[at] - n);
    if (ids || classes < 0 || tags < 0) return null;
    const name = /\.[\w-]+/.exec(one)?.[0];
    return `${name && classes ? one.replace(name, name.repeat(1 + classes)) : one + ":not(._)".repeat(classes)}${":not(_)".repeat(tags)}`;
  });
  return out.includes(null) ? null : out;
}
/** The compound that begins at `at` begins with `:is(`: what to write for each in it, or null. */
function opened(selector, at) {
  if (!selector.startsWith(":is(", at)) return null;
  let [deep, end] = [0, at + 3];
  for (; end < selector.length; end += 1) {
    const c = selector[end];
    if (c === "(" || c === "[") deep += 1;
    else if ((c === ")" || c === "]") && !(deep -= 1)) break;
  }
  const [before, inside, after] = [selector.slice(0, at), parts(selector.slice(at + 4, end)), selector.slice(end + 1)];
  const list = inside && level(inside);
  if (!list || /^[\w-]/.test(after)) return null;
  // (`.a :is(.b .c)` isn't `.a .b .c`: more than one compound only where nothing can stand in between.)
  if (list.some(joined) && !/^((html|:root)[^\s>+~]*\s+)?$/.test(before)) return null;
  return list.map((one) => `${before}${one}${after}`);
}
const MOST = 40; // (never more than this out of one)
/** One selector without a comma, written out: the list of what it stands for ([itself] where there's nothing to gain). */
export function written(selector) {
  if (!selector.includes(":is(")) return [selector];
  const at = lastFrom(selector);
  let found = opened(selector, at);
  // It ends in no name at all (`.a *`, `.a ::before`): then the names before it let the browser pass over it quickly.
  if (!found && /^(\*|:not\(|::)/.test(selector.slice(at)))
    for (let to = at; to > 0 && !found; ) {
      const head = selector.slice(0, to).replace(/[\s>+~]+$/, "");
      to = lastFrom(head);
      found = opened(selector, to);
    }
  if (!found) return [selector];
  const all = found.flatMap(written);
  return all.length > MOST ? [selector] : all;
}
/** A whole selector list. */
export function plain(list) {
  if (!list.includes(":is(")) return list;
  return parts(list)?.flatMap(written).join(", ") ?? list;
}

/** A whole stylesheet: only what stands before a `{` changes, and nothing in @keyframes. */
export function plainCss(css) {
  if (!css.includes(":is(")) return css;
  let [out, from, frames] = ["", 0, 0]; // (`frames`: how deep in @keyframes)
  const deep = [];
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? css.length : end + 1;
    } else if (c === '"' || c === "'") {
      for (i += 1; i < css.length && css[i] !== c; i += 1) if (css[i] === "\\") i += 1;
    } else if (c === "\\") i += 1;
    else if (c === "(" ) {
      // (An address may hold anything.)
      if (/url$/i.test(css.slice(i - 3, i))) i = Math.max(i, css.indexOf(")", i));
    } else if (c === "{") {
      const head = css.slice(from, i);
      const said = head.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));
      const name = said.trim();
      const moving = /^@(-\w+-)?keyframes\b/i.test(name);
      if (!frames && name && !name.startsWith("@") && name.includes(":is(")) {
        const first = said.length - said.trimStart().length;
        const last = said.trimEnd().length;
        // (With a comment in the middle of it, it stays as it is.)
        out += head.slice(first, last).includes("/*") ? head : head.slice(0, first) + plain(name) + head.slice(last);
      } else out += head;
      out += "{";
      deep.push(moving);
      frames += moving;
      from = i + 1;
    } else if (c === "}" || c === ";") {
      out += css.slice(from, i + 1);
      from = i + 1;
      if (c === "}") frames -= deep.pop() ?? 0;
    }
  }
  return out + css.slice(from);
}
