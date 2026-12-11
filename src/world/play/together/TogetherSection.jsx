import { Mark, cardSays } from "./DuoStage.jsx";
import { DUO_GAMES, KINDS } from "./registry.js";
import { useDuoSummary } from "./useDuo.js";
import "./together.css";

// Play together: the games for the two of them, in
// three rows (head to head, just for fun, team us). Each tile says where its match is: your turn,
// their turn, or the score (each person's number in their own colour). The "your move" card lives
// at the top of the play tab (TogetherWaiting), so it's the first thing partner A sees there.

const other = (role) => (role === "a" ? "b" : "a");

export default function TogetherSection({ onOpen, seen, ready }) {
  const summary = useDuoSummary({ enabled: DUO_GAMES.length > 0 });
  if (!DUO_GAMES.length) return null;
  const data = summary.data;
  const me = data?.me ?? null;
  const them = me ? other(me) : null;
  const themName = data?.names?.[them] ?? "";
  const rows = KINDS.map((kind) => ({ ...kind, games: DUO_GAMES.filter((game) => game.kind === kind.id) })).filter((row) => row.games.length);

  return (
    <section className="duo-section" data-me={me ?? undefined} aria-labelledby="duo-section-title">
      <header className="duo-section__head">
        <h2 className="duo-section__title" id="duo-section-title">
          play together
        </h2>
        <span className="duo-section__blurb">{themName ? `games for you and ${themName} ♡ live, or turn by turn` : "games for the two of you ♡ live, or turn by turn"}</span>
      </header>

      {rows.map((row) => (
        <section key={row.id} className="play-shelf duo-row" data-shelf={`duo-${row.id}`} aria-labelledby={`duo-row-${row.id}`}>
          <header className="play-shelf__head">
            <span className="play-shelf__mark" aria-hidden="true">
              {row.mark}
            </span>
            <h3 id={`duo-row-${row.id}`}>{row.title}</h3>
            <span className="play-shelf__blurb">{row.blurb}</span>
          </header>
          <ul className="play-shelf__row app-bleed" data-few={row.games.length < 3 || undefined}>
            {row.games.map((game) => {
              const Icon = game.Icon;
              const entry = data?.games?.[game.id];
              const chip = chipFor(game, entry, { me, them, themName });
              const isNew = ready && !entry?.live && !entry?.stats?.played && !seen?.has(game.id);
              return (
                <li key={game.id}>
                  <button type="button" className="play-tile duo-tile" onClick={() => onOpen(game.id)} aria-label={`${game.title}${isNew ? ", new" : ""}. ${chip?.label ? `${chip.label}. ` : ""}${game.blurb ?? ""}`}>
                    <span className="play-tile__art" aria-hidden="true">
                      {Icon ? <Icon /> : <span className="play-tile__glyph">{row.mark}</span>}
                      {isNew && <span className="play-tile__new">new</span>}
                      {chip && (
                        <span className="duo-tile__chip" data-tone={chip.tone}>
                          {chip.text}
                        </span>
                      )}
                    </span>
                    <span className="play-tile__text" aria-hidden="true">
                      <strong>{game.title}</strong>
                      {game.blurb && <span>{game.blurb}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </section>
  );
}

/** What the tile's corner says: your turn, their turn, or the score so far (in each person's colour). */
function chipFor(game, entry, { me, them, themName }) {
  if (!entry || !me) return null;
  const live = entry.live;
  if (live?.yourTurn) return { tone: "you", text: live.turn === "both" ? "your move" : "your turn", label: "your turn" };
  if (live) return { tone: "them", text: `${themName}’s turn`, label: `${themName}’s turn` };
  const stats = entry.stats;
  if (!stats?.played) return null;
  // A game may say it its own way ("3 monsters ♡").
  const own = cardSays(game.chip, stats);
  if (own) return { tone: "score", text: own, label: own };
  if (game.kind === "versus") {
    return {
      tone: "score",
      text: (
        <>
          <b data-owner={me}>
            <Mark owner={me} /> {stats[me]}
          </b>
          <b data-owner={them}>
            <Mark owner={them} /> {stats[them]}
          </b>
        </>
      ),
      label: `you ${stats[me]}, ${themName} ${stats[them]}`,
    };
  }
  if (stats.best != null) return { tone: "score", text: `best ${stats.best} ♡`, label: `best together ${stats.best}` };
  return { tone: "score", text: `played ${stats.played}`, label: `played ${stats.played} times` };
}

/** "5 min ago" for the waiting card. */
function ago(iso) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (!Number.isFinite(minutes) || minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/**
 * The top of the play tab: "your move ♡" when a game is waiting on partner A (with who played and when),
 * or "partner B is in … right now" when partner B is playing something. Nothing otherwise.
 */
export function TogetherWaiting({ onOpen }) {
  const summary = useDuoSummary({ enabled: DUO_GAMES.length > 0 });
  const data = summary.data;
  if (!DUO_GAMES.length || !data?.me) return null;
  const me = data.me;
  const them = other(me);
  const themName = data.names?.[them] ?? "";
  const waiting = DUO_GAMES.filter((game) => data.games?.[game.id]?.live?.yourTurn).sort((a, b) => Date.parse(data.games[b.id].live.updatedAt) - Date.parse(data.games[a.id].live.updatedAt));
  // "here" only from a fresh answer (the list is kept on the phone and may be a little old).
  const fresh = Date.now() - summary.dataUpdatedAt < 30_000;
  const playing = fresh && data.them?.game ? DUO_GAMES.find((game) => game.id === data.them.game) : null;
  const game = waiting[0] ?? playing;
  if (!game) return null;
  const live = data.games?.[game.id]?.live;
  const theyreHere = playing?.id === game.id;
  const Icon = game.Icon;
  const yours = Boolean(waiting.length);
  let title;
  let detail;
  if (yours) {
    title = "your move ♡";
    // Who made the latest move: theirs ("partner B played"), or yours with it still your turn ("you're mid-game").
    const by = live?.lastBy ?? live?.startedBy;
    const what = live?.version === 0 ? (live.startedBy === me ? "you started it" : `${themName} started it`) : by === me ? "you’re mid-game ♡" : `${themName} played`;
    detail = `${game.title} · ${what}${by === me && live?.version ? "" : ` ${ago(live?.updatedAt)}`}${waiting.length > 1 ? ` · +${waiting.length - 1} more` : ""}`;
  } else if (live) {
    // Their move, and they're in it: no "come play" for a game partner A can't move in yet.
    title = `${themName} is playing ♡`;
    detail = `${game.title} · ${themName}’s turn · come watch?`;
  } else {
    title = "come play? ♡";
    detail = `${themName} is looking at ${game.title}`;
  }
  return (
    <div className="duo-waiting-wrap">
      <button type="button" className="duo-waiting" data-me={me} data-tone={yours ? "you" : "them"} onClick={() => onOpen(game.id)}>
        <span className="duo-waiting__art" aria-hidden="true">
          {Icon ? <Icon /> : null}
        </span>
        <span className="duo-waiting__words">
          <span className="duo-waiting__title">
            <strong>{title}</strong>
            {theyreHere && (
              <span className="duo-waiting__here">
                <span className="duo-strip__dot" aria-hidden="true" />
                {themName} is here
              </span>
            )}
          </span>
          <span className="duo-waiting__detail">{detail}</span>
        </span>
        <span className="duo-waiting__go" aria-hidden="true">
          ›
        </span>
      </button>
    </div>
  );
}
