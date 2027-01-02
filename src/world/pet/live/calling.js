// Its name, as somebody calls it: the last vowel goes on and on ("biscuiiit!", "mochiii!"), and every letter is a little bigger than the
// one before, up to the one that's called loudest. For the bubble at the edge of the screen (CallBubble.jsx). Pure: scripts/test-pet-two-life.mjs
const graphemes = (text) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text), (s) => s.segment) : Array.from(text));
const plain = (one) => one.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const isVowel = (one) => "aeiouy".includes(plain(one)) && plain(one) !== "";
const isLetter = (one) => /^\p{Script=Latin}/u.test(one);

/** Which letter goes on: the last vowel; or the one before a silent e ("duuuke"). -1: none (then it's only called out). */
export function longest(letters) {
  const at = letters.findLastIndex(isVowel);
  if (at < 2 || letters[at].toLowerCase() !== "e" || letters.slice(at + 1).some(isLetter)) return at;
  const before = letters[at - 1];
  if (isVowel(before) || !isLetter(before)) return at;
  const other = letters.slice(0, at).findLastIndex(isVowel);
  return other >= 0 && at - other <= 2 ? other : at;
}
/** [{ one, big, up }]: each letter, how big (1: as written) and how high it stands (in ems). */
export function calling(name) {
  const letters = graphemes(String(name ?? "").trim());
  if (!letters.length) return [];
  const at = longest(letters);
  const more = at < 0 ? 0 : letters.length > 9 ? 1 : 2;
  const all = at < 0 ? letters : [...letters.slice(0, at + 1), ...Array(more).fill(letters[at].toLowerCase()), ...letters.slice(at + 1)];
  const peak = at < 0 ? all.length - 1 : at + more;
  const out = all.map((one, n) => {
    const near = n <= peak ? (peak ? n / peak : 1) : 1 - (n - peak) * 0.16;
    return { one, big: +(0.86 + 0.34 * Math.max(0, near) ** 1.6).toFixed(3), up: +(0.16 * Math.sin((Math.PI * Math.min(1, (n + 1) / (peak + 2))) / 1.15)).toFixed(3) };
  });
  return [...out, { one: "!", big: 1.14, up: 0.05 }];
}
