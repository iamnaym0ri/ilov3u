import { useCard, usePartnerCard } from "../../../lib/account.js";
import { useRef } from "react";

// The two of them at the top of every game for two: each one's own face in their own colour (partner A
// red with a heart, partner B lavender with a star), a soft plate under whoever's turn it is, a green
// dot when the other one is here, and the score between them. When a game ends (`moment`, from the
// frame) the two faces meet in the middle for two seconds, the winner in a little crown.

/** Partner A's mark (a heart) and partner B's (a star): on their faces, and in games that want them. */
export function Mark({ owner }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="duo-mark">
      {owner === "a" ? (
        <path d="M12 20C6.9 16.5 4 13.6 4 10.2 4 7.9 5.8 6 8.1 6c1.6 0 3 .9 3.9 2.3C12.9 6.9 14.3 6 15.9 6 18.2 6 20 7.9 20 10.2c0 3.4-2.9 6.3-8 9.8z" />
      ) : (
        <path d="M12 3.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.8 1.2-5.5L4 9.5l5.6-.6z" />
      )}
    </svg>
  );
}

const Crown = () => (
  <svg viewBox="0 0 32 24" className="duo-seat__crown" aria-hidden="true">
    <path d="M4 20 2.2 7.4a1.3 1.3 0 0 1 2-1.2L10 9.8l4.8-7.4a1.4 1.4 0 0 1 2.4 0L22 9.8l5.8-3.6a1.3 1.3 0 0 1 2 1.2L28 20a2 2 0 0 1-2 1.7H6A2 2 0 0 1 4 20z" />
    <circle cx="16" cy="15.4" r="2.1" />
  </svg>
);

/** Both pictures from what the phone already holds (the tab bar and the chat read the same two): nothing is asked for. */
export function useFaces() {
  const own = useCard();
  const theirs = usePartnerCard().data;
  const text = (picture) => (typeof picture === "string" ? picture : null);
  return { mine: text(own?.picture), theirs: text(theirs?.picture) };
}

/** One of the two, as in the bar: their picture in their own colour, with their mark. `--face` is its size. */
export function Face({ owner, picture, away = false }) {
  return (
    <span className="duo-face" data-owner={owner} data-away={away || undefined} aria-hidden="true">
      <span className="duo-seat__pic">{picture ? <img src={picture} alt="" draggable="false" /> : <Mark owner={owner} />}</span>
      {picture && (
        <span className="duo-seat__mark">
          <Mark owner={owner} />
        </span>
      )}
    </span>
  );
}

export function Players({ duo, card }) {
  const { me, them, names, stats, match } = duo;
  const faces = useFaces();
  if (!me) return <div className="duo-players" aria-hidden="true" />;
  const team = card.kind !== "versus";
  const scored = !team && (stats?.played ?? 0) > 0;
  const waiting = (role) => match?.status === "active" && (match.turn === role || match.turn === "both");
  const winner = !team && duo.done && duo.revealed && duo.result?.ended !== "resigned" ? duo.result?.winner : null;
  const seat = (role) => {
    const picture = role === me ? faces.mine : faces.theirs;
    return (
      <div className="duo-seat" data-owner={role} data-turn={waiting(role) || undefined} data-side={role === me ? "me" : "them"}>
        <span className="duo-seat__face" aria-hidden="true">
          <span className="duo-seat__ring" />
          <span className="duo-seat__pic">{picture ? <img src={picture} alt="" draggable="false" /> : <Mark owner={role} />}</span>
          {picture && (
            <span className="duo-seat__mark">
              <Mark owner={role} />
            </span>
          )}
          {role === them && duo.here && <span className="duo-seat__here" />}
          {winner === role && <Crown />}
        </span>
        <span className="duo-seat__name">{role === me ? "you" : names[role]}</span>
      </div>
    );
  };
  return (
    <div className="duo-players" role="group" aria-label={playersLabel(duo, team)} data-moment={(duo.moment?.key === match?.id && duo.moment?.kind) || undefined}>
      {seat(me)}
      <div className="duo-players__middle" aria-hidden="true">
        {team ? (
          <span className="duo-players__team">{stats?.best != null ? `best ${stats.best} ♡` : card.kind === "fun" ? "just us ♡" : "team us ♡"}</span>
        ) : scored ? (
          <>
            <span className="duo-players__score">
              <Score owner={me} value={stats?.[me] ?? 0} />
              <i />
              <Score owner={them} value={stats?.[them] ?? 0} />
            </span>
            {stats?.draws > 0 && <span className="duo-players__ties">{`${stats.draws} ${stats.draws === 1 ? "tie" : "ties"}`}</span>}
          </>
        ) : (
          <span className="duo-players__vs">vs</span>
        )}
      </div>
      {seat(them)}
      <span className="duo-players__kiss" data-owner="a" aria-hidden="true">
        <Mark owner="a" />
      </span>
    </div>
  );
}

/** A score that does a little hop when it goes up. */
function Score({ value, owner }) {
  const first = useRef(value);
  const bumped = value !== first.current;
  return (
    <b className="duo-players__count" key={value} data-owner={owner} data-bump={bumped || undefined}>
      {value}
    </b>
  );
}

function playersLabel({ me, them, names, stats, here, match, myTurn, theirTurn }, team) {
  const parts = [];
  if (team) parts.push(stats?.best != null ? `you and ${names[them]}, best together ${stats.best}` : `you and ${names[them]}, a team`);
  else if (stats?.played) parts.push(`score: you ${stats?.[me] ?? 0}, ${names[them]} ${stats?.[them] ?? 0}`);
  else parts.push(`you and ${names[them]}`);
  if (match?.status === "active") parts.push(myTurn ? "your turn" : theirTurn ? `${names[them]}’s turn` : "");
  if (here) parts.push(`${names[them]} is here now`);
  return parts.filter(Boolean).join(". ");
}
