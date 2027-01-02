// What it's called on the page, and who did what.
import { BREED_NAMES } from "../../lib/pet.js";
import { favourOf } from "../../lib/petHeart.js";

export const breedWords = (pet) => BREED_NAMES[pet.species]?.[pet.breed] ?? pet.species;
/** One line about each, for whoever is choosing. */
export const BREED_LINES = Object.freeze({
  corgi: "short legs, big plans", shiba: "has an opinion on everything", golden: "best friends with the whole street", dachshund: "very long and very brave", poodle: "clever, and knows it",
  husky: "talks back, adores snow", frenchie: "snores like a tiny tractor", tabby: "always first at the bowl", tuxedo: "dressed for dinner, every day", siamese: "tells you all about its day",
  calico: "wears a heart on its side", longhair: "one blue eye, one gold", british: "a cloud that purrs", black: "good luck on four paws",
});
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

/** Where it is, in a few words, for its card: "bed", "out" or "them" (PetCard.jsx). */
export const whereWords = (where, partner) => (where === "bed" ? "at home, in bed" : where === "them" ? `with ${partner} right now` : "out with you");

const TREATS = { food: "a bowl", water: "some fresh water", company: "a cuddle", play: "a game" };
/**
 * Whom it follows around these days (petHeart.js), said kindly to both of them: never a number, never who is ahead. What would please
 * it most right now is what the other one could bring. "" as long as nobody has done anything for it.
 */
export function closeWords({ cares, how, name, partner, now }) {
  const { who, mine, theirs } = favourOf(cares, now);
  if (!mine && !theirs) return "";
  if (who === "both") return `${name} is as close to you as to ${partner} right now`;
  if (who === "me") return `${name} follows you around lately`;
  const wish = Object.keys(TREATS).reduce((a, b) => (how.needs[b] < how.needs[a] ? b : a));
  return `${name} is ${partner}’s shadow these days. ${TREATS[wish]} from you would be a lovely surprise`;
}
