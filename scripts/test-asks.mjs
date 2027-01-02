// The library of the question game (src/lib/asks/): its format, its voice, and that nothing in it asks the same thing twice, neither
// within the library nor against the 500 daily questions.
//   node --test scripts/test-asks.mjs
//   LOOK=40 node scripts/test-asks.mjs   the 40 closest pairs, to read by eye (LOOK=40-80 the next; WORDS=1 also those with one word in common)
import assert from "node:assert/strict";
import { test } from "node:test";
import { SETS } from "../src/lib/asks/index.js";
import { QUESTIONS } from "../src/lib/questions.js";

const NAMES = ["ml", "tt", "wr", "fn", "us", "dp", "cl"];
const PAIRS = ["tt", "wr"];
/** The most characters a card has room for; the half of a pair has its own. */
const MOST = { ml: 90, tt: 45, wr: 70, fn: 120, us: 120, dp: 120, cl: 120 };
const halves = (q) => (Array.isArray(q) ? q : [q]);
const all = NAMES.flatMap((set) => SETS[set].words.map((words, i) => ({ set, key: `${set}-${String(i + 1).padStart(4, "0")}`, words, text: halves(words).join(" / ") })));
const daily = QUESTIONS.map((text, i) => ({ set: "daily", key: `q-${String(i + 1).padStart(3, "0")}`, words: text, text }));

// Which two ask the same? Compared by their rare words: a word that stands in many questions ("remember") says little, one that stands
// in two ("lighthouse") says a lot.
// (It only sees words. The same idea with none of the same words slips through, so read every new edition by eye as well.)
const PLAIN = new Set("a an the and or but if so of to in on at by for from with without into onto about as is are was were be been being am do does did done have has had will would could should can may might must not no than then that this these those it its it’s i me my mine you your yours we us our ours they them their theirs who whose what which when where why how all any some one two each other both there here up down out off over just only even ever never always still too very more most much many few less least own same such get gets got go goes going make makes made thing things something anything nothing someone somebody anyone anybody everyone everybody like likes i’m i’ve i’d i’ll you’re you’ve you’d you’ll we’re we’ve we’d we’ll what’s who’s that’s they’re they’ve don’t doesn’t didn’t can’t isn’t won’t wouldn’t couldn’t haven’t hasn’t because while until again really say says said time first last day".split(" "));
const stem = (w) => w.replace(/’s$|’$/, "").replace(/ies$/, "y").replace(/iest$/, "y").replace(/(ing|ed|est|es|s|ly|e)$/, "").replace(/e$/, "").replace(/(.)\1$/, "$1");
// Words that mean the same here count as one.
const SAME = new Map(Object.entries({ afraid: "scared fear fears frightened dread dreaded worry worries worried", child: "children childhood kid small little young younger ten", learn: "learnt learned taught teach teaching", sorry: "apology apologise apologised", begin: "beginning beginnings start started starting", photo: "photos picture pictures", ring: "call calls phone", home: "house flat homes", funny: "laugh laughed laughing laughter laughs giggle giggles joke jokes", food: "eat eating eaten ate dinner meal dish", brave: "braver bravest courage", message: "messages text texts letter letters", evening: "evenings night nights", thank: "thanks grateful", forgive: "forgiven forgave", dream: "dreams dreamt", odd: "oddest strange strangest", silly: "silliest", awful: "worst terrible bad ugly", kind: "nice nicest nicer kindest kindness loveliest lovely", protect: "safe", hold: "held holding keep keeps kept keeping", remember: "remembered forget forgotten forgot" }).flatMap(([one, more]) => more.split(" ").map((w) => [w, one])));
const wordsOf = (text) => [...new Set(text.toLowerCase().replace(/[^a-zé’ -]/g, " ").split(/[\s-]+/).filter((w) => w && !PLAIN.has(w)).map((w) => stem(SAME.get(w) ?? w)).filter((w) => w.length > 1))];
function closest(list) {
  const bags = list.map((q) => wordsOf(q.text)), seen = new Map();
  for (const bag of bags) for (const w of bag) seen.set(w, (seen.get(w) ?? 0) + 1);
  const weight = (w) => Math.log(list.length / seen.get(w)) ** 2, size = bags.map((bag) => bag.reduce((sum, w) => sum + weight(w), 0));
  const at = new Map();
  bags.forEach((bag, i) => bag.forEach((w) => (at.get(w) ?? at.set(w, []).get(w)).push(i)));
  const shared = new Map();
  for (const [w, where] of at) for (let a = 0; a < where.length; a += 1) for (let b = a + 1; b < where.length; b += 1) {
    const id = where[a] * list.length + where[b];
    const so = shared.get(id) ?? { sum: 0, words: 0 };
    shared.set(id, { sum: so.sum + weight(w), words: so.words + 1 });
  }
  const pairs = [];
  for (const [id, both] of shared) {
    const a = Math.floor(id / list.length), b = id % list.length;
    // (The daily ones are compared with the library, not with each other.)
    if (list[a].set === "daily" && list[b].set === "daily") continue;
    // (One word alone only tells something where there's hardly another.)
    const alone = both.words === 1 && Math.max(bags[a].length, bags[b].length) > 2 ? 0.6 : 1;
    pairs.push({ words: both.words, near: (alone * both.sum) / (0.5 * Math.max(size[a], size[b]) + 0.5 * Math.min(size[a], size[b])), a: list[a], b: list[b] });
  }
  return pairs.sort((x, y) => y.near - x.near);
}
/** Read by eye, and they do ask different things. (A question of a new edition that comes too close turns up in “none twice”: read
 * it, then change it, or note the two here.) */
const FINE = new Set(`
wr-0079 us-0035 · q-142 tt-0271 · q-400 cl-0016 · cl-0003 cl-0112 · ml-0206 wr-0117 · cl-0094 cl-0134 · ml-0102 tt-0115 ·
dp-0170 dp-0244 · q-119 ml-0279 · us-0196 dp-0244 · q-439 dp-0259 · cl-0041 cl-0101 · q-246 wr-0183 · ml-0304 tt-0224 ·
q-357 cl-0010 · tt-0073 us-0074 · tt-0258 dp-0118 · q-474 cl-0143 · dp-0030 dp-0244 · us-0127 dp-0269 · dp-0119 dp-0287 ·
fn-0108 cl-0178 · ml-0102 cl-0174 · wr-0022 us-0087 · dp-0092 dp-0260 · q-390 cl-0135 · q-446 dp-0136 · q-324 dp-0066 ·
ml-0298 tt-0108 · fn-0186 fn-0212 · tt-0115 cl-0174 · ml-0210 us-0231 · tt-0247 wr-0115 · q-192 fn-0184 · q-014 ml-0371 ·
q-358 us-0014 · ml-0178 cl-0116 · q-417 dp-0095 · ml-0112 fn-0103 · q-338 us-0009 · q-455 dp-0275 · wr-0183 dp-0244 ·
tt-0110 us-0088 · q-442 dp-0069 · q-161 us-0105 · q-472 us-0008 · q-448 dp-0180 · ml-0252 cl-0168 · q-382 tt-0281 ·
q-387 dp-0168 · tt-0242 dp-0200 · us-0042 dp-0244 · q-332 us-0160 · q-411 tt-0119 · wr-0068 us-0101 · tt-0073 cl-0023 ·
q-421 tt-0242 · q-351 dp-0132 · q-449 us-0187 · q-285 us-0141 · ml-0120 fn-0146 · dp-0287 cl-0145 · ml-0114 cl-0010 ·
dp-0022 dp-0216 · q-357 ml-0114 · us-0196 dp-0170 · dp-0116 dp-0160 · us-0117 dp-0218 · tt-0200 fn-0229 · q-136 us-0141 ·
q-425 us-0002 · q-292 ml-0144 · q-168 cl-0048 · wr-0168 us-0136 · ml-0080 tt-0238 · ml-0336 tt-0284 · q-315 us-0027 ·
q-442 dp-0092 · q-098 ml-0053 · fn-0245 us-0114 · dp-0080 cl-0032 · q-129 ml-0410 · q-126 tt-0261 · dp-0030 dp-0170 ·
q-379 dp-0283 · wr-0231 cl-0086 · ml-0225 tt-0173 · ml-0111 ml-0141 ·
wr-0575 fn-0331 · q-204 us-0408 · q-297 us-0408 · q-400 us-0263 · wr-0183 us-0394 · tt-0466 cl-0080 · us-0137 dp-0367 ·
us-0079 dp-0620 · us-0263 cl-0016 · us-0091 us-0374 · q-187 fn-0449 · tt-0162 us-0436 · fn-0423 us-0231 · us-0456 cl-0152 ·
ml-0053 tt-0339 · ml-0065 tt-0421 · q-074 wr-0440 · tt-0484 dp-0361 · us-0481 dp-0351 · wr-0502 dp-0244 · us-0462 dp-0089 ·
us-0491 dp-0244 · cl-0247 cl-0249 · us-0125 dp-0369 · q-333 tt-0475 · q-251 cl-0311 · ml-0229 dp-0542 · q-248 us-0521 ·
us-0494 dp-0071 · us-0032 dp-0366 · q-042 us-0277 · us-0270 cl-0035 · cl-0001 cl-0289 · dp-0180 dp-0390 · ml-0483 wr-0290 ·
q-422 us-0316 · wr-0556 dp-0404 · tt-0186 wr-0517 · us-0144 us-0465 · q-357 wr-0295 · us-0101 dp-0319 · dp-0089 cl-0199 ·
wr-0295 cl-0010 · q-484 dp-0533 · ml-0444 us-0307 · tt-0090 fn-0547 · ml-0171 dp-0570 · q-146 fn-0406 · ml-0552 wr-0183 ·
fn-0312 dp-0342 · us-0241 us-0326 · us-0187 dp-0383 · us-0370 us-0432 · fn-0071 us-0354 · us-0264 us-0318 · us-0062 dp-0526 ·
q-003 us-0295 · us-0084 us-0285 · ml-0130 cl-0298 · tt-0152 dp-0607 · q-039 dp-0598 · q-035 fn-0274 · us-0244 us-0446 ·
ml-0348 cl-0245 · q-006 wr-0445 · dp-0172 dp-0378 · wr-0206 dp-0561 · dp-0003 dp-0341 · q-292 us-0536 · tt-0300 dp-0533 ·
fn-0558 cl-0189 · us-0492 cl-0242 · fn-0312 dp-0208 · q-344 dp-0530 · dp-0124 dp-0540 · us-0217 us-0515 · us-0462 cl-0199 ·
q-357 cl-0220 · q-430 dp-0580 · tt-0300 us-0330 · q-169 cl-0247 · cl-0010 cl-0220 · wr-0524 dp-0143 · us-0513 cl-0067 ·
tt-0205 us-0437 · wr-0355 dp-0351 · q-246 ml-0552 · q-169 cl-0249 · ml-0027 ml-0448 · q-422 tt-0491 · fn-0263 us-0536 ·
q-448 dp-0390 · wr-0550 fn-0313 · cl-0020 cl-0273 · wr-0295 cl-0220 · dp-0119 dp-0531 · ml-0238 ml-0482 · q-105 us-0356 ·
fn-0540 dp-0310 · q-452 dp-0490 · wr-0502 dp-0170 · ml-0101 us-0550 · q-422 dp-0520 · wr-0556 fn-0202 · q-246 us-0394 ·
tt-0004 wr-0511 · tt-0213 tt-0470 · tt-0036 dp-0426 · ml-0492 dp-0383 · tt-0049 dp-0380 · q-417 dp-0520 · wr-0046 dp-0595 ·
q-351 fn-0551 · tt-0482 wr-0050 · q-047 us-0500 · ml-0037 fn-0140 · q-484 dp-0596 · dp-0095 dp-0520 · tt-0311 tt-0451 ·
q-449 dp-0383 · q-268 cl-0220 · fn-0075 fn-0407 · q-285 dp-0611 · dp-0089 dp-0421 · wr-0502 us-0196 · tt-0008 tt-0482 ·
q-028 fn-0513 · us-0491 dp-0170 · dp-0580 cl-0151 · us-0250 us-0324 · dp-0208 dp-0342 · ml-0166 cl-0088 · q-221 ml-0271 ·
q-002 wr-0445 · q-444 dp-0395 · ml-0452 dp-0444 · tt-0100 wr-0556 · q-077 us-0160 · q-071 ml-0431 · fn-0280 us-0368 ·
q-069 dp-0563 · wr-0502 us-0491 · ml-0210 fn-0423 · wr-0543 us-0448 · tt-0029 dp-0574 · wr-0582 us-0531`.trim().split(/\s*·\s*/));
const pairs = closest([...daily, ...all]);
const tooClose = ({ near, words }) => words > 1 && near >= 0.62;
const open = (text, n) => text.split(" ").slice(0, n).join(" ");
const count = (list) => Object.entries(list.reduce((into, w) => ({ ...into, [w]: (into[w] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);

if (process.env.LOOK) {
  const [from, to] = process.env.LOOK.includes("-") ? process.env.LOOK.split("-").map(Number) : [0, Number(process.env.LOOK)];
  for (const { near, a, b } of pairs.filter(({ words, a, b }) => words >= Number(process.env.WORDS ?? 2) && !FINE.has(`${a.key} ${b.key}`)).slice(from, to)) console.log(`${near.toFixed(2)}  ${a.key}  ${a.text}\n      ${b.key}  ${b.text}`);
  for (const set of NAMES) console.log(set, SETS[set].words.length, count(all.filter((q) => q.set === set).map((q) => open(q.text, 3))).slice(0, 8).map(([w, n]) => `${w} ${n}`).join(" · "));
}

test("seven sets, as the game reads them, and the editions add up", () => {
  assert.deepEqual(Object.keys(SETS).filter((set) => set !== "pc"), NAMES); // (pictures: test-ask-pictures.mjs)
  for (const set of NAMES) {
    const { words, editions } = SETS[set];
    assert.ok(Object.isFrozen(words) && words.length > 0);
    assert.equal(editions.reduce((a, b) => a + b, 0), words.length, set);
    for (const q of words) assert.ok(PAIRS.includes(set) ? Array.isArray(q) && q.length === 2 && q[0] !== q[1] : typeof q === "string", JSON.stringify(q));
  }
});

test("each fits its card, in the app's own letters", () => {
  for (const q of all) for (const half of halves(q.words)) {
    assert.ok(half.length >= 3 && half.length <= MOST[q.set], `${q.key} has ${half.length}: ${half}`);
    assert.match(half, /^[a-zé ,.:;?!’“”…-]+$/, `${q.key}: ${half}`);
    assert.doesNotMatch(half, /\s\s|^\s|\s$| -|- |\s[,.:;?!]/, `${q.key}: ${half}`);
    if (["ml", ...PAIRS].includes(q.set)) assert.match(half, /[a-zé’”]$/, `${q.key} reads on, so nothing stands at its end: ${half}`);
    else assert.match(half, /([?.!]”?| …”)$/, `${q.key}: ${half}`);
  }
});

test("british, as the daily questions are", () => {
  for (const q of all) assert.doesNotMatch(q.text, /\b(color|favorite|neighbor|honor|humor|apologize|realize|recognize|organize|practicing|pajamas|cozy|gray|traveling|traveler|theater|center|vacation|apartment|elevator|sidewalk|(?<!fortune )cookie|movie|trash|jewelry)\w*\b|\b(moms?|stores?)\b/, `${q.key}: ${q.text}`);
});

test("fit for every couple: nothing taken for granted, nothing that hurts", () => {
  for (const q of all) {
    assert.doesNotMatch(q.text, /\b(husband|wife|boyfriend|girlfriend|wedding|married|marry|marriage|our (kids|children|baby)|sex|sexy|naked|nude|lingerie|orgasm|ex|exes|affair|cheat\w*|divorce\w*|jealous\w*|flirt(s|ed)? with (someone|somebody|others)|diet|weight|fat|skinny|drunk|wine|beer|vodka|champagne|god|church|pray\w*|trauma|therapy|diagnos\w*|suicid\w*|die|kill\w*)\b/, `${q.key}: ${q.text}`);
    assert.doesNotMatch(q.text, /\b(he|she|him|her|his|hers|husbands|ladies|guys)\b/, `${q.key}: ${q.text}`);
  }
});

test("none twice, and none of the daily ones again", () => {
  const bare = (text) => text.replace(/[^a-z]/g, "");
  const seen = new Map();
  for (const q of [...daily, ...all]) {
    assert.ok(!seen.has(bare(q.text)), `${q.key} is ${seen.get(bare(q.text))}: ${q.text}`);
    seen.set(bare(q.text), q.key);
  }
  const close = pairs.filter(tooClose).filter(({ a, b }) => !FINE.has(`${a.key} ${b.key}`));
  assert.deepEqual(close.map(({ a, b }) => `${a.key} ${a.text}  =  ${b.key} ${b.text}`), []);
});

test("the same question in other words is noticed", () => {
  const again = ["when did you last think how lucky you are, looking at me?", "how do you politely ask a ghost to leave your house?", "we inherit a goat and a lighthouse. what do we do?"];
  const found = closest([...daily, ...all, ...again.map((text, i) => ({ set: "new", key: `new-${i}`, words: text, text }))]).filter(tooClose).map(({ b }) => b.key);
  again.forEach((text, i) => assert.ok(found.includes(`new-${i}`), text));
});

test("they don't all begin alike", () => {
  for (const set of NAMES.filter((name) => !PAIRS.includes(name))) {
    const list = all.filter((q) => q.set === set), share = (n) => count(list.map((q) => open(q.text, n)))[0];
    assert.ok(share(3)[1] <= Math.max(4, list.length * 0.05), `${set}: ${share(3)}`);
    assert.ok(share(2)[1] <= Math.max(6, list.length * 0.14), `${set}: ${share(2)}`);
  }
});
