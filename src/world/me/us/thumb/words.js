// What the place says, in one line and a smaller one (scripts/test-thumbs.mjs reads all of them). Nothing ever failed.

/** `here`: the partner has the app open. `down`: no connection. `called`: they were called a moment ago. */
export function wordsFor({ phase, holding, theirs, close, rested, down, name, here, called }) {
  if (phase === "coming") return { title: `here comes ${name}`, more: "" };
  if (phase === "kiss") return { title: "that’s a kiss ♡", more: holding && theirs ? "stay as long as you like" : "" };
  if (phase === "after" && theirs && !holding) return { title: "kissed, just now ♡", more: `${name}’s thumb is still here` };
  if (theirs && !holding) return { title: close ? "so close. again?" : `${name}’s thumb is here`, more: "put yours down too" };
  if (rested) return { title: "that was a long one ♡", more: "lift your thumb, and again if you like" };
  if (phase === "after") return { title: "kissed, just now ♡", more: "again?" };
  if (down) return { title: "no connection right now", more: "they can’t feel your thumb from here" };
  if (close) return { title: "so close. again?", more: holding ? "stay, they may be right back" : "" };
  if (holding) return { title: `waiting for ${name}`, more: here ? "they can see your thumb" : called ? "you called. give them a moment" : `${name} isn’t in the app right now` };
  return { title: "hold your thumb here", more: here ? `${name} has the app open` : `${name} isn’t in the app right now` };
}
