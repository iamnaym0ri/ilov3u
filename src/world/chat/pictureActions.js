// What the full-screen viewer says about a picture and offers to do with it (round 13), out of the chat's and our memories'
// own data. Pure: whoever opens the viewer does the doing. The road and any other page can use the same.
// In the chat: a heart (on theirs), keep it in our memories, save it to the phone; behind "…" reply, keep all of them, share,
// and delete (one's own). On our memories: where it was said, take it out, save it; behind "…" share.
import { EMOJI_TOKEN } from "../../../shared/emoji.js";
import { isKept, keptOf } from "../../lib/kept.js";
import { dayLabel, timeOf } from "./when.js";

/** "today, 3:42 pm" */
export const whenOf = (iso, now = Date.now()) => (iso ? `${dayLabel(iso, now).toLowerCase()}, ${timeOf(iso)}` : "");

/** The words without the couple's own emoji, which only the page can draw. */
export const plainWords = (text, map = null) =>
  String(text ?? "")
    .replace(EMOJI_TOKEN, (all, name) => (map?.[name] ? "" : all))
    .replace(/[ \t]{2,}/g, " ")
    .trim();

/** Who, when and with which words. `name`: the sender's, or "you". Hidden words stay hidden. */
export const aboutMessage = (message, name, now) => ({ who: name ?? "", when: whenOf(message.createdAt, now), words: message.spoilerCaption || message.once ? "" : plainWords(message.body, message.emoji) });

const what = (slide) => (slide?.type === "video" ? "video" : slide?.type === "gif" ? "GIF" : "photo");
const saveIt = (slide) => ({ id: "save", icon: "save", label: `save this ${what(slide)} to your phone` });
const shareIt = { id: "share", icon: "share", label: "share" };

/**
 * One picture of a message. `parts`: every picture's part, `here`: this one's. `kept`: what of it is on the shelf
 * (lib/kept.js). `can`: { save, share, heart, reply, remove }: what this page and phone have a way for.
 */
export function chatActions({ slide, here, parts, kept, mine, hearted, can = {} }) {
  const many = parts.length > 1, on = isKept(kept, here), all = many && keptOf(kept, parts).length === parts.length;
  return {
    main: [
      !mine && can.heart && { id: "heart", icon: "heart", label: hearted ? "take your heart back" : "give it a heart", on: Boolean(hearted) },
      { id: "keep", icon: "memories", label: on ? `take this ${what(slide)} out of our memories` : `keep this ${what(slide)} in our memories`, text: on ? "in our memories" : many ? "keep this one" : "keep in our memories", on },
      can.save && saveIt(slide),
    ].filter(Boolean),
    more: [
      can.reply && { id: "reply", icon: "reply", label: "reply" },
      many && { id: "keep-all", icon: "memories", label: all ? `take all ${parts.length} out of our memories` : `keep all ${parts.length} in our memories` },
      can.share && shareIt,
      mine && can.remove && { id: "delete", icon: "trash", label: "delete", danger: true, ask: many ? `delete all ${parts.length} for both?` : "delete for both of us?" },
    ].filter(Boolean),
  };
}

/** One picture that's kept. `can`: { save, share, show (it came out of the chat) }. */
export function shelfActions({ slide, can = {} }) {
  return {
    main: [
      can.show && { id: "show", icon: "chat", label: "show it in the chat" },
      { id: "out", icon: "memories", label: `take this ${what(slide)} out of our memories`, text: "in our memories", on: true, ask: "take it out?" },
      can.save && saveIt(slide),
    ].filter(Boolean),
    more: [can.share && shareIt].filter(Boolean),
  };
}
