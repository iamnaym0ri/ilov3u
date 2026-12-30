import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { useNames } from "../../lib/account.js";
import { useStats } from "../../lib/days.js";
import { keptCurrent, staleAfter } from "../../lib/firstFrame.js";
import { useLiveOrPoll } from "../../lib/appLive.js";
import { coreAvailable } from "../../lib/core.js";
import { SIGNALS } from "../../../shared/taps.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { gameTotals } from "../play/together/gameTotals.js";
import { Group, Note, Screen } from "./parts.jsx";

// Our stats (phase 5c; MIGRATION-MAP section 7): counts only, worked out on this phone from the
// space's sealed items (ilov3u-core stats.rs), never by the server. "This week" runs Monday to
// Sunday on this phone's calendar. Free for everyone. Games and wins (phase 7) are counted here
// too, from each finished match's outcome (play/together/gameTotals.js): the server keeps the
// boards, not the totals.

const ROWS = [
  ["messages", "messages", "message"],
  ["signals", "signals", "signal"],
  ["letters", "letters", "letter"],
  ["notes", "little notes", "little note"],
  ["jarNotes", "jar notes", "jar note"],
];

const signalName = (key) => SIGNALS.find((s) => s.key === key)?.label ?? key;
const number = (n) => Number(n ?? 0).toLocaleString("en-GB");

function Table({ counts }) {
  const { partner } = useNames();
  return (
    <table className="me-stats__table">
      <thead>
        <tr>
          <th scope="col"><span className="sr-only">what</span></th>
          <th scope="col"><span className="set-who" data-one="you">you</span></th>
          <th scope="col"><span className="set-who">{partner}</span></th>
        </tr>
      </thead>
      <tbody>
        {ROWS.map(([key, many]) => (
          <tr key={key}>
            <th scope="row">{many}</th>
            <td>{number(counts.mine[key])}</td>
            <td>{number(counts.theirs[key])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BySignal({ counts }) {
  const keys = [...new Set([...Object.keys(counts.mine.bySignal ?? {}), ...Object.keys(counts.theirs.bySignal ?? {})])];
  if (!keys.length) return null;
  return (
    <ul className="me-stats__signals" aria-label="signals, one by one">
      {keys.map((key) => (
        <li key={key}>
          <span>{signalName(key)}</span>
          <span>{number(counts.mine.bySignal?.[key])} · {number(counts.theirs.bySignal?.[key])}</span>
        </li>
      ))}
    </ul>
  );
}

/** Every finished match's outcome, for the games group (counted by gameTotals on this phone). */
function useGameResults() {
  return useQuery({ queryKey: ["me", "duo-results"], queryFn: () => api("/me/duo/results"), staleTime: staleAfter(60_000), refetchOnWindowFocus: () => !keptCurrent() });
}

function Games({ results, weekStart, span }) {
  const { partner } = useNames();
  if (!results) return <Note>counting…</Note>;
  const totals = gameTotals(results.results, results.me, { weekStart, zone: phoneZone() })[span];
  if (!totals.played) return <Note>{span === "thisWeek" ? "no games finished yet this week ♡" : "no games finished yet ♡ play one together?"}</Note>;
  return (
    <dl className="me-stats__us">
      <div>
        <dt>games finished</dt>
        <dd>{number(totals.played)}</dd>
      </div>
      <div>
        <dt>you won</dt>
        <dd>{number(totals.mine)}</dd>
      </div>
      <div>
        <dt>{partner} won</dt>
        <dd>{number(totals.theirs)}</dd>
      </div>
      {totals.draws ? (
        <div>
          <dt>draws</dt>
          <dd>{number(totals.draws)}</dd>
        </div>
      ) : null}
      <div>
        <dt>won together</dt>
        <dd>{number(totals.together)}</dd>
      </div>
    </dl>
  );
}

export default function StatsScreen() {
  const [span, setSpan] = useState("thisWeek");
  const stats = useStats();
  const games = useGameResults();
  useLiveOrPoll();
  const data = stats.data;
  const counts = data?.[span];
  return (
    <Screen title="our stats" subtitle="counted on this phone, never on our server">
      {!coreAvailable() ? (
        <Note>your stats are counted in the iPhone app.</Note>
      ) : !data ? (
        <Note>counting…</Note>
      ) : (
        <>
          <div className="me-segments me-segments--wide me-stats__span" role="radiogroup" aria-label="which stats">
            <button type="button" role="radio" aria-checked={span === "thisWeek"} onClick={() => setSpan("thisWeek")}>this week</button>
            <button type="button" role="radio" aria-checked={span === "allTime"} onClick={() => setSpan("allTime")}>all time</button>
          </div>
          <Group title={span === "thisWeek" ? "since monday" : "all time"}>
            <Table counts={counts} />
            <BySignal counts={counts} />
          </Group>
          <Group title="us">
            <dl className="me-stats__us">
              <div>
                <dt>days together</dt>
                <dd>{data.daysTogether == null ? "set your day one on us ♡" : number(data.daysTogether)}</dd>
              </div>
              <div>
                <dt>days in a row you both sent something</dt>
                <dd>
                  {number(data.streak)}
                  {data.streak > 0 && !data.streakToday ? <small> (today’s still open)</small> : null}
                </dd>
              </div>
            </dl>
          </Group>
          <Group title={span === "thisWeek" ? "games since monday" : "games"}>
            <Games results={games.data} weekStart={data.weekStart} span={span} />
          </Group>
        </>
      )}
    </Screen>
  );
}
