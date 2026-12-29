// mochi at play: the two-player games through the same API the app uses (/me/duo), the
// server refereeing as always. By turns: four in a row, paper boats, teacup shuffle. Live: hush
// (it stays "here" while the match is on and lays its lowest card after a wait that grows with the
// gap, the way people play it). Words and drawings: meet in the middle, somewhere between, whisper grid,
// folded monsters, letter garden (wordplay.mjs). Made for each other: it opens what they made (a bouquet,
// an outfit, a fortune, a photo puzzle...) and makes one back where it can. One in common needs a person,
// live: it says so in the chat, kindly, and opens four in a row. Never silent.
import { COLS, landingRow, lineThrough } from "../../shared/duo/four-in-a-row.js";
import { charmAfter, CUPS } from "../../shared/duo/teacup-shuffle.js";
import { DROPS_MAX, PAINTS } from "../../shared/duo/colour-club.js";
import { answerMessage } from "../../shared/duo/quizzes.js";
import { MAX_SLIDES } from "../../shared/duo/us-in-pieces.js";
import { distance, isSolved, slide } from "../../shared/games/slidePuzzle.js";
import { createHmac } from "node:crypto";
import { WORDPLAY, wordHint } from "./wordplay.mjs";

export const PLAYS = Object.freeze(["four-in-a-row", "paper-boats", "teacup-shuffle", "doodle-post", "hush", ...Object.keys(WORDPLAY)]);
const OPENS = new Set(["bouquet-gift", "doll-gift", "fortune-send", "us-in-pieces", "colour-club", "quizzes"]);
const FORTUNES = ["a cosy surprise is coming your way", "someone is thinking of you right now", "today is a good day for a hug", "a little adventure is waiting"];
const rnd = (n) => Math.floor(Math.random() * n);

// ---------- moves ----------

function fourMove(view, me) {
  const board = view.board;
  const legal = Array.from({ length: COLS }, (_, c) => c).filter((c) => landingRow(board, c) >= 0);
  const tryAs = (seat) =>
    legal.find((c) => {
      const b = [...board];
      const at = landingRow(b, c) * COLS + c;
      b[at] = seat;
      return lineThrough(b, at);
    });
  const them = me === "a" ? "b" : "a";
  const win = tryAs(me);
  if (win !== undefined) return { col: win };
  const block = tryAs(them);
  if (block !== undefined) return { col: block };
  // Near the middle, with a little chance.
  const ranked = [...legal].sort((x, y) => Math.abs(x - 3) - Math.abs(y - 3) + (Math.random() - 0.5) * 2);
  return { col: ranked[0] };
}

function boatsMove(view, me) {
  if (view.phase === "place") return view.ready?.[me] ? null : { type: "ready", boats: view.mine?.boats ?? [] };
  const size = view.size;
  const shots = view.shots?.[me] ?? [];
  const tried = new Set(shots.map((s) => s.at));
  const sunkCells = new Set();
  for (const boat of view.sunk?.[me === "a" ? "b" : "a"] ?? []) for (let i = 0; i < boat.len; i++) sunkCells.add(boat.dir === "v" ? boat.at + i * size : boat.at + i);
  const open = shots.filter((s) => s.hit && !sunkCells.has(s.at)).map((s) => s.at);
  for (const at of open) {
    const r = Math.floor(at / size);
    const c = at % size;
    const around = [r > 0 && at - size, r < size - 1 && at + size, c > 0 && at - 1, c < size - 1 && at + 1].filter((n) => n !== false && !tried.has(n));
    if (around.length) return { type: "shoot", at: around[rnd(around.length)] };
  }
  const free = Array.from({ length: size * size }, (_, i) => i).filter((i) => !tried.has(i) && (Math.floor(i / size) + (i % size)) % 2 === 0);
  const any = free.length ? free : Array.from({ length: size * size }, (_, i) => i).filter((i) => !tried.has(i));
  return { type: "shoot", at: any[rnd(any.length)] };
}

function cupsMove(view) {
  if (!view.watched) return { type: "watch" };
  const right = view.shuffle ? charmAfter(view.shuffle.cup, view.shuffle.swaps) : rnd(CUPS);
  // Mostly right: it watched closely.
  return { type: "pick", cup: Math.random() < 0.7 ? right : (right + 1 + rnd(CUPS - 1)) % CUPS };
}

/** A made thing's answer move (the receiver's): open it, or play it simply. */
async function madeMove(ctx, game, view) {
  if (game === "colour-club") return { type: "mix", drops: PAINTS.map(() => rnd(DROPS_MAX + 1)).map((n, i) => (i === 0 ? Math.max(1, n) : n)) };
  if (game === "us-in-pieces") {
    const slides = solvePuzzle(view.n, view.tiles);
    return slides ? { type: "solve", slides } : null;
  }
  if (game === "quizzes") {
    const quiz = view.item ? (await ctx.item(view.item))?.body : null;
    if (!quiz?.key || !Array.isArray(quiz.questions)) return null;
    const picks = quiz.questions.map((q) => rnd(Math.max(1, q.choices?.length ?? 2)));
    const answers = await ctx.send("play", { game, part: "answers", picks });
    const key = Buffer.from(quiz.key.replace(/-/g, "+").replace(/_/g, "/"), "base64");
    const tags = picks.map((choice, i) => createHmac("sha256", key).update(answerMessage(i, choice)).digest("base64url"));
    return { type: "answer", answers, tags };
  }
  return { type: "open" };
}

/** The photo puzzle put back together: a weighted A* over the gap's slides (a few seconds at most). */
export function solvePuzzle(n, tiles) {
  const start = { n, tiles: [...tiles], moves: 0 };
  if (isSolved(start)) return [];
  const key = (t) => t.join(",");
  const open = [{ p: start, path: [], f: 0 }];
  const seen = new Set([key(start.tiles)]);
  for (let expanded = 0; open.length && expanded < 300_000; expanded++) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const { p, path } = open.splice(best, 1)[0];
    const gap = p.tiles.indexOf(n * n - 1);
    const r = Math.floor(gap / n);
    const c = gap % n;
    for (const at of [r > 0 && gap - n, r < n - 1 && gap + n, c > 0 && gap - 1, c < n - 1 && gap + 1]) {
      if (at === false) continue;
      const q = slide(p, at);
      const k = key(q.tiles);
      if (seen.has(k)) continue;
      seen.add(k);
      const next = [...path, at];
      if (isSolved(q)) return next.length <= MAX_SLIDES ? next : null;
      open.push({ p: q, path: next, f: next.length + 3 * distance(q.tiles, n) });
    }
  }
  return null;
}

// ---------- the loop for one space ----------

/**
 * One look at the space's games: plays where it's mochi's turn, opens what they made and makes one
 * back, keeps hush company. `ctx`: { api, send (kind, body) => id, item (id) => item, say (text),
 * memory (an object saved with the space), line (kind), tour () => what to say once four in a row was tried, or null, now () }. Returns true when a live game wants a fast look.
 */
export async function playTurns(ctx) {
  const { api, memory, now = Date.now } = ctx;
  memory.games ??= {};
  const summary = await api.json("GET", "/me/duo");
  if (summary.status !== 200 || !summary.data?.games) return false;
  const me = summary.data.me;
  let fast = false;
  for (const [game, info] of Object.entries(summary.data.games)) {
    const live = info?.live;
    if (!live) continue;
    if (game === "hush") {
      fast = true;
      await api.json("POST", "/me/duo/here", { game: "hush" });
    }
    if (!live.yourTurn && !["hush", "one-in-common"].includes(game)) continue;
    const seen = memory.games[live.id] ?? (memory.games[live.id] = { at: now() });
    const one = await api.json("GET", `/me/duo/games/${game}`);
    const match = one.data?.match;
    if (!match || match.status !== "active" || match.id !== live.id) continue;
    let move = null;
    if (game === "four-in-a-row") move = match.yourTurn ? fourMove(match.view, me) : null;
    else if (game === "paper-boats") move = match.yourTurn ? boatsMove(match.view, me) : null;
    else if (game === "teacup-shuffle") move = match.yourTurn && match.view.receiver === me ? cupsMove(match.view) : null;
    else if (game === "hush") move = hushMove(match.view, me, one.data.serverNow, seen);
    else if (WORDPLAY[game]) {
      // What it sealed for a move that didn't go is used again, never sealed twice (three times, then afresh).
      if (seen.step === match.version && seen.move) move = seen.move;
      else if (match.yourTurn) move = await WORDPLAY[game](ctx, match.view, me, seen);
      Object.assign(seen, move ? { step: match.version, move } : { step: null, move: null });
      // Nothing it could do, look after look: it says so and closes the game, rather than leaving them waiting.
      seen.stuck = move || !match.yourTurn ? 0 : (seen.stuck ?? 0) + 1;
      if (seen.stuck >= 4) {
        await ctx.say(ctx.line("tricky"));
        await api.json("POST", `/me/duo/matches/${match.id}/end`);
        continue;
      }
    } else if (game === "doodle-post") move = match.yourTurn ? await doodleMove(ctx, match.view, me, seen) : null;
    else if (OPENS.has(game) && match.yourTurn && match.view.receiver === me) {
      move = await madeMove(ctx, game, match.view);
      if (!move && !seen.declined) {
        seen.declined = true;
        await ctx.say(ctx.line("tricky"));
      }
    }
    // (Its race is live: said at once, whoever's turn it is. Its time trial can wait until it's mochi's.)
    else if ((match.yourTurn || (game === "one-in-common" && match.view.mode === "race")) && !seen.declined) {
      seen.declined = true;
      await ctx.say(ctx.line(game === "one-in-common" ? "liveNo" : "gameNo"));
      ctx.log?.(`declined ${game}, offered four in a row`);
      await api.json("POST", `/me/duo/matches/${match.id}/end`);
      await api.json("POST", "/me/duo/games/four-in-a-row/start", { options: {} });
      continue;
    }
    if (!move) continue;
    const moved = await api.json("POST", `/me/duo/matches/${match.id}/move`, { version: match.version, move });
    if (moved.status !== 200) {
      // A move the rules refused (a stale version, a guess shape it doesn't know): for a made
      // thing, open it instead; otherwise try again on the next look.
      if (WORDPLAY[game] && (seen.refused = (seen.refused ?? 0) + 1) % 3 === 0) seen.step = seen.move = null;
      if (OPENS.has(game) && move.type !== "open") await api.json("POST", `/me/duo/matches/${match.id}/move`, { version: match.version, move: { type: "open" } });
      continue;
    }
    ctx.log?.(`played ${game} ${move.type ?? `column ${move.col}`}`);
    const after = moved.data?.match ?? moved.data;
    if (game === "doodle-post" && move.type === "pass" && !memory.doodleBack) {
      memory.doodleBack = true;
      await ctx.say(ctx.line("doodle"));
      await api.json("POST", "/me/duo/games/doodle-post/start", { options: {} });
    }
    if (OPENS.has(game) || game === "teacup-shuffle") {
      // (Once theirs is over: before that, starting one would only give theirs back.)
      if (!seen.madeBack && match.view.receiver === me && after?.status === "done") {
        seen.madeBack = true;
        await makeBack(ctx, game, match.view);
      }
    }
    if (after?.status === "done" && !seen.over) {
      seen.over = true;
      await ctx.say(ctx.line("game"));
    } else if (game === "four-in-a-row") {
      const text = ctx.tour?.();
      if (text) await ctx.say(text);
    }
  }
  return fast;
}

/** Doodle post: it guesses twice with the letters given (it can't see the word), then passes; as
 * the drawer it picks the first word and writes half of it (wordHint): a script can't draw. */
async function doodleMove(ctx, view, me, seen) {
  if (view.drawer === me) {
    if (view.phase === "pick") return { type: "pick", choice: 0 };
    if (view.phase !== "draw") return null;
    const item = await ctx.send("play", { game: "doodle-post", part: "drawing", strokes: wordHint(view.word) });
    return { type: "draw", item, ms: 15000 };
  }
  if (view.phase !== "guess") return null;
  seen.tries = (seen.tries ?? 0) + 1;
  if (seen.tries > 2 || !Array.isArray(view.bank) || !Array.isArray(view.pattern)) return { type: "pass" };
  const want = view.pattern.reduce((sum, n) => sum + n, 0);
  const bank = [...view.bank].sort(() => Math.random() - 0.5);
  return { type: "guess", guess: bank.slice(0, want).join("") };
}

function hushMove(view, me, serverNow, seen) {
  if (!view || view.phase === "over") return null;
  if (view.phase === "ready") return view.ready?.[me] ? null : { type: "ready", level: view.level };
  if (view.phase !== "play" || !view.mine?.length) return null;
  const now = serverNow ?? Date.now();
  if (view.lockUntil && now < view.lockUntil) return null;
  const card = view.mine[0];
  const top = view.pile?.length ? view.pile[view.pile.length - 1].card : 0;
  // Wait longer the bigger the gap: about a third of a second for each number in between.
  const since = view.last?.at ?? now;
  const wait = Math.max(1200, (card - top) * 330);
  if (now - since < wait) return null;
  if (seen.lastCard === card && now - (seen.lastTry ?? 0) < 1500) return null;
  seen.lastCard = card;
  seen.lastTry = now;
  return { type: "play", level: view.level, card };
}

/** mochi's own one back, for a made thing: from what they made where it can, else its own. */
async function makeBack(ctx, game, view) {
  try {
    if (game === "teacup-shuffle") {
      const swaps = Array.from({ length: 5 }, () => {
        const a = rnd(CUPS);
        return [a, (a + 1 + rnd(CUPS - 1)) % CUPS];
      });
      await ctx.api.json("POST", "/me/duo/games/teacup-shuffle/start", { options: { cup: rnd(CUPS), swaps, pace: "gentle" } });
    } else if (game === "fortune-send") {
      const item = await ctx.send("play", { game, part: "fortune", text: FORTUNES[rnd(FORTUNES.length)] });
      await ctx.api.json("POST", `/me/duo/games/${game}/start`, { options: { item } });
    } else if (game === "bouquet-gift" || game === "doll-gift") {
      // Theirs, turned around (a mirrored bouquet, the same outfit): always one the app can draw.
      const theirs = view.item ? await ctx.item(view.item) : null;
      const body = theirs?.body;
      if (!body) return;
      const { game: _g, part, ...made } = body;
      if (game === "bouquet-gift") {
        made.items = (made.items ?? []).map((f) => ({ ...f, x: Math.round((300 - f.x) * 10) / 10 }));
        made.card = "for you ♡";
      }
      const item = await ctx.send("play", { game, part, ...made });
      await ctx.api.json("POST", `/me/duo/games/${game}/start`, { options: { item } });
    } else return;
    await ctx.say(ctx.line("made"));
  } catch {
    // Making one back is a bonus; the answer itself already went.
  }
}
