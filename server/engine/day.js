import { and, eq } from "drizzle-orm";
import { schema } from "../db/client.js";
import { stickers } from "../content/stickers.js";
import { PUSH_LINES, PUSH_TITLE } from "../content/pushLines.js";
import { seededRandom } from "./pick.js";

// Placeholder day bundle: a greeting for each part of the day, one drawer sticker and (phase 6d)
// three surprise pushes from a fixed set of lines. The source app's daily content engine (content
// pools, cards, song picks, content pushes) did not come over;
// the bundle keeps its shape so the Today screen and the drawer still work. Decision M9 (phase 5c):
// app-written and the same for everyone on a given day (seeded by the day alone), kept as a row per
// person (days: space, person, day) because each person's day is their own, in their own zone.
// 2 (phase 6d): the day's three surprise pushes come from content/pushLines.js.
export const DAY_VERSION = 2;
/** How many surprise lines a day carries (the most a person's settings allow by default). */
export const DAY_PUSHES = 3;

/** The day's surprise pushes: `DAY_PUSHES` different lines, the same for everyone on `day`. */
export function dayPushes(day) {
  const random = seededRandom(day, "push-lines");
  const left = [...PUSH_LINES];
  const out = [];
  while (out.length < DAY_PUSHES && left.length) {
    const { category, navigate, body } = left.splice(Math.floor(random() * left.length), 1)[0];
    out.push({ version: DAY_VERSION, category, navigate, title: PUSH_TITLE, body });
  }
  return out;
}

const GREETINGS = {
  morning: "Good morning, {name}.",
  afternoon: "Good afternoon, {name}.",
  evening: "Good evening, {name}.",
  late: "Hello, {name}.",
};

export function composeDay(day) {
  const random = seededRandom(day, "drawer");
  const { id, art, name, line } = stickers[Math.floor(random() * stickers.length)];
  return {
    version: DAY_VERSION,
    day,
    writer: "template",
    greetings: Object.fromEntries(Object.entries(GREETINGS).map(([segment, text]) => [segment, { text }])),
    cards: [],
    song: null,
    pushes: dayPushes(day),
    drawer: { sticker: { id, art, name, line } },
  };
}

/** Returns `userId`'s bundle for their `day`, composing and saving it the first time it's asked for. */
export async function getOrCreateDay(db, day, userId) {
  if (!userId) throw new Error("a day belongs to a person");
  const [existing] = await db.select().from(schema.days).where(and(eq(schema.days.userId, userId), eq(schema.days.day, day)));
  if (existing?.bundle?.version === DAY_VERSION) return existing.bundle;
  const bundle = composeDay(day);
  await db
    .insert(schema.days)
    .values({ userId, day, bundle, writer: bundle.writer })
    .onConflictDoUpdate({ target: [schema.days.spaceId, schema.days.userId, schema.days.day], set: { bundle, writer: bundle.writer } });
  return bundle;
}
