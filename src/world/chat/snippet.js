// A message in a few words (a quote, the composer's "replying to", a notification's stand-in) and a
// signal message's signal. Plain functions, so tests can read them (scripts/test-chat-port.mjs);
// Message.jsx re-exports both. A spoiler or a view-once is never given away here (the source app's rule).
import { namedTap, tapByKey } from "../../../shared/taps.js";
import { mediaItems } from "../../lib/chatItems.js";

/** A signal message's signal: one of the seven, or one the two of them named (its words came inside it). */
export const tapOf = (message) => tapByKey[message.body] ?? (message.signal ? namedTap(message.body, message.signal) : null);

/** A few words for a message, as a quote or a notification would say it. */
export function snippetOf(message) {
  if (!message) return "";
  if (message.locked) return "…";
  if (message.kind !== "deleted" && message.once) {
    const items = mediaItems(message);
    const what = !items.length ? "" : items.length > 1 ? " photos" : items[0]?.type === "video" ? " video" : " photo";
    return `① view once${what}`;
  }
  if (message.kind !== "deleted" && (message.spoiler || message.spoilerCaption)) return "✦ a spoiler";
  switch (message.kind) {
    case "deleted":
      return "original message was deleted";
    case "text":
      return message.body;
    case "image": {
      const items = message.media?.items ?? [message.media ?? {}];
      const count = message.media?.count ?? items.length;
      const videos = items.filter((item) => item?.type === "video").length;
      const what = count > 1 ? `${count} ${videos === count ? "videos" : "photos"}` : videos ? "a video" : "a photo";
      return `${videos === count && count ? "🎬" : "📷"} ${message.body ? message.body : what}`;
    }
    case "gif":
      return "a GIF";
    case "sticker":
      return "a sticker";
    case "voice":
      return "🎙️ a voice note";
    case "tap": {
      const tap = tapOf(message);
      return `${tap?.emoji ?? "♡"} ${tap?.label ?? ""}`;
    }
    case "song":
      return "🎵 a song";
    default:
      return "a message";
  }
}
