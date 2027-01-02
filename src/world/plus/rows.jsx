// What plus adds, best first, each with a little thing out of the app itself. Every line has to be true today: change
// it here when the app changes (owner/FREE-AND-PLUS.md is the whole table).
import { SignalIcon } from "../chat/signals.jsx";
import { WaxSeal } from "../mail/stationery.jsx";
import { Critter } from "../me/us/critters.jsx";
import { Item } from "../../shrine/stage/items/gifts.jsx";
import RoomArt from "./RoomArt.jsx";

const line = { stroke: "var(--pl-line)", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };

/** A chat at night, with your own hill behind it. */
export const Chat = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 3.5h18a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-17a4 4 0 0 1 4-4Z" fill="#4a4a86" {...line} />
    <path d="M3.8 22c4-4.5 8-4.2 11.5-1.5 3.8-3.6 8.5-3.5 12.9.4v3.6a3.3 3.3 0 0 1-3.2 3.2H7a3.3 3.3 0 0 1-3.2-3.2Z" fill="#7f78bd" />
    <path d="M24.5 6.2a3 3 0 1 0 2 4.2 2.7 2.7 0 0 1-2-4.2Z" fill="#ffe3a1" />
    <path d="M8.5 8.2h7a2.6 2.6 0 0 1 0 5.2H9.7l-2.4 1.7.4-2.3a2.6 2.6 0 0 1 .8-4.6Z" fill="#fffaf3" />
    <path d="M23.5 16h-6a2.6 2.6 0 0 0 0 5.2h4.9l2.3 1.7-.3-2.3a2.6 2.6 0 0 0-.9-4.6Z" fill="#f49bb4" />
  </svg>
);

export const ROWS = Object.freeze([
  { key: "signals", words: "every signal, and ones you design yourselves", art: <SignalIcon signal="love" size={24} /> },
  { key: "mail", words: "every note, letter and seal", art: <WaxSeal seal="flower" size={27} /> },
  { key: "chat", words: "every chat world, even your own photo", art: <Chat /> },
  { key: "shrine", words: "every frame, gift and backdrop on the shrine", art: <Item gift="tulips" /> },
  { key: "us", words: "every little creature, ring and countdown", art: <Critter name="fox" size={31} still /> },
  { key: "room", words: "20 GB for photos and videos", art: <RoomArt /> },
]);

/** Which of them a tapped thing belongs to: "signal:love" → signals. */
const HOME = { signal: "signals", note: "mail", letter: "mail", jar: "mail", look: "chat", header: "chat", emoji: "chat", shrine: "shrine", candle: "shrine", offering: "shrine", critter: "us", ring: "us", scene: "us", count: "us", name: "us", room: "room" };
export const rowOf = (reason = "") => HOME[reason.split(":")[0]] ?? null;
/** The rows, the one they came from first. */
export const rowsFor = (reason) => {
  const first = rowOf(reason);
  return first ? [...ROWS.filter((row) => row.key === first), ...ROWS.filter((row) => row.key !== first)] : ROWS;
};
