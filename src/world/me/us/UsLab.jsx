// The Us tab's lab (development and flow builds only, like the chat's header and album labs): the
// real page (UsView) drawn from sample halves, so the flow can photograph each state of the mock in
// light and dark (?scheme=dark) without a second phone. ?state= picks one:
//   full (A), mine (B1, the "your half" sheet), theirs (C, their half), care (K, their half when they
//   need care), invite (L, no feeling yet), long (G and H: long names, no photos), apart-off (I),
//   fresh (just paired: nothing set yet), unpaired (D). The names are the mock's, and the
//   portraits are drawn stand-ins, never photos.
import { useSearchParams } from "react-router";
import { UsView } from "./UsHome.jsx";

const portrait = (skin, hair, back) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${back}"/><path d="M14 100c4-22 18-32 36-32s32 10 36 32z" fill="${hair}" opacity=".55"/><circle cx="50" cy="44" r="21" fill="${skin}"/><path d="M28 42c0-15 10-24 22-24s23 9 23 24c-6-8-14-11-23-11s-16 3-22 11z" fill="${hair}"/></svg>`,
  )}`;

const BUN = { name: "bun", address: "she/her", line: "collects tiny teapots", picture: portrait("#f4d7c4", "#5b3a2e", "#f6dfe6"), birthday: "03-14" };
const MOCHI = { name: "mochi", address: "he/him", line: "makes the best toast", picture: portrait("#e9c4a6", "#2f2a33", "#dfe9f3"), birthday: "12-31" };

const inDays = (days, hour = 19, minute = 30) => {
  const at = new Date();
  at.setDate(at.getDate() + days);
  at.setHours(hour, minute, 0, 0);
  return at.toISOString();
};
const daysAgo = (days) => {
  const at = new Date();
  at.setDate(at.getDate() - days + 1);
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, "0")}-${String(at.getDate()).padStart(2, "0")}`;
};

const BASE = {
  paired: true,
  me: BUN,
  partner: MOCHI,
  myToday: { feeling: "cosy", battery: 3 },
  theirToday: { feeling: "happy", battery: 6 },
  together: { since: daysAgo(412), story: "met in a bookshop queue. still arguing about the ending." },
  meeting: { at: inDays(9), place: "the ramen place" },
  km: 1280,
  numbers: { streak: 3, notes: 86, letters: 12, games: 27 },
};

const STATES = {
  full: {},
  mine: { sheet: "mine" },
  theirs: { sheet: "theirs" },
  care: { sheet: "theirs", theirToday: { feeling: "sad", battery: 2 } },
  invite: { myToday: { feeling: null, battery: null }, theirToday: { feeling: null, battery: null } },
  long: {
    me: { ...BUN, name: "bunny-boo the second", picture: null },
    partner: { ...MOCHI, name: "mochi marshmallow pie", picture: null },
    myToday: { feeling: "missing_you", battery: 8 },
    theirToday: { feeling: "sleepy", battery: 0 },
  },
  "apart-off": { km: null },
  // Just paired: nothing set yet (no today, no day together, no next hug, no story).
  fresh: { myToday: { feeling: null, battery: null }, theirToday: { feeling: null, battery: null }, together: null, meeting: null, km: null, numbers: { streak: 0, notes: 0, letters: 0, games: 0 } },
  unpaired: { paired: false, partner: null, theirToday: { feeling: null, battery: null }, together: null, meeting: null, km: null, numbers: { streak: 0, notes: 0, letters: 0, games: 0 } },
};

export default function UsLab() {
  const [params] = useSearchParams();
  const name = params.get("state") ?? "full";
  const state = { ...BASE, ...(STATES[name] ?? {}) };
  return <UsView key={name} {...state} still={params.get("still") === "1"} />;
}
