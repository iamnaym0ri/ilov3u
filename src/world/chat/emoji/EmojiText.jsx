// The couple's own emoji where they're used (request 409): inline at text height, big when a
// message is only one to three of them, on a reaction. One that's gone, or whose picture isn't on
// this phone yet, reads as its words, `:name:` (a reaction without a name as a little ✧).
import { createContext, useContext, useState } from "react";
import { bigEmoji, emojiParts, reactionEmojiId } from "../../../../shared/emoji.js";
import { useOurEmoji } from "../../../lib/emoji.js";
import "./emoji.css";

const NONE = { list: [], byId: new Map(), byName: new Map(), loading: false };
const OursContext = createContext(NONE);

/** The space's emoji for everything inside the chat (read once, here). */
export function OurEmojiProvider({ children, enabled = true }) {
  const ours = useOurEmoji({ enabled });
  return <OursContext.Provider value={ours}>{children}</OursContext.Provider>;
}
export const useOurs = () => useContext(OursContext);

export function EmojiImg({ emoji, name, className = "cemoji" }) {
  const [broken, setBroken] = useState(false);
  if (!emoji || broken) return `:${name}:`;
  return <img className={className} src={emoji.url} alt={`:${name}:`} title={`:${name}:`} draggable="false" decoding="async" onError={() => setBroken(true)} />;
}

/** A message's words with the emoji it means drawn in. `big`: pieces already known to be only emoji. */
export function EmojiText({ text, map, big = false }) {
  const ours = useOurs();
  const parts = emojiParts(text, map, ours.byId);
  if (parts.length === 1 && typeof parts[0] === "string") return parts[0];
  return parts.map((part, i) =>
    typeof part === "string" ? part : <EmojiImg key={i} emoji={ours.byId.get(part.id)} name={part.name} className={big ? "cemoji cemoji--big" : "cemoji"} />,
  );
}

/** Whether a message's words are only one to three of the space's emoji (they show big). */
export function useBigEmoji(text, map) {
  const ours = useOurs();
  return Boolean(map) && bigEmoji(emojiParts(text, map, ours.byId));
}

/** A reaction as it shows: one of ours as its picture, any other as it is. */
export function ReactionGlyph({ reaction }) {
  const ours = useOurs();
  const id = reactionEmojiId(reaction);
  if (!id) return reaction;
  const emoji = ours.byId.get(id);
  return emoji ? <EmojiImg emoji={emoji} name={emoji.name} className="cemoji cemoji--reaction" /> : <span className="cemoji-gone">✧</span>;
}

/** A reaction's words, for VoiceOver and the reactions label. */
export function useReactionWords() {
  const ours = useOurs();
  return (reaction) => {
    const id = reactionEmojiId(reaction);
    if (!id) return reaction;
    const emoji = ours.byId.get(id);
    return emoji ? `:${emoji.name}:` : "✧";
  };
}
