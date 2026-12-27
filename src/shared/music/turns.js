// One sound of ours at a time, in the whole app (round 4): the shrine's song, a song in the chat, the one being
// chosen in the editor, YouTube's picture and voice notes take turns. Whoever begins says how it's stopped; whoever
// had the turn before is stopped then, and shows it.
const VOICE = "ilov3u:voice"; // the voice notes' own word for "i begin" (shared/voice.js): its detail is who

let now = null; // { who, stop }
const ours = {}; // (what we say in that event, so our own isn't mistaken for a voice note)

/** `who` begins; `stop()` is called when somebody else does. */
export function takeTurn(who, stop) {
  const was = now;
  now = { who, stop };
  if (was && was.who !== who) was.stop();
  if (typeof window !== "undefined" && who !== VOICE) window.dispatchEvent(new CustomEvent(VOICE, { detail: ours }));
}
/** `who` is done. */
export function endTurn(who) {
  if (now?.who === who) now = null;
}
/** Whether somebody other than `who` has the turn. */
export const turnTaken = (who) => Boolean(now && now.who !== who);

// A voice note begins: a song of ours pauses for it. (The note stops itself when we begin.)
if (typeof window !== "undefined")
  window.addEventListener(VOICE, (event) => {
    if (event.detail === ours || !now) return;
    const was = now;
    now = null;
    was.stop();
  });
