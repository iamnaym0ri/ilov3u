// Whom the pet loves most (round 15): points for what each of them did for it, and every week half of them is forgotten. They lie in
// the giver's own `pet_care` item (`heart: { n, at }`, at in seconds), so both phones count the same. An older app leaves the field as
// it is and adds nothing; where there's none yet, the last times say what they can. Pure: scripts/test-pet-two.mjs.
const HALF = 7 * 24 * 3600;
export const POINTS = Object.freeze({ fed: 3, water: 2, played: 3, stroked: 1, called: 5 });
/** So near to one another, it loves them the same. */
const NEAR = 1 / 6;

const faded = (n, at, now) => n * 2 ** (-Math.max(0, now - at) / HALF);
const number = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);

/** The points of one of them (`care` as pet.js `caresOf` gives it) at `at`, in seconds. */
export function heartOf(care, at) {
  if (!care) return 0;
  const { n, at: then } = care.body?.heart ?? {};
  if (number(n) && number(then)) return faded(Math.min(number(n), 400), Math.min(number(then), at), at);
  return Object.entries(POINTS).reduce((sum, [did, points]) => sum + (care[did] ? faded(points, care[did], at) : 0), 0);
}
/** What's saved with the next deed: the same, and its points. */
export const heartAfter = (care, did, at) => ({ n: Math.round((heartOf(care, at) + (POINTS[did] ?? 0)) * 100) / 100, at });

/** When each of them did something for it last (as it was saved, so both phones read the same). */
const lastOf = (care) => Math.max(0, ...Object.keys(POINTS).map((did) => number(care?.body?.[did])));
/** { who: "me" | "them" | "both", last: "me" | "them" | null, who did something for it last, mine, theirs } */
export function favourOf(cares, now = Date.now()) {
  const [mine, theirs] = [cares?.mine, cares?.theirs].map((care) => heartOf(care, now / 1000));
  const [me, them] = [lastOf(cares?.mine), lastOf(cares?.theirs)];
  const last = me === them ? null : me > them ? "me" : "them";
  return { last, who: Math.abs(mine - theirs) <= (mine + theirs) * NEAR ? "both" : mine > theirs ? "me" : "them", mine, theirs };
}
