import { cardSays } from "./DuoStage.jsx";
import { openFrom } from "./outOfCard.js";
import { Face, Mark, useFaces } from "./Players.jsx";
import { DUO_GAMES, KINDS } from "./registry.js";
import { useDuoSummary } from "./useDuo.js";
import "./together.css";

// Play together: the games for the two of them, in
// rows (made for each other, head to head, just for fun, team us). Each tile says where its match is:
// whose turn, and who played last and when, or the score (each person's number in their own colour).
// The games that wait for a move also lie at the top of the play tab (TogetherWaiting).

const other = (role) => (role === "a" ? "b" : "a");

export default function TogetherSection({ onOpen, seen, ready }) {
  const summary = useDuoSummary({ enabled: DUO_GAMES.length > 0 });
  if (!DUO_GAMES.length) return null;
  const data = summary.data;
  const me = data?.me ?? null;
  const them = me ? other(me) : null;
  const themName = data?.names?.[them] ?? "";
  const faces = useFaces();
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
              const last = entry?.live && me ? lastMove(entry.live, { me, themName }) : null;
              const isNew = ready && !entry?.live && !entry?.stats?.played && !seen?.has(game.id);
              return (
                <li key={game.id}>
                  <button type="button" className="play-tile duo-tile" data-turn={chip?.tone === "you" || undefined} onClick={(event) => (openFrom(event.currentTarget), onOpen(game.id))} aria-label={`${game.title}${isNew ? ", new" : ""}. ${chip?.label ? `${chip.label}. ` : ""}${last ?? game.blurb ?? ""}`}>
                    <span className="play-tile__art" aria-hidden="true">
                      {Icon ? <Icon /> : <span className="play-tile__glyph">{row.mark}</span>}
                      {isNew && <span className="play-tile__new">new</span>}
                      {chip && (
                        <span className="duo-tile__chip" data-tone={chip.tone}>
                          {chip.tone === "them" && <Face owner={them} picture={faces.theirs} />}
                          {chip.text}
                        </span>
                      )}
                    </span>
                    <span className="play-tile__text" aria-hidden="true">
                      <strong>{game.title}</strong>
                      {(last ?? game.blurb) && <span>{last ?? game.blurb}</span>}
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

/** Who did what last in a match that's going: "mochi played · 2 h ago". */
function lastMove(live, { me, themName }) {
  const by = live.version === 0 ? live.startedBy : (live.lastBy ?? live.startedBy);
  return `${by === me ? "you" : themName} ${live.version === 0 ? "started" : "played"} · ${ago(live.updatedAt)}`;
}

/**
 * The top of the play tab: every game that waits for this person's move, the newest first, with who
 * played and when; or the one their partner is in right now. Nothing otherwise.
 */
export function TogetherWaiting({ onOpen }) {
  const summary = useDuoSummary({ enabled: DUO_GAMES.length > 0 });
  const faces = useFaces();
  const data = summary.data;
  if (!DUO_GAMES.length || !data?.me) return null;
  const me = data.me;
  const them = other(me);
  const themName = data.names?.[them] ?? "";
  const liveOf = (game) => data.games?.[game.id]?.live;
  const waiting = DUO_GAMES.filter((game) => liveOf(game)?.yourTurn).sort((a, b) => Date.parse(liveOf(b).updatedAt) - Date.parse(liveOf(a).updatedAt));
  // "here" only from a fresh answer (the list is kept on the phone and may be a little old).
  const fresh = Date.now() - summary.dataUpdatedAt < 30_000;
  const playing = fresh && data.them?.game ? DUO_GAMES.find((game) => game.id === data.them.game) : null;
  // The game they're in comes first, whoever's turn it is: that's the one to play together, now.
  const games = playing ? [playing, ...waiting.filter((game) => game !== playing)] : waiting;
  if (!games.length) return null;
  return (
    <section className="duo-waiting" aria-label="games waiting for you">
      <h2 className="duo-waiting__title">{waiting.length > 1 ? `${waiting.length} games wait for you ♡` : waiting.length ? "your move ♡" : `${themName} is playing ♡`}</h2>
      <ul className="play-shelf__row app-bleed" data-one={games.length === 1 || undefined}>
        {games.map((game) => {
          const Icon = game.Icon;
          const live = liveOf(game);
          const here = game === playing;
          const last = live ? lastMove(live, { me, themName }) : `${themName} is looking at it`;
          const mine = live && (live.version === 0 ? live.startedBy : (live.lastBy ?? live.startedBy)) === me && !here;
          return (
            <li key={game.id}>
              <button type="button" className="duo-waiting__card" onClick={(event) => (openFrom(event.currentTarget), onOpen(game.id))} aria-label={`${game.title}. ${here ? `${themName} is here. ` : ""}${last}`}>
                <span className="duo-waiting__art" data-shelf={`duo-${game.kind}`} aria-hidden="true">
                  {Icon ? <Icon /> : null}
                </span>
                <span className="duo-waiting__words" aria-hidden="true">
                  <strong>{game.title}</strong>
                  <span className="duo-waiting__last" data-here={here || undefined}>
                    <Face owner={mine ? me : them} picture={mine ? faces.mine : faces.theirs} />
                    <span>{here ? `${themName} is here now` : last}</span>
                  </span>
                </span>
                <span className="duo-waiting__go" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
