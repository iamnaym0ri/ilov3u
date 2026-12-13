// Fancy letters out, plain letters in (lists/71 section 2): design fields only (the shrine's name,
// caption and pin titles, the profile's nickname), never chat messages, letters or notes. Fancy
// letters come from fonts, which are a design choice, not from a "font keyboard": the field takes
// the plain letters, and the hint says where the style lives.
//
// What it does, on input and again on render (an older phone's text, a pasted one):
// - NFKC: the maths letters (𝓫𝐛𝔟𝕓), fullwidth (ｂ), circled (ⓑ) and squared (🄱) letters become
//   plain ones;
// - a small map for what NFKC keeps: small capitals (ʙᴜɴ) and the negative circled and negative
//   squared capitals (🅑, 🅱), as the plain lower-case letters someone typed them for (🅱️ with its
//   emoji selector is an emoji, and stays);
// - the decorative combining marks go: strike-through and underline overlays (b̶ b̲), slashes,
//   overlines and the enclosing circles and squares.
// Kept as they are: accents (Zoë), every script (李, محمد), emoji with their variation selectors and
// keycaps (❤️, 1️⃣) and flags (🇫🇷).

const SMALL_CAPS = {
  ᴀ: "a", ʙ: "b", ᴄ: "c", ᴅ: "d", ᴇ: "e", ꜰ: "f", ɢ: "g", ʜ: "h", ɪ: "i", ᴊ: "j", ᴋ: "k", ʟ: "l", ᴍ: "m",
  ɴ: "n", ᴏ: "o", ᴘ: "p", ǫ: "q", ʀ: "r", ꜱ: "s", ᴛ: "t", ᴜ: "u", ᴠ: "v", ᴡ: "w", ʏ: "y", ᴢ: "z",
};

// Negative circled (U+1F150..1F169) and negative squared (U+1F170..1F189) capitals A..Z.
const NEGATIVE = [0x1f150, 0x1f170];

// Combining marks that only decorate: overlays (U+0334..0338), underlines and overlines (U+0305,
// U+0332, U+0333, U+033F), and the enclosing marks (U+20DD..20E0, U+20E2, U+20E4, U+0488, U+0489).
// U+20E3 (the keycap) is kept after an emoji's variation selector (1️⃣) and dropped elsewhere.
const DECORATION = /[\u0334-\u0338\u0305\u0332\u0333\u033f\u20dd-\u20e0\u20e2\u20e4\u0488\u0489]|(?<!\ufe0f)\u20e3/gu;

/** `text` with fancy letters made plain (see above). Anything that isn't a string becomes "". */
export function plainLetters(text) {
  if (typeof text !== "string" || !text) return "";
  let out = "";
  const chars = [...text.normalize("NFKC")];
  chars.forEach((char, i) => {
    const code = char.codePointAt(0);
    const negative = NEGATIVE.find((start) => code >= start && code < start + 26);
    // 🅰️ 🅱️ 🅾️ 🅿️ with their emoji selector are emoji, and stay.
    if (negative !== undefined && chars[i + 1] !== "\ufe0f") out += String.fromCharCode(97 + code - negative);
    else out += SMALL_CAPS[char] ?? char;
  });
  return out.replace(DECORATION, "").normalize("NFC");
}

/** Whether `text` had fancy letters (so the field can say where styles come from). */
export function hadFancyLetters(text) {
  return typeof text === "string" && plainLetters(text) !== text.normalize("NFC");
}

/** The hint under a design field that just lost its fancy letters. */
export const FANCY_HINT = "fancy letters come from fonts: pick one in style";
