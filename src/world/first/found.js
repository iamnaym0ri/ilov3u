// What the two of them have done so far, found in the items themselves (facts.js reads those). Pure: scripts/test-firsts.mjs.
import { checkinFrom } from "../../../shared/checkin.js";
import { feelingTint } from "../../../shared/feelings.js";
import { foldShrine } from "../../../shared/shrine.js";
import { localDay } from "../../../shared/time.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { caresOf, nameOf, thePet } from "../../lib/pet.js";
import { EMOJI_FOR } from "../../../shared/emoji.js";
import { MEETING, TOGETHER, spaceItem } from "../me/widgetValues.js";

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
  const ours = foldShrine(items.filter((item) => item.kind !== "day_answer" && item.kind !== "ask"), { whose: "mine" }); // (this person's own, which the other one decorates)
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
    theirPhoto: Boolean(ours.hero),
    theirSong: ours.songs.length > 0,
    pet: pet ? { name: nameOf(pet, caresOf(items, pet, Date.now())), breed: pet.breed, by: pet.mine ? "me" : "them" } : null,
    answered: of("day_answer").some((item) => item.mine),
    drawn: sides(drawings),
    asked: of("ask").some((item) => item.mine && answers(item.body)),
  };
}

/** What more.js asks for. `voice`: { mine, theirs }; `wins`: { mine, theirs } how often, or null (not known yet); `pet`: { name }. */
export function adventuresFrom(items, { stats = null, voice = null, wins = null, pet = null, petDays = 0 } = {}) {
  const of = (kind) => items.filter((item) => item.kind === kind && open(item));
  const meeting = spaceItem(items, MEETING);
  return {
    signal: sides(of("signal_kind")),
    // (A letter with a day is held until then, also on its writer's phone; the day stays with it afterwards.)
    dated: items.some((item) => item.mine && item.kind === "letter" && item.state !== "deleted" && item.visibleAt && item.visibleAt - item.createdAt > 3600),
    jar: (stats?.allTime?.mine?.jarNotes ?? 0) > 0,
    emoji: sides(of("media").filter((item) => item.body.for === EMOJI_FOR)),
    voice,
    meet: meeting ? { by: meeting.mine ? "me" : "them" } : null,
    day: sides(of("milestone").filter((item) => !item.body.won)), // (a victory one of them celebrated is no day of their own)
    keep: sides(of("memory")),
    wins: wins ? { mine: wins.mine > 0, theirs: wins.theirs > 0 } : null,
    pet,
    petDays,
  };
}
