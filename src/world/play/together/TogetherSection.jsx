import Cover from "../Cover.jsx";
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

/** A mark for each row, drawn like the games' pictures: a tied parcel, a crown, a paper hat, two hearts on one thread. */
const MARKS = {
  made: <path d="M4.500 10.200h15v8.300a1.700 1.700 0 0 1-1.700 1.700H6.200a1.700 1.700 0 0 1-1.700-1.700ZM3.600 7h16.800v3.200H3.600ZM12 7v13.200M12 7C9.800 2.600 5.900 4 7.300 6.300 7.700 6.900 9.600 7 12 7Zm0 0c2.200-4.400 6.100-3 4.700-.7C16.300 6.900 14.400 7 12 7Z" />,
  versus: <path d="M4 8l3.900 3.300L12 5l4.100 6.300L20 8l-1.500 9.600h-13ZM6 20.300h12" />,
  fun: <path d="M12 5.700 18.200 17.500c-3.900 1.700-8.500 1.700-12.400 0ZM12 5.700V3.500M9.700 10.300l5.200 2.600M8 13.600l4.200 4.500M4.600 6.300l.9.900M19.400 6.300l-.9.900" />,
  team: <path d="M8.200 14.400S3.400 11.500 3.400 8.300a2.600 2.600 0 0 1 4.800-1.400A2.600 2.600 0 0 1 13 8.300c0 3.200-4.800 6.100-4.800 6.100Zm7.900 5.900s-4.300-2.600-4.300-5.400a2.300 2.300 0 0 1 4.300-1.300 2.300 2.300 0 0 1 4.300 1.300c0 2.800-4.300 5.400-4.300 5.400Z" />,
};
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
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {MARKS[row.id]}
              </svg>
            </span>
            <h3 id={`duo-row-${row.id}`}>{row.title}</h3>
            <span className="play-shelf__blurb">{row.blurb}</span>
          </header>
          <ul className="play-shelf__row app-bleed" data-few={row.games.length < 3 || undefined}>
            {row.games.map((game) => {
              const entry = data?.games?.[game.id];
              const chip = chipFor(game, entry, { me, them, themName });
              const last = entry?.live && me ? lastMove(entry.live, { me, themName }) : null;
              const isNew = ready && !entry?.live && !entry?.stats?.played && !seen?.has(game.id);
              return (
                <li key={game.id}>
                  <button type="button" className="play-tile duo-tile" data-turn={chip?.tone === "you" || undefined} onClick={(event) => (openFrom(event.currentTarget), onOpen(game.id))} aria-label={`${game.title}${isNew ? ", new" : ""}. ${chip?.label ? `${chip.label}. ` : ""}${last ?? game.blurb ?? ""}`}>
                    <span className="play-tile__art" aria-hidden="true">
                      <Cover game={game} />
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
                      {(last ?? game.blurb) && <span>{last ?? together(game.blurb)}</span>}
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

/** A heart never stands alone on a line of its own. */
const together = (words) => words.replace(/ (♡|✎|✂)/gu, "\u00a0$1");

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
          const live = liveOf(game);
          const here = game === playing;
          const last = live ? lastMove(live, { me, themName }) : `${themName} is looking at it`;
          const mine = live && (live.version === 0 ? live.startedBy : (live.lastBy ?? live.startedBy)) === me && !here;
          return (
            <li key={game.id}>
              <button type="button" className="duo-waiting__card" onClick={(event) => (openFrom(event.currentTarget), onOpen(game.id))} aria-label={`${game.title}. ${here ? `${themName} is here. ` : ""}${last}`}>
                <span className="duo-waiting__art" data-shelf={`duo-${game.kind}`} aria-hidden="true">
                  <Cover game={game} />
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
