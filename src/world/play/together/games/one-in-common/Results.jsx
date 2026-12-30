import { SYMBOLS } from "../../../../../../shared/duo/one-in-common.js";
import { useFibre } from "../_tables/paper.jsx";
import { usePlate } from "./china.jsx";

// The end of a match, drawn in the board: who won and how. Race: how many cards each took and the
// pictures each found, plus the quickest find. Time trial: both times side by side, slips included.

const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;

export default function Results({ duo }) {
  const { view, me, them, names, result } = duo;
  const themName = names[them] ?? "them";
  const trial = view.mode === "trial";
  const [mine, theirs] = [usePlate("a"), usePlate("b")];
  const art = { ...useFibre(), ...(mine && theirs && { "--oic-a": `url("${mine}")`, "--oic-b": `url("${theirs}")` }) };
  // The frame's headline says who won (and celebrates); this is the how.
  return (
    <div className="oic-end" style={art} data-china={mine && theirs ? "" : undefined} data-revealed={duo.revealed !== false || undefined}>
      <p className="oic-end__kicker">{trial ? "your times" : "cards you each took"}</p>
      {trial ? <TrialRows duo={duo} themName={themName} /> : <RaceColumns duo={duo} themName={themName} />}
      {result?.ended === "called" && <p className="oic-end__note">the race was called early</p>}
      {result?.ended === "unfinished" && <p className="oic-end__note">{result.winner === me ? `${themName} didn’t finish their run` : "your run wasn’t finished"}</p>}
    </div>
  );
}

function RaceColumns({ duo, themName }) {
  const { view, me, them, result } = duo;
  const log = view.log ?? [];
  const quickest = log.reduce((best, entry) => (best == null || entry.ms < best.ms ? entry : best), null);
  const column = (role) => (
    <div className="oic-end__side" data-owner={role} data-won={result?.winner === role || undefined}>
      <span className="oic-end__count">{view.taken[role]}</span>
      <span className="oic-end__who">{role === me ? "you" : themName}</span>
      <span className="oic-end__found" aria-label={`${role === me ? "you" : themName} found ${log.filter((e) => e.by === role).map((e) => SYMBOLS[e.symbol]?.name).join(", ") || "none"}`}>
        {log
          .filter((entry) => entry.by === role)
          .map((entry) => (
            <span key={entry.round}>{SYMBOLS[entry.symbol]?.emoji}</span>
          ))}
      </span>
    </div>
  );
  return (
    <>
      <div className="oic-end__columns">
        {column(me)}
        <span className="oic-end__vs" aria-hidden="true">
          –
        </span>
        {column(them)}
      </div>
      {quickest && (
        <p className="oic-end__note">
          quickest find: {SYMBOLS[quickest.symbol]?.emoji} in {secs(quickest.ms)} by {quickest.by === me ? "you" : themName}
        </p>
      )}
    </>
  );
}

function TrialRows({ duo, themName }) {
  const { view, me, result } = duo;
  // Two decimals when one would show the same time for both (10.55 and 10.65 are not a tie).
  const pair = [view.me.time, view.them.time];
  const precise = pair.every((t) => t != null) && (pair[0] / 1000).toFixed(1) === (pair[1] / 1000).toFixed(1);
  const show = (ms) => `${(ms / 1000).toFixed(precise ? 2 : 1)} s`;
  const rows = [
    { role: me, name: "you", time: view.me.time, misses: view.me.misses },
    { role: duo.them, name: themName, time: view.them.time ?? null, misses: view.them.misses ?? 0 },
  ];
  const longest = Math.max(...rows.map((row) => row.time ?? 0), 1);
  const [a, b] = rows;
  const gap = a.time != null && b.time != null ? Math.abs(a.time - b.time) : null;
  return (
    <>
      <div className="oic-end__rows">
        {rows.map((row) => (
          <div className="oic-end__row" data-owner={row.role} data-won={result?.winner === row.role || undefined} key={row.role}>
            <span className="oic-end__who">{row.name}</span>
            <span className="oic-end__bar">
              <span style={{ width: `${row.time == null ? 0 : Math.max(8, (row.time / longest) * 100)}%` }} />
            </span>
            <span className="oic-end__time">{row.time == null ? "didn’t finish" : show(row.time)}</span>
            <span className="oic-end__slips">{row.time == null ? "" : row.misses ? `${row.misses} slip${row.misses === 1 ? "" : "s"} · +${row.misses * 2} s` : "no slips ✦"}</span>
          </div>
        ))}
      </div>
      {gap != null && result?.winner === "draw" && <p className="oic-end__note">to the tenth of a second ♡</p>}
    </>
  );
}
