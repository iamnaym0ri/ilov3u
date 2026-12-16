import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageLoader from "../../../shared/PageLoader.jsx";
import { haptic } from "../../../lib/native.js";
import GameSheet from "../games/GameSheet.jsx";
import { useDuo } from "./useDuo.js";
import "./together.css";
import { localStore } from "../../../lib/deviceUser.js";

// A two-player game, open. The frame is the same for every game: the
// two of them at the top (partner A's heart, partner B's star, scores, a glowing ring on whoever's turn it is, a green
// dot when the other one is here), a big line saying whose turn it is (or how it ended), the game's own
// board, and a strip at the bottom for "here", the nudge and "again ♡". Before the first match: how to
// play and a start button. The game only draws its board: `<Game duo={duo} />`.
//
// Made for each other (phase 7b, `card.made`): before a match, and after one when they tap "make one
// back ♡", the game's own screen shows its maker (`duo.making`); a start carries what was made.
//
// The finish waits for the game: a card with `holdsReveal` calls `duo.reveal(origin?)` once its last
// move has landed (four in a row: when the winning piece stops bouncing); then the result shows, the
// winner's phone gets a little burst of hearts or stars and a success tap.

const NUDGE_AGAIN_MS = 10 * 60_000;
const REVEAL_SAFETY_MS = 2500;
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A card's own words (status, result, chip, note…): if one throws, the frame's default is used. */
export function cardSays(fn, ...args) {
  if (typeof fn !== "function") return undefined;
  try {
    return fn(...args) ?? undefined;
  } catch (error) {
    console.error("duo card hook broke:", error);
    return undefined;
  }
}

/** Partner A's mark (a heart) and partner B's (a star): on their avatars, and in games that want them. */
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

export default function DuoStage({ card, onClose }) {
  const [shown, setShown] = useState(card);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (card) setShown(card);
    else setMenu(false);
  }, [card]);
  // A board that failed to load its code gets a fresh attempt ("try again" bumps this).
  const [attempt, setAttempt] = useState(0);
  const Game = useMemo(() => (shown ? lazy(shown.load) : null), [shown, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <GameSheet
      open={Boolean(card)}
      title={shown?.title ?? ""}
      onClose={onClose}
      stageClassName="duo-stage"
      trailing={
        shown && (
          <button type="button" className="duo-menu-button" onClick={() => setMenu(true)} aria-label="game menu" aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </svg>
          </button>
        )
      }
    >
      {shown && <DuoRoom key={shown.id} card={shown} Game={Game} open={Boolean(card)} menu={menu} onMenu={setMenu} onReload={() => setAttempt((n) => n + 1)} />}
    </GameSheet>
  );
}

function DuoRoom({ card, Game, open, menu, onMenu, onReload }) {
  const duo = useDuo(card.id, { enabled: open });
  const revealedRoom = useReveal(duo, card);
  // A game may take the headline for a moment (a cheer, "unfolding… ✨"): duo.say(text), duo.say(null).
  // What's happening now outranks "last game", which then stays away for this match.
  const [said, setSaid] = useState(null);
  const spoke = useRef(null);
  if (said) spoke.current = duo.match?.id ?? null;
  useEffect(() => setSaid(null), [duo.match?.id]);
  // A made game's maker: shown before the first match, and again when they make another.
  const [remaking, setRemaking] = useState(false);
  useEffect(() => setRemaking(false), [duo.match?.id]);
  const making = Boolean(card.made) && !duo.loading && !duo.failed && (!duo.match || (remaking && duo.done));
  const room = useMemo(() => ({ ...revealedRoom, say: setSaid, making, make: card.made ? (on = true) => setRemaking(on) : undefined }), [revealedRoom, making, card.made]);
  const lastGame = useLastGame(room, card);
  let body;
  if (duo.loading) body = <PageLoader />;
  else if (duo.failed)
    body = (
      <div className="duo-lobby">
        <p className="duo-lobby__note">couldn’t load the game ♡</p>
        <button type="button" className="duo-button" onClick={duo.retry}>
          try again
        </button>
      </div>
    );
  else if (making)
    body = (
      <GameGuard key="maker" game={card.id} matchId="maker" version={0} onRetry={duo.retry} onReload={onReload}>
        <Suspense fallback={<PageLoader />}>
          <Game duo={room} card={card} />
        </Suspense>
      </GameGuard>
    );
  else if (!duo.match) body = <Lobby duo={duo} card={card} />;
  else
    body = (
      <GameGuard key={duo.match.id} game={card.id} matchId={duo.match.id} version={duo.match.version} onRetry={duo.retry} onReload={onReload}>
        <Suspense fallback={<PageLoader />}>
          {/* A new match is a new board: nothing carries over from the last one (animations, marks). */}
          <Game duo={room} card={card} />
        </Suspense>
      </GameGuard>
    );
  const playing = Boolean(duo.match) && !duo.loading && !duo.failed && !making;
  return (
    <div className="duo" data-kind={card.kind} data-me={duo.me ?? undefined} data-waiting={(duo.theirTurn && !duo.done) || undefined}>
      <Players duo={room} card={card} />
      {/* The headline and the game sit together as one block, centred in the room left. */}
      <div className="duo__board" data-playing={playing || undefined}>
        {playing && card.headline !== false && <Headline duo={room} card={card} override={said ? { text: said } : spoke.current === duo.match?.id ? null : lastGame} />}
        <div className="duo__game" style={playing && card.maxHeight ? { "--game-max": card.maxHeight } : undefined}>
          {body}
        </div>
        {duo.error && duo.match && (
          <p className="duo-toast" role="alert" key={duo.error}>
            {duo.error}
          </p>
        )}
      </div>
      {/* A live game may want every pixel mid-race: card.hideStrip(duo) → true. */}
      {duo.match && !making && !cardSays(card.hideStrip, room) && <Strip duo={room} card={card} />}
      <Burst burst={room.burst} />
      {menu && <Menu duo={duo} card={card} onClose={() => onMenu(false)} />}
    </div>
  );
}

/**
 * A game that breaks (a bad saved draft, an unexpected board) only breaks its own board, never the
 * whole app: a gentle note and "try again", which remounts it.
 */
class GameGuard extends Component {
  constructor(props) {
    super(props);
    this.state = { broken: false };
  }
  static getDerivedStateFromError(error) {
    // Its code couldn't be downloaded (the website just after an update): only a reload helps.
    const missingCode = /Importing a module script failed|dynamically imported module|Loading chunk|error loading dynamically/i.test(String(error?.message ?? error));
    return { broken: true, missingCode };
  }
  componentDidCatch(error) {
    console.error(`duo game ${this.props.game} broke:`, error);
    // Whatever this game kept on the phone for this match may be what broke it (others' drafts stay).
    try {
      for (const key of localStore.keys()) {
        if ((key.startsWith("ilov3u-duo-draft:") && key.includes(this.props.matchId)) || key.startsWith(`ilov3u-duo:${this.props.game}:`)) localStore.removeItem(key);
      }
    } catch {
      // Storage unavailable.
    }
  }
  componentDidUpdate(previous) {
    // A newer board arrived: give it a fresh chance.
    if (this.state.broken && previous.version !== this.props.version) this.setState({ broken: false });
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div className="duo-lobby">
        <p className="duo-lobby__note">something went wobbly on this board ♡</p>
        <button
          type="button"
          className="duo-button"
          onClick={async () => {
            if (this.state.missingCode && typeof location !== "undefined" && location.protocol !== "capacitor:") {
              location.reload();
              return;
            }
            await this.props.onRetry?.();
            this.props.onReload?.();
            this.setState({ broken: false });
          }}
        >
          try again
        </button>
      </div>
    );
  }
}

/**
 * The finish, timed by the game: `revealed` (false while a `holdsReveal` game's last move is still
 * landing), `reveal(origin)`, and the celebration it sets off. A match that was already over when it
 * opened shows its result at once, and is celebrated only if this phone hasn't seen that ending yet
 * (whoever finished their part first and comes back later still gets their moment).
 */
function useReveal(duo, card) {
  const { match, me, result } = duo;
  const firstSeen = useRef(new Map());
  const [revealedId, setRevealedId] = useState(null);
  const [burst, setBurst] = useState(null);
  if (match && !firstSeen.current.has(match.id)) firstSeen.current.set(match.id, { status: match.status, seen: match.status === "done" && seenResults().has(match.id) });
  const first = match ? firstSeen.current.get(match.id) : null;
  const openedDone = first?.status === "done";
  // Over before it opened, and this phone never saw how it ended: it still deserves its moment.
  const unseenFinish = openedDone && !first.seen;
  // Over and already seen here: shown quietly at once. Over but unseen: a game that holds its reveal
  // replays its last moment and reveals when it lands (with the safety timer behind it).
  const quietlyDone = openedDone && !unseenFinish;
  // Ended early (given up, stopped): nothing is landing, so the result shows at once.
  const revealed = !duo.done || !card.holdsReveal || quietlyDone || Boolean(result?.ended) || revealedId === match?.id;

  // The scores keep their old numbers until the result shows (they'd give the ending away).
  const heldStats = useRef(duo.stats);
  if (revealed) heldStats.current = duo.stats;

  const celebrated = useRef(new Set());
  const celebrate = useCallback(
    (origin) => {
      if (!match || celebrated.current.has(match.id) || quietlyDone || !result) return;
      celebrated.current.add(match.id);
      const coop = card.kind !== "versus";
      // Real wins only: a win handed over by giving up gets no fireworks.
      const good = coop ? result.won === true : result.winner === me && result.ended !== "resigned";
      const tie = !coop && result.winner === "draw";
      const still = reducedMotion();
      if (good) {
        haptic("success");
        if (!still) setBurst({ key: match.id, origin: origin ?? null, owners: coop ? ["a", "b"] : [me], count: 20 });
      } else if (tie) {
        // A tie is a together moment: a small burst of both.
        haptic("light");
        if (!still) setBurst({ key: match.id, origin: origin ?? null, owners: ["a", "b"], count: 10 });
      } else haptic("light");
    },
    [match, quietlyDone, result, card.kind, me],
  );
  const reveal = useCallback(
    (origin) => {
      if (!match) return;
      setRevealedId(match.id);
      celebrate(origin);
    },
    [match, celebrate],
  );
  // Games without a held reveal (or a game that never calls back): celebrate as the result arrives.
  useEffect(() => {
    if (!duo.done) return undefined;
    if (quietlyDone) return undefined;
    if (openedDone && !duo.fresh) return undefined;
    if (!card.holdsReveal || result?.ended) {
      celebrate(null);
      return undefined;
    }
    const timer = setTimeout(() => reveal(null), card.revealWithin ?? REVEAL_SAFETY_MS);
    return () => clearTimeout(timer);
  }, [duo.done, match?.id, duo.fresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = revealed ? duo.stats : heldStats.current;
  return useMemo(() => ({ ...duo, stats, revealed, reveal, burst }), [duo, stats, revealed, reveal, burst]);
}

/** The two of them: partner A's heart and partner B's star, scores, whose turn (a glowing ring), "here" on the other one. */
function Players({ duo, card }) {
  const { me, them, names, stats, match } = duo;
  if (!me) return <div className="duo-players" aria-hidden="true" />;
  const team = card.kind !== "versus";
  const scored = (stats?.played ?? 0) > 0;
  const waiting = (role) => match?.status === "active" && (match.turn === role || match.turn === "both");
  const seat = (role) => (
    <div className="duo-seat" data-owner={role} data-turn={waiting(role) || undefined} data-side={role === me ? "me" : "them"}>
      <span className="duo-seat__dot" aria-hidden="true">
        <Mark owner={role} />
        {role === them && duo.here && <span className="duo-seat__here" />}
      </span>
      <span className="duo-seat__name">{role === me ? "you" : names[role]}</span>
      {!team && scored && <Score value={stats?.[role] ?? 0} />}
    </div>
  );
  return (
    <div className="duo-players" role="group" aria-label={playersLabel(duo, team)}>
      {seat(me)}
      <div className="duo-players__middle" aria-hidden="true">
        {team ? (
          <span className="duo-players__team">
            {stats?.best != null ? `best ${stats.best} ♡` : card.kind === "fun" ? "just us ♡" : "team us ♡"}
          </span>
        ) : (
          <>
            <span className="duo-players__vs">vs</span>
            {stats?.draws > 0 && <span className="duo-players__ties">{`${stats.draws} ${stats.draws === 1 ? "tie" : "ties"}`}</span>}
          </>
        )}
      </div>
      {seat(them)}
    </div>
  );
}

/** A score that does a little hop when it goes up. */
function Score({ value }) {
  const first = useRef(value);
  const bumped = value !== first.current;
  return (
    <span className="duo-seat__score" key={value} data-bump={bumped || undefined}>
      {value}
    </span>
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

/** The big line above the board: your turn, they're thinking, or how it ended. */
function Headline({ duo, card, override }) {
  const { names, them, me, match } = duo;
  const themName = names[them] ?? "them";
  const last = useRef({ text: "", owner: null });
  let text;
  let owner = null;
  if (override && duo.fresh) {
    return (
      <p className="duo-headline" data-override aria-live="polite">
        {override.label && <span className="duo-headline__label">{override.label}</span>}
        {override.text}
      </p>
    );
  }
  if (duo.done && !duo.revealed) {
    // The last piece is still landing: the line before it stays, faintly, until the result pops in.
    return (
      <p className="duo-headline" data-owner={last.current.owner ?? undefined} data-holding>
        {last.current.text}
      </p>
    );
  }
  if (!duo.fresh) {
    // What's kept on the phone may be old ("thinking…" when it's really your turn): wait a moment.
    return <p className="duo-headline" aria-hidden="true" />;
  }
  if (duo.done) {
    text = cardSays(card.result, duo) ?? resultLine(duo, card);
    owner = card.kind === "versus" && (duo.result?.winner === "a" || duo.result?.winner === "b") ? duo.result.winner : null;
  } else if (duo.myTurn) {
    text = cardSays(card.status, duo) ?? (match.turn === "both" ? "your move ♡" : "your turn ♡");
    owner = me;
  } else if (duo.theirTurn) {
    text = cardSays(card.status, duo) ?? (duo.here ? `${themName}’s thinking… (˘･_･˘)` : `waiting for ${themName} ♡`);
    owner = them;
  } else text = cardSays(card.status, duo) ?? "";
  if (!duo.done) last.current = { text, owner };
  // A kaomoji at the end reads better smaller, in the plain font.
  const face = /\s(\(.+)$/.exec(text);
  return (
    <p className="duo-headline" data-owner={owner ?? undefined} data-done={duo.done || undefined} aria-live="polite">
      {face ? (
        <>
          {text.slice(0, face.index)} <span className="duo-headline__face">{face[1]}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
}

/** Before the first match: what it is, how to play, any options, and the start button. */
function Lobby({ duo, card }) {
  // An option's default may follow the moment (`default: (duo) => …`, e.g. "race" while they're
  // here) until this person picks one themselves.
  const [picked, setPicked] = useState({});
  const options = Object.fromEntries(
    (card.options ?? []).map((option) => [option.id, Object.hasOwn(picked, option.id) ? picked[option.id] : typeof option.default === "function" ? (cardSays(option.default, duo) ?? option.choices[0]?.value) : (option.default ?? option.choices[0]?.value)]),
  );
  const Icon = card.Icon;
  const themName = duo.names[duo.them] ?? "them";
  const label = card.kind === "versus" ? `challenge ${themName}` : card.kind === "team" ? "start together ♡" : "let’s play ♡";
  return (
    <div className="duo-lobby">
      {Icon && (
        <span className="duo-lobby__art" aria-hidden="true">
          <Icon />
        </span>
      )}
      <h3 className="duo-lobby__title">{card.title}</h3>
      {card.how?.length > 0 && (
        <ul className="duo-lobby__how">
          {card.how.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {(card.options ?? []).map((option) => (
        <div className="duo-choice" role="radiogroup" aria-label={option.label} key={option.id}>
          <span className="duo-choice__label">{option.label}</span>
          <div className="duo-choice__row">
            {option.choices.map((choice) => (
              <button
                type="button"
                key={String(choice.value)}
                role="radio"
                aria-checked={options[option.id] === choice.value}
                className="duo-choice__pill"
                onClick={() => setPicked((now) => ({ ...now, [option.id]: choice.value }))}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="duo-button duo-button--big" disabled={duo.pending} onClick={() => duo.start(card.options?.length ? options : undefined)}>
        {label}
      </button>
      <p className="duo-lobby__note">{cardSays(card.lobbyNote, duo, options) ?? (card.mode === "live" ? `best when you’re both here ♡ ${themName} gets a little ping` : `no rush ♡ ${themName} gets a little ping`)}</p>
      {duo.error && (
        <p className="duo-lobby__error" role="alert">
          {duo.error}
        </p>
      )}
    </div>
  );
}

/** The bottom strip: who's here, the nudge, and "again ♡" (the big line above the board says the rest). */
function Strip({ duo, card }) {
  const { match, names, them, me, stats } = duo;
  // "nudged ♡" turns back into "nudge ♡" once ten minutes have passed, even if nothing else changes.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!match?.nudgedAt) return undefined;
    const left = Date.parse(match.nudgedAt) + NUDGE_AGAIN_MS - Date.now();
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setTick((n) => n + 1), left + 50);
    return () => clearTimeout(timer);
  }, [match?.nudgedAt]);
  const themName = names[them] ?? "them";
  // No connection: the moves made are safe here, and go out by themselves (request 481 A).
  if (duo.unsent) {
    return (
      <div className="duo-strip">
        <span className="duo-strip__line duo-strip__line--quiet" role="status">your move is kept ♡ it goes out when you’re back online</span>
      </div>
    );
  }
  const here = (
    <span className="duo-strip__here">
      <span className="duo-strip__dot" aria-hidden="true" />
      {themName} is here
    </span>
  );
  if (duo.done) {
    if (!duo.revealed) return <div className="duo-strip" aria-hidden="true" />;
    // Something the players bar doesn't already say: a run of wins, or who starts the next one.
    const nextFirst = match.nextFirst ?? (match.first === me ? them : me);
    const run =
      card.kind === "versus"
        ? stats?.streak > 1 && stats?.streakBy
          ? stats.streakBy === me
            ? `${stats.streak} wins in a row ✨`
            : `${themName} has won ${stats.streak} in a row`
          : null
        : stats?.streak > 1
          ? card.kind === "team"
            ? `${stats.streak} wins in a row, together ✨`
            : `${stats.streak} good ones in a row ✨`
          : null;
    // Live games have no turns: no "who goes first", just an invitation.
    const together = card.mode === "live" || card.mode === "rounds";
    const line = run ?? cardSays(card.againLine, duo) ?? (together ? "one more? ♡" : nextFirst === me ? "you go first next ♡" : `${themName} goes first next ♡`);
    return (
      <div className="duo-strip" data-tone="done">
        <span className="duo-strip__line duo-strip__line--quiet">{line}</span>
        {card.made ? (
          <button type="button" className="duo-button" disabled={duo.pending} onClick={() => duo.make?.()}>
            {match.view?.making ? "make another ♡" : "make one back ♡"}
          </button>
        ) : (
          <button type="button" className="duo-button" disabled={duo.pending} onClick={() => duo.start(cardSays(card.again, duo))}>
            again ♡
          </button>
        )}
      </div>
    );
  }
  if (duo.myTurn) {
    // A game may put its own quiet tip here (letter garden, during its 80 seconds).
    const note = cardSays(card.note, duo);
    return <div className="duo-strip">{duo.here && !note ? here : <span className="duo-strip__line duo-strip__line--quiet">{note ?? "no rush ♡ take your time"}</span>}</div>;
  }
  const nudgedRecently = match.nudgedAt && Date.now() - Date.parse(match.nudgedAt) < NUDGE_AGAIN_MS;
  return (
    <div className="duo-strip">
      {duo.here ? (
        here
      ) : (
        <>
          <span className="duo-strip__line duo-strip__line--quiet">{nudgedRecently ? `nudged ♡ ${themName} got a gentle ping` : `${themName} gets a ping ♡`}</span>
          {duo.theirTurn && me && !nudgedRecently && (
            <button type="button" className="duo-button duo-button--soft" onClick={duo.nudge}>
              nudge ♡
            </button>
          )}
        </>
      )}
    </div>
  );
}

function resultLine({ result, me, them, names }, card) {
  if (!result) return "finished ♡";
  if (card.kind !== "versus") {
    if (result.ended === "stopped") return typeof result.score === "number" ? `stopped early · ${result.score}` : "stopped early ♡";
    const score = typeof result.score === "number" ? ` · ${result.score}` : "";
    return result.won === false ? `so close ♡${score}` : `you did it together ♡${score}`;
  }
  if (result.winner === "draw") return "a perfect tie ♡";
  if (result.ended === "resigned") return result.winner === me ? `${names[them]} gave you this one ♡` : `you gave ${names[them]} this one ♡`;
  return result.winner === me ? "you won! ✨ (ﾉ◕ヮ◕)ﾉ*:・ﾟ✧" : `${names[them]} got this one ♡`;
}

/**
 * How the last game ended, for a few seconds, when a new one started before this phone saw it (partner B
 * tapped "again ♡" straight away, or started one while partner A was away). Each ending shows once.
 */
const SEEN_KEY = "ilov3u:duo-seen-results";
function seenResults() {
  try {
    return new Set(JSON.parse(localStore.getItem(SEEN_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}
function markSeen(id) {
  try {
    const seen = [...seenResults(), id].slice(-60);
    localStore.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Storage unavailable: it may show once more, that's all.
  }
}
function useLastGame(duo, card) {
  const { match, last } = duo;
  const [shown, setShown] = useState(null);
  // An ending seen on screen (revealed) counts as seen after a couple of seconds.
  useEffect(() => {
    if (match && duo.done && duo.revealed) markSeen(match.id);
  }, [match?.id, duo.done, duo.revealed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!duo.active || !duo.fresh || !last?.id || !last.result || seenResults().has(last.id)) return undefined;
    markSeen(last.id);
    setShown(last);
    const timer = setTimeout(() => setShown(null), 4500);
    return () => clearTimeout(timer);
  }, [duo.active, duo.fresh, last?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown || !duo.active) return null;
  const line = cardSays(card.result, { ...duo, result: shown.result }) ?? resultLine({ ...duo, result: shown.result }, card);
  return { label: "last game", text: line.replace(/\s\(.+$/, "") };
}

/** A little burst of hearts and/or stars from the middle of the board (or where the game says). */
function Burst({ burst }) {
  const host = useRef(null);
  const [bits, setBits] = useState([]);
  useEffect(() => {
    if (!burst) return undefined;
    const box = host.current?.getBoundingClientRect();
    const width = box?.width ?? 0;
    // Kept away from the edges, so the whole burst stays on screen.
    const x = Math.min(width * 0.68, Math.max(width * 0.32, burst.origin && box ? burst.origin.x - box.left : width / 2));
    const y = burst.origin && box ? burst.origin.y - box.top : (box?.height ?? 0) * 0.45;
    const count = burst.count ?? 20;
    setBits(
      Array.from({ length: count + 4 }, (_, i) => {
        const angle = (i / (count + 4)) * Math.PI * 2 + Math.random() * 0.5;
        const distance = 60 + Math.random() * 70;
        return {
          i,
          x,
          y,
          size: i >= count ? 12 : Math.round(14 + Math.random() * 10),
          sparkle: i >= count,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance - 30,
          spin: Math.round(Math.random() * 120 - 60),
          delay: Math.round(Math.random() * 90),
          owner: burst.owners[i % burst.owners.length],
        };
      }),
    );
    const timer = setTimeout(() => setBits([]), 1300);
    return () => clearTimeout(timer);
  }, [burst?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="duo-burst" ref={host} aria-hidden="true">
      {bits.map((bit) => (
        <span
          key={bit.i}
          className="duo-burst__bit"
          data-owner={bit.owner}
          data-sparkle={bit.sparkle || undefined}
          style={{ left: bit.x, top: bit.y, width: bit.size, height: bit.size, margin: `${-bit.size / 2}px 0 0 ${-bit.size / 2}px`, "--dx": `${bit.dx}px`, "--dy": `${bit.dy}px`, "--spin": `${bit.spin}deg`, animationDelay: `${bit.delay}ms` }}
        >
          {bit.sparkle ? "✦" : <Mark owner={bit.owner} />}
        </span>
      ))}
    </div>
  );
}

/** The ⋯ menu: how to play, keep playing, and (gently) ending the game early. */
function Menu({ duo, card, onClose }) {
  const [confirming, setConfirming] = useState(false);
  const panel = useRef(null);
  useEffect(() => {
    const opener = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  const themName = duo.names[duo.them] ?? "them";
  const versus = card.kind === "versus";
  // A game may say what ending means right now (`endText: (duo) => ({ label, confirm, cancel?, stay? })`).
  const custom = duo.active ? cardSays(card.endText, duo) : null;
  useEffect(() => {
    // Escape closes the menu only, not the game behind it (GameSheet listens on the document too).
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  return (
    <div className="duo-menu" role="dialog" aria-modal="true" aria-label="game menu" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="duo-menu__panel" ref={panel} tabIndex={-1}>
        <h3>{card.title}</h3>
        {card.how?.length > 0 && (
          <ul className="duo-lobby__how">
            {card.how.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {confirming ? (
          <div className="duo-menu__confirm">
            <span>{custom?.confirm ?? (duo.match?.version === 0 ? "nobody’s moved yet, cancel this game?" : versus ? `give this one to ${themName}?` : "stop here for both of you? ♡")}</span>
            <button type="button" className="duo-button" onClick={onClose}>
              {custom?.cancel ?? "no, keep playing ♡"}
            </button>
            <button
              type="button"
              className="duo-text-button"
              onClick={async () => {
                await duo.end();
                onClose();
              }}
            >
              {custom ? (custom.yes ?? "yes, end it") : duo.match?.version === 0 ? "yes, cancel it" : versus ? `yes, ${themName} wins this one` : "yes, stop here"}
            </button>
          </div>
        ) : (
          <>
            <button type="button" className="duo-button" onClick={onClose}>
              {duo.active ? (custom?.stay ?? "keep playing ♡") : "close"}
            </button>
            {duo.active && cardSays(card.canEnd, duo) !== false && (
              <button type="button" className="duo-text-button" onClick={() => setConfirming(true)}>
                {custom?.label ?? (duo.match?.version === 0 ? "cancel this game" : versus ? `let ${themName} have this one` : "stop this game")}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
