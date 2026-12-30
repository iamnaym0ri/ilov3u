import Icon from "./Icon.jsx";

const nameOf = (duo) => duo.names?.[duo.them] ?? "them";

export default {
  id: "hush",
  kind: "team",
  mode: "live",
  order: 20,
  title: "hush",
  ground: "sky",
  place: () => import("./Place.jsx"),
  blurb: "lowest first, without a word",
  short: ["you each hold secret numbers", "lay them all down, lowest first", "without a word ♡ feel when it’s yours"],
  demo: () => import("./Demo.jsx"),
  how: ["you each get a few secret numbers, 1 to 100", "lay them all down together, lowest first", "no talking ♡ low card? go soon. high card? wait", "3 hearts to share · a card too early costs one"],
  endText: (duo) => {
    const view = duo.view;
    if (!view?.cleared) return { label: "stop this game", confirm: "nothing’s cleared yet, so it won’t count. stop anyway?" };
    return { label: "stop here", confirm: `end it for both of you? it counts as ${view.cleared} level${view.cleared === 1 ? "" : "s"} cleared` };
  },
  // The headline above the board (short: about 26 characters at most).
  status: (duo) => {
    const view = duo.view;
    if (!view) return null;
    const them = nameOf(duo);
    if (!duo.here) return `waiting for ${them} ♡`;
    if (view.phase === "ready") return view.ready[duo.me] ? "you’re ready ♡" : "hold to begin ♡";
    return view.mine?.length ? "shh… lowest first ♡" : `${them} has ${view.theirs} left ♡`;
  },
  // The end headline and the tile's label once played: both count levels cleared (the score), so
  // they always agree ("2 cleared ♡" on the tile, "2 levels cleared ♡" at the end).
  result: (duo) => {
    const result = duo.result;
    if (!result || result.ended === "stopped") return null;
    if (result.won) return "all 8 levels together ✨";
    const cleared = result.score ?? 0;
    return cleared ? `${cleared} level${cleared === 1 ? "" : "s"} cleared ♡` : "so close ♡ again?";
  },
  chip: (stats) => (stats.best ? `best ${stats.best} cleared ♡` : `played ${stats.played} ♡`),
  againLine: () => "another hush together? ♡",
  // The result waits for the last moment (level 8 cleared, or the last heart) — Game.jsx calls duo.reveal.
  holdsReveal: true,
  Icon,
  load: () => import("./Game.jsx"),
  credit: "an original take on cooperative 'play in order without talking' card games; rules text and art original",
};
