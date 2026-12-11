// The jar's words, on the phones (phase 4a): its notes are sealed items, so the server can't word
// them any more. The feelings a note can be "for" are the check-in's (shared/moods.js).

// The line at the top of the paper, from the day the note was written for.
const LABELS = {
  happy: "for the cute days",
  content: "for the comfy days",
  excited: "for the can’t-sit-still days",
  sad: "for the heavy days",
  angry: "for the grr days",
  anxious: "for the 47-tabs-open days",
  overwhelmed: "for the too-loud days",
  playful: "for the little-menace days",
};
export const JAR_FEELINGS = Object.keys(LABELS);
export const jarLabel = (feelings = []) => (feelings.length === 1 ? LABELS[feelings[0]] : null) ?? "a little note, just for u";
/** A note's feelings, cleaned: known keys, once each. */
export const cleanFeelings = (feelings = []) => [...new Set(Array.isArray(feelings) ? feelings : [])].filter((key) => JAR_FEELINGS.includes(key));
/** New notes join the jar at this hour, the owner's time (the server works it out: GET /release/jar). */
export const JAR_RELEASE_HOUR = 8;
