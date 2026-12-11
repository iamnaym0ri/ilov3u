// What the report screen calls each item a person can pick (src/world/me/AccountScreens.jsx).
// The core hands an item's sealed files over as `files` (CorePlugin.item); a photo or video says so
// even when its message has no words (phase 6a: it showed as its kind, "chat").

/** The line the report screen shows for an item: its words, "a photo or video", or its kind. */
export function reportItemLabel(item) {
  const body = item?.body ?? {};
  const text = typeof body.text === "string" ? body.text : typeof body.body === "string" ? body.body : typeof body.name === "string" ? body.name : "";
  if (text) return text.slice(0, 80);
  if (item?.files?.length) return "a photo or video";
  return item?.kind ?? "an item";
}

/**
 * What a report carries, line by line, for the screen's "what's sent" list (phase 6b): the person
 * reporting (their account goes with it), who they report, the reason, the picked items with their
 * keys (photos and videos sealed again on the phone) and the note. Nothing goes until they tap send.
 */
export function reportSummary({ reasonLabel = null, picked = 0, note = "", myName = null, partnerName = null } = {}) {
  const lines = [
    `you, as the person reporting${myName ? ` (${myName})` : ""}: your account goes with it`,
    `who you’re reporting: ${partnerName || "your partner"}’s account`,
    `what happened: ${reasonLabel ?? "pick one above"}`,
    picked ? `${picked} picked ${picked === 1 ? "item" : "items"}, each with its key; photos and videos sealed again on this phone` : "no messages, photos or letters picked",
  ];
  if (String(note ?? "").trim()) lines.push("your note");
  return lines;
}
