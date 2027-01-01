// What the two of them have done so far, found in the items themselves (facts.js reads those). Pure: scripts/test-firsts.mjs.
import { checkinFrom } from "../../../shared/checkin.js";
import { feelingTint } from "../../../shared/feelings.js";
import { foldShrine } from "../../../shared/shrine.js";
import { localDay } from "../../../shared/time.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { caresOf, nameOf, thePet } from "../../lib/pet.js";
import { TOGETHER, spaceItem } from "../me/widgetValues.js";

const open = (item) => item.state === "open" && item.body && typeof item.body === "object";
/** An answer in the question game, a tap or words: no bell, and no question put aside. */
const answers = (body) => Boolean(body.question) && !["skip", "said"].includes(body.pick) && Boolean(body.pick || body.text);
const sides = (list) => ({ mine: list.some((item) => item.mine), theirs: list.some((item) => !item.mine) });
/** "2025-11-15" → "15 nov 2025", as the day reads on the calendar. */
export const dayWords = (day) => new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toLowerCase();

/** `{ cameAt, felt, began, words, kiss, note, photo, song, pet, answered, drawn, asked }`: what steps.js asks for. */
export function factsFrom(items, { stats = null, drawn = [], day = localDay(new Date(), phoneZone()) } = {}) {
  const of = (kind) => items.filter((item) => item.kind === kind && open(item));
  const theirs = foldShrine(items.filter((item) => item.kind !== "day_answer" && item.kind !== "ask"), { whose: "theirs" }); // (theirs: the one this person decorates)
  const since = spaceItem(items, TOGETHER);
  const pet = thePet(items);
  const drawings = [...of("pin").filter((item) => item.body.type === "drawing"), ...drawn];
  const count = (what) => ({ mine: what(stats?.allTime?.mine ?? {}) > 0, theirs: what(stats?.allTime?.theirs ?? {}) > 0 });
  // (A card's time stays when it's changed, and the older of the two says when they came: one of them may have given a name much later.)
  const came = of("profile").map((item) => item.createdAt * 1000);
  return {
    cameAt: came.length ? Math.min(...came) : null,
    felt: feelingTint(checkinFrom(items, day, "mine").current?.usFeeling) ?? null,
    began: since?.body.since ? { day: since.body.since, words: dayWords(since.body.since), by: since.mine ? "me" : "them" } : null,
    words: count((one) => one.messages),
    kiss: count((one) => one.bySignal?.kiss),
    note: count((one) => (one.letters ?? 0) + (one.notes ?? 0)),
    photo: Boolean(theirs.hero),
    song: theirs.songs[0] ? { title: theirs.songs[0].title ?? null } : null,
    pet: pet ? { name: nameOf(pet, caresOf(items, pet, Date.now())), breed: pet.breed, by: pet.mine ? "me" : "them" } : null,
    answered: of("day_answer").some((item) => item.mine),
    drawn: sides(drawings),
    asked: of("ask").some((item) => item.mine && answers(item.body)),
  };
}
