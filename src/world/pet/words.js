// What it's called on the page, and who did what.
import { BREED_NAMES } from "../../lib/pet.js";

export const breedWords = (pet) => BREED_NAMES[pet.species]?.[pet.breed] ?? pet.species;
export const daysWords = (n) => (n === 1 ? "new here today" : `${n.toLocaleString("en-GB")} days with you`);

const SAYS = {
  fed: (who, name) => `${who} fed ${name}`,
  water: (who, name) => `${who} gave ${name} water`,
  stroked: (who, name) => `${who} cuddled ${name}`,
  played: (who, name) => `${who} played with ${name}`,
};
/** Everything last done, newest first: [{ did, words, at }]. */
export function allDone(cares, name, partner) {
  const all = [];
  for (const did of Object.keys(SAYS)) {
    const [mine, theirs] = [cares?.mine?.[did] ?? 0, cares?.theirs?.[did] ?? 0];
    const at = Math.max(mine, theirs);
    if (at) all.push({ did, at, words: SAYS[did](mine >= theirs ? "you" : partner, name) });
  }
  return all.sort((a, b) => b.at - a.at);
}
export const whoDid = (cares, name, partner) => allDone(cares, name, partner)[0] ?? null;
