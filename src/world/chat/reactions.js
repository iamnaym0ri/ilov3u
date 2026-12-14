// The hold menu's quick reactions: 💔 😭 🤭 🥺 ✨ 😍 💀, then "+" for any emoji from
// Apple's own emoji keyboard. The row learns: the reactions someone uses most move in, most used first,
// counted from their own reactions in the chat (so it follows them from phone to phone). The red
// heart isn't in the row: a double-tap gives that.

import { reactionEmojiId } from "../../../shared/emoji.js";

export const DEFAULT_REACTIONS = Object.freeze(["💔", "😭", "🤭", "🥺", "✨", "😍", "💀"]);
const SIZE = DEFAULT_REACTIONS.length;
const isHeartReaction = (emoji) => emoji === "♥" || emoji === "❤️";
const rank = (emoji) => {
  const at = DEFAULT_REACTIONS.indexOf(emoji);
  return at === -1 ? DEFAULT_REACTIONS.length : at;
};

/**
 * The row for `me`: their most used reactions (twice or more) first, then the defaults in order,
 * seven in all. Their current reaction on the held message is always there (so it can be taken back).
 */
export function quickReactions(messages, me, current = null) {
  const counts = new Map();
  for (const message of messages ?? []) {
    const emoji = message?.reactions?.[me];
    // One of the couple's own emoji (request 409) has its own row in the hold menu.
    if (typeof emoji === "string" && emoji && !isHeartReaction(emoji) && !reactionEmojiId(emoji)) counts.set(emoji, (counts.get(emoji) ?? 0) + 1);
  }
  const favourites = [...counts]
    .filter(([, n]) => n >= 2)
    // Equally loved: one of the defaults first (where it always sat), then the rest as found.
    .sort((a, b) => b[1] - a[1] || rank(a[0]) - rank(b[0]))
    .map(([emoji]) => emoji);
  const row = [...new Set([...favourites, ...DEFAULT_REACTIONS])].slice(0, SIZE);
  if (current && !isHeartReaction(current) && !reactionEmojiId(current) && !row.includes(current)) row[SIZE - 1] = current;
  return row;
}

const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

/** The first emoji in what the keyboard typed (a whole one: skin tones, ZWJ families, flags), or null. */
export function firstEmoji(text) {
  const value = String(text ?? "");
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)) {
      if (EMOJI.test(segment)) return segment;
    }
    return null;
  }
  const match = value.match(/\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|️|‍\p{Extended_Pictographic})*/u);
  return match ? match[0] : null;
}
