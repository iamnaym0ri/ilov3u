import Icon from "./Icon.jsx";

const nameOf = (duo) => duo.names?.[duo.them] ?? "them";

export default {
  id: "one-in-common",
  kind: "versus",
  mode: "live",
  order: 30,
  ground: "sky",
  place: () => import("./Place.jsx"),
  title: "one in common",
  blurb: "spot the match before they do",
  short: ["two cards share exactly one picture", "race: tap it first and the card is yours", "or a time trial, each whenever you like ♡"],
  demo: () => import("./Demo.jsx"),
  how: ["any two cards share exactly one picture", "race: tap it first to win the card", "time trial: 20 cards, whenever you like", "a wrong tap costs you a moment"],
  // Race while they're here, a time trial otherwise (until you pick one yourself).
  options: [
    {
      id: "mode",
      label: "play it as",
      choices: [
        { value: "race", label: "race" },
        { value: "trial", label: "time trial" },
      ],
      default: (duo) => (duo.here ? "race" : "trial"),
    },
  ],
  // The lobby's line under the start button (follows the chosen way to play).
  lobbyNote: (duo, options) => {
    const them = nameOf(duo);
    if (options?.mode === "trial") return `play your run now, ${them} plays theirs whenever ♡`;
    return duo.here ? `${them} is here ♡ the race starts right away` : `${them} gets a ping · it starts when you’re both here`;
  },
  // The strip's quiet line on your turn ("no rush" would be wrong in a time trial).
  note: (duo) => {
    const view = duo.view;
    if (view?.mode === "race") return view.phase === "play" && !duo.here ? "you keep the cards you’ve won ♡" : null;
    if (view?.mode !== "trial") return null;
    if (view.me.startsAt == null) return "a 3 · 2 · 1, then the clock starts";
    if (view.me.doneAt == null) return "each slip adds 2 s";
    return null;
  },
  // The end headline, with the numbers. Reads only the result (the frame also uses this for "last
  // game" when a new match has already started, so the board's view may be the new one's).
  result: (duo) => {
    const { result, me } = duo;
    const them = nameOf(duo);
    if (!result || result.ended === "resigned" || result.winner === "draw") return null;
    const won = result.winner === me;
    if (result.ended === "unfinished") return won ? "you win! ✨" : `${them} wins this one ♡`;
    if (result.times) {
      const gap = Math.abs(result.times.a - result.times.b);
      if (gap < 100) return won ? "you won by a hair! ✨" : `${them}, by a hair ♡`;
      return won ? `you were ${(gap / 1000).toFixed(1)} s faster! ✨` : `${them} was ${(gap / 1000).toFixed(1)} s faster ♡`;
    }
    if (!result.taken) return null;
    const mine = result.taken[me] ?? 0;
    const theirs = result.taken[duo.them] ?? 0;
    return won ? `you won ${mine}–${theirs}! ✨` : `${them} got this one, ${theirs}–${mine} ♡`;
  },
  // "again ♡" plays the same way again, with its own line; the strip steps aside during a live race
  // (more room for the cards).
  again: (duo) => ({ mode: duo.view?.mode === "trial" ? "trial" : "race" }),
  againLine: (duo) => (duo.view?.mode === "trial" ? "another run? ♡" : "another race? ♡"),
  hideStrip: (duo) => {
    const view = duo.view;
    if (!view || (duo.done && duo.revealed !== false)) return false;
    if (view.mode === "race") return duo.here && (view.phase === "play" || view.phase === "final");
    return view.me.startsAt != null && view.me.doneAt == null;
  },
  // What ending early means right now: the same cases as the rules' end() (shared/duo/one-in-common.js),
  // judging "gone" the same way: not in this game at all for 30 s, even before a step away (a glance
  // at another app isn't gone).
  endText: (duo) => {
    const view = duo.view;
    const them = nameOf(duo);
    const gone = !duo.here && (duo.theirSeenAt == null || (duo.serverNow?.() ?? Date.now()) - duo.theirSeenAt > 30_000);
    if (view?.mode === "race") {
      if (view.phase === "waiting") return { label: "cancel the race", confirm: "nobody has raced yet, so it just goes away. sure?" };
      if (view.phase === "final") return { label: "finish the race", confirm: "the last card is taken, this just finishes it. sure?" };
      if (!gone) return { label: `let ${them} have this one`, confirm: `${them} ${duo.here ? "is still here" : "only just stepped away"}, so ending gives ${them} the win. sure?` };
      const mine = view.taken[duo.me];
      const theirs = view.taken[duo.them];
      if (mine === theirs) return { label: "end the race here", confirm: `${them} has gone and it’s ${mine}–${theirs}, so it won’t count. end it?` };
      return { label: "end the race here", confirm: mine > theirs ? `${them} has gone and you lead ${mine}–${theirs}, so it’s your win. end it?` : `${them} has gone and leads ${theirs}–${mine}, so it’s ${them}’s win. end it?` };
    }
    if (view?.mode === "trial") {
      if (!view.them.started) return { label: "cancel this time trial", confirm: `${them} hasn’t played yet, so it just goes away. sure?` };
      if (view.me.doneAt != null && !view.them.finished && (gone || view.them.stale)) return { label: "end it here", confirm: `${them} started but didn’t finish, so it’s your win. end it?` };
      return { label: `let ${them} have this one`, confirm: `ending gives ${them} the win. sure?` };
    }
    return null;
  },
  // The headline above the board (short: about 26 characters at most).
  status: (duo) => {
    const view = duo.view;
    if (!view) return null;
    const them = nameOf(duo);
    if (view.mode === "race") {
      if (view.phase === "waiting") return duo.here ? "you’re both here ♡" : `waiting for ${them}…`;
      if (!duo.here) return `${them} stepped away`;
      const mine = view.taken?.[duo.me] ?? 0;
      const theirs = view.taken?.[duo.them] ?? 0;
      return mine === theirs ? "tap the one in common!" : mine > theirs ? "you’re ahead ✨" : `${them} is ahead!`;
    }
    if (view.me.startsAt == null) return view.them.started ? (view.them.finished ? `${them} played · your go ♡` : `${them} is playing now`) : "your run is ready ♡";
    if (view.me.doneAt == null) return "go go go! ✨";
    return view.them.started ? `${them} is playing now…` : `waiting for ${them}’s run ♡`;
  },
  // The result waits for the last card to fly (Race.jsx / Trial.jsx call duo.reveal).
  holdsReveal: true,
  Icon,
  load: () => import("./Game.jsx"),
  credit: "rules written for this app after the classic finite-geometry picture deck (a projective plane of order 7); pictures are the phone's own emoji; art original",
};
