// A made game's card (phase 7b): the fields every made game shares.
export const madeCard = (card) => ({
  kind: "made",
  mode: "turns",
  made: true,
  headline: true,
  status: (duo) => {
    const { view, names, them, done } = duo;
    if (!view || done) return null;
    return view.making ? `it’s at ${names[them] ?? "their"}${names[them] ? "’s" : ""} door ♡` : card.waiting ?? "something for you ♡";
  },
  // The wrapping finishes opening before the result, the hearts and "make one back" come in.
  holdsReveal: true,
  revealWithin: 3200,
  againLine: (duo) => (duo.view?.making ? "one more for them?" : "yours to keep ♡"),
  chip: (stats) => (stats?.played ? `${stats.played} sent ♡` : null),
  // lists/66 U3: a made thing never runs out; its maker can take it back while it's unopened, and
  // once it's opened it's theirs (server/lib/duo.js endDuo refuses the maker then).
  canEnd: (duo) => !duo.view?.making || duo.match?.version === 0,
  endText: (duo) =>
    duo.view?.making
      ? { label: "take it back", confirm: duo.names?.[duo.them] ? `${duo.names[duo.them]} hasn’t opened it yet. take it back?` : "they haven’t opened it yet. take it back?", cancel: "no, leave it for them ♡", stay: "leave it for them ♡", yes: "yes, take it back" }
      : null,
  ...card,
});
