// What a sitting came to (pure; scripts/test-ask-cards.mjs). `cards`: as useSitting gives them.
import { HOW } from "./sets.js";

const heft = (card) => (card.mine?.text?.length ?? 0) + (card.theirs?.text?.length ?? 0);

/**
 * `same` of `of`: how often the two meant the same one, of the cards where that can be said. `open`: both answered. `waits`: mine is in,
 * theirs isn't. `left`: not touched (one may leave halfway). `split`: the card that divided them, the one with the most to talk
 * about first. `knew` of `seen`: how often I guessed
 * theirs right, of the cards with pictures. `aloud`: talked about. `marks`: one for each card, for the row of little hearts.
 */
export function sumUp(cards) {
  const marks = cards.map((card) => (card.gone ? card.gone : !card.mine ? "left" : !card.open ? "waits" : card.same === null ? "both" : card.same ? "same" : "split"));
  const many = (...kinds) => marks.filter((mark) => kinds.includes(mark)).length;
  const [alike, apart] = [many("same"), many("split")];
  const split = cards.filter((_, i) => marks[i] === "split").sort((a, b) => heft(b) - heft(a) || (HOW[a.set] === "who" ? -1 : 0) - (HOW[b.set] === "who" ? -1 : 0))[0] ?? null;
  const seen = cards.filter((card) => card.open && HOW[card.set] === "see");
  return { marks, seen: seen.length, knew: seen.filter((card) => knewOf(card).me).length, same: alike, of: alike + apart, open: many("same", "split", "both"), waits: many("waits"), left: many("left"), aloud: many("said"), skipped: many("skip"), split };
}

const cardsIn = (n) => (n === 1 ? "one card" : `${n} cards`);

/** The heading and the line under it. `them`: what the other one is called. */
export function sumWords(sum, them) {
  const { of, open, waits, aloud } = sum, alike = sum.same;
  const wait = waits ? `${waits === 1 ? "one waits" : `${waits} wait`} for ${them} now. you’ll see both answers once they’ve picked up the cards.` : "";
  if (aloud && !open && !waits) return { title: aloud === 1 ? "one talked about" : `${aloud} talked about`, line: "these won’t come again. there are more where they came from." };
  // (One vote among answers in words says nothing about how alike the two are.)
  if (of && (of > 1 || of === open)) {
    const title = alike === of ? (of === 1 ? "you meant the same one" : `the same one, all ${of} times`) : !alike ? (of === 1 ? "one of each" : "not one the same") : `the same one, ${alike} of ${of} times`;
    const knew = sum.seen > 1 ? `you knew what ${them} would take ${sum.knew === sum.seen ? "every time" : sum.knew ? `${sum.knew} of ${sum.seen} times` : "not once. ask them"}.` : "";
    return { title, line: wait || knew || (alike === of ? "you two." : !alike ? "plenty to talk about tonight." : "") };
  }
  if (open) return { title: open === 1 ? "you both answered one" : `you both answered ${open}`, line: wait };
  if (waits) return { title: `${cardsIn(waits)} answered`, line: `now it’s ${them}’s turn. you’ll see both answers once they’ve picked up the cards.` };
  return { title: "nothing answered this time", line: "the cards are back in the box." };
}

/** Whether each guessed right on a picture card. (A kept one has no `knew`: it's worked out from what both gave.) */
export const knewOf = ({ mine, theirs }) => ({ me: mine.guess === theirs.takes, them: theirs.guess === mine.takes });
/** Who knew whom, in a few words. */
export function knewWords(card, them) {
  const { me, them: they } = knewOf(card);
  if (me && they) return "you know each other";
  if (me) return `you knew ${them}`;
  if (they) return `${them} knew you`;
  return card.same ? "the same one, and no idea" : "full of surprises";
}

/** The verdict on a turned card. */
export function verdict(card, them) {
  const alike = card.same;
  if (HOW[card.set] === "see") return knewWords(card, them);
  if (alike === null || alike === undefined) return "";
  if (HOW[card.set] === "who") {
    const mine = card.mine.who === "me";
    return alike ? (mine ? "you both said you" : `you both said ${them}`) : mine ? "you each said yourself" : "you each said the other one";
  }
  return alike ? "the same one" : "one of each";
}
