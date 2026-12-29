/** The last emoji somebody typed or pasted, whatever it's made of ("" when there's none in it). */
export function oneEmoji(text) {
  const clean = String(text ?? "").trim();
  if (!clean) return "";
  const parts = globalThis.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(clean)].map((part) => part.segment) : [...clean];
  return parts.findLast((part) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(part))?.slice(0, 16) ?? "";
}
