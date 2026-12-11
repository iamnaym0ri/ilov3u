import { useState } from "react";
import { useStats } from "../../lib/days.js";
import { useLiveOrPoll } from "../../lib/appLive.js";
import { coreAvailable } from "../../lib/core.js";
import { SIGNALS } from "../../../shared/taps.js";
import { Group, Note, Screen } from "./parts.jsx";

// Our stats (phase 5c; MIGRATION-MAP section 7): counts only, worked out on this phone from the
// space's sealed items (ilov3u-core stats.rs), never by the server. "This week" runs Monday to
// Sunday on this phone's calendar. Free for everyone; games and wins come with the games (phase 7).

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
  return (
    <table className="me-stats__table">
      <thead>
        <tr>
          <th scope="col"><span className="sr-only">what</span></th>
          <th scope="col">you</th>
          <th scope="col">them</th>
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

export default function StatsScreen() {
  const [span, setSpan] = useState("thisWeek");
  const stats = useStats();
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
                <dd>{data.daysTogether == null ? "set “together since” on your widgets ♡" : number(data.daysTogether)}</dd>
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
          <Group title="games">
            <Note>games played and who won arrive with the games ♡</Note>
          </Group>
        </>
      )}
    </Screen>
  );
}
