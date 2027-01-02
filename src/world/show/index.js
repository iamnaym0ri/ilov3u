// The shows: one small, living, touchable picture each of one thing ilov3u can do (round 15). The tour (world/first), the intro before
// the sign-in (world/onboarding/intro) and the paywall use the same ten. A show knows nothing of the account, the core or the net.
//
//   SHOWS[key] = { title, words(name), todo(name), done(name), plusWords: { yours, more }, load }
//     title      what it is, two or three words
//     words      one line: why one would want it
//     todo       the one thing to do in it, when it's in their hand
//     done       what's said when they did it, short and glad
//     plusWords  only ever shown behind PLUS_ON: what's theirs for good, and what plus adds
//     load       the picture itself, its own chunk
//
//   its picture: export default function X({ me, them, plus, live, onTried })
//     me, them   { name, picture? } (before the sign-in bun and mochi: PRETEND)
//     plus       "off" (the word doesn't exist) | "free" | "paid"
//     live       false: it plays by itself, and is one still if motion is reduced; true: the person has it in hand
//     onTried    called once, when they did the thing
//   343 x 380 and up; whatever moves rests while `useAwake()` says so (stage.jsx).
//
// Use it through <Show of="signals" …/> (Show.jsx): it fetches, rests out of sight, and never takes the page down with it.
import { PLACES } from "./places.js";
import { THINGS } from "./things.js";

export const SHOWS = Object.freeze({ ...THINGS, ...PLACES });
/** Two made-up people, for whoever isn't signed in yet (stage.jsx `Face` draws them). */
export const PRETEND = Object.freeze({ me: { name: "bun", drawn: "bun" }, them: { name: "mochi", drawn: "mochi" } });
/** Fetches one ahead, so that it's there when it's turned to. Never throws. */
export const aheadOf = (key) => SHOWS[key]?.load().catch(() => null);
