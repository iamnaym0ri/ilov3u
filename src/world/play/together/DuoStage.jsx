import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import PageLoader from "../../../shared/PageLoader.jsx";
import { useNavigate } from "react-router";
import GameSheet from "../games/GameSheet.jsx";
import { useDuo, useDuoSummary } from "./useDuo.js";
import { DUO_GAMES } from "./registry.js";
import Lobby from "./Lobby.jsx";
import { forgetCard } from "./outOfCard.js";
import { Mark, Players } from "./Players.jsx";
import Soft from "./games/_live/Heart.jsx";
import { Card, Go, HeadButton, Quiet, SoundButton } from "../games/_solo/Solo.jsx";
import { feel } from "../games/_solo/feel.js";
import { burst as fling, stillness } from "../games/_solo/motion.js";
import "./together.css";
import { localStore } from "../../../lib/deviceUser.js";

export { Mark };

// A two-player game, open. The frame is the same for every game, and the same hand as the games for one (_solo/): its ground
// runs through the whole screen (`card.ground`: one of solo.css's; `card.place`: a drawing of the game's own behind everything,
// loaded like the game, `{ duo, state: "lobby" | "making" | "play" | "done" }`), sound and "?" in the header, the two of them at
// the top on their beam (Players.jsx: whose turn it is, who's here, the score), the game's own board, and at the foot the line
// that speaks (whose turn, or how it ended) with what can be done now: the nudge, another game that waits, "again". Before the
// first match: the game showing itself and a start button (Lobby.jsx). The game only draws its board: `<Game duo={duo} />`.
//
// Made for each other (phase 7b, `card.made`): before a match, and after one when they tap "make one
// back ♡", the game's own screen shows its maker (`duo.making`); a start carries what was made.
//
// The finish waits for the game: a card with `holdsReveal` calls `duo.reveal(origin?)` once its last
// move has landed (four in a row: when the winning piece stops bouncing); then the result shows, the
// winner's phone gets a few hearts or stars and a success tap, and on both phones the two walk to each
// other at the top (`moment`).

const NUDGE_AGAIN_MS = 10 * 60_000;
const REVEAL_SAFETY_MS = 2500;
/** A game begins: what's sent flies to them and wakes them, before the board comes. */
const SEND_MS = 760;
/** The ground of each row of games, unless a card has its own (`card.ground`). */
const GROUNDS = { made: "lilac", versus: "blush", fun: "apricot", team: "sky" };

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

export default function DuoStage({ card, onClose }) {
  const [shown, setShown] = useState(card);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (card) setShown(card);
    else setMenu(false);
  }, [card]);
  // Gone back into its card, or on to another game from in here: that card is no longer where it came from.
  const from = useRef(null);
  useEffect(() => {
    if (card) {
      if (from.current && from.current !== card.id) forgetCard();
      from.current = card.id;
      return undefined;
    }
    if (!from.current) return undefined;
    from.current = null;
    const timer = setTimeout(forgetCard, 400);
    return () => clearTimeout(timer);
  }, [card]);
  // A board that failed to load its code gets a fresh attempt ("try again" bumps this).
  const [attempt, setAttempt] = useState(0);
  const Game = useMemo(() => (shown ? lazy(shown.load) : null), [shown, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  // The board's code comes while the start page is up, so "start" goes straight on to it.
  useEffect(() => void shown?.load?.()?.catch?.(() => {}), [shown]);
  return (
    <GameSheet
      open={Boolean(card)}
      title={shown?.title ?? ""}
      onClose={onClose}
      stageClassName="duo-stage"
      trailing={
        shown && (
          <>
            <SoundButton />
            <HeadButton icon="help" label="game menu" aria-haspopup="dialog" onClick={() => setMenu(true)} />
          </>
        )
      }
    >
      {shown && <DuoRoom key={shown.id} card={shown} Game={Game} open={Boolean(card)} menu={menu} onMenu={setMenu} onReload={() => setAttempt((n) => n + 1)} />}
    </GameSheet>
  );
}

function DuoRoom({ card, Game, open, menu, onMenu, onReload }) {
  const closeMenu = useCallback(() => onMenu(false), [onMenu]);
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
  // A game begins: the server says so in a blink, but first what was sent arrives and wakes them (Lobby.jsx draws it).
  const [sending, setSending] = useState(false);
  const { start } = duo;
  const begin = useCallback(
    async (options) => {
      setSending(true);
      feel("right");
      const [match] = await Promise.all([start(options), new Promise((rest) => setTimeout(rest, stillness() ? 0 : SEND_MS))]);
      setSending(false);
      return match;
    },
    [start],
  );
  const lobby = !making && !duo.loading && !duo.failed && (!duo.match || sending);
  let body;
  if (duo.loading) body = <PageLoader />;
  else if (duo.failed)
    body = (
      <div className="duo-lobby">
        <p className="duo-lobby__note">couldn’t load the game</p>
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
  else if (lobby) body = <Lobby duo={duo} card={card} sending={sending} onStart={begin} />;
  else
    body = (
      <GameGuard key={duo.match.id} game={card.id} matchId={duo.match.id} version={duo.match.version} onRetry={duo.retry} onReload={onReload}>
        <Suspense fallback={<PageLoader />}>
          {/* A new match is a new board: nothing carries over from the last one (animations, marks). */}
          <Game duo={room} card={card} />
        </Suspense>
      </GameGuard>
    );
  const playing = Boolean(duo.match) && !duo.loading && !duo.failed && !making && !lobby;
  const Place = useMemo(() => (card.place ? lazy(card.place) : null), [card]);
  const hush = playing && cardSays(card.hideStrip, room);
  return (
    <div className="duo" data-kind={card.kind} data-ground={card.ground ?? GROUNDS[card.kind]} data-game={card.id} data-me={duo.me ?? undefined} data-waiting={(duo.theirTurn && !duo.done) || undefined}>
      {Place && (
        <Suspense fallback={null}>
          <div className="bo-place" aria-hidden="true">
            <Place duo={room} state={making ? "making" : playing ? (duo.done ? "done" : "play") : "lobby"} />
          </div>
        </Suspense>
      )}
      <Players duo={sending ? { ...room, match: null } : room} card={card} waking={sending} />
      <div className="duo__board" data-playing={playing || undefined}>
        <Rooms at={making ? "maker" : playing ? duo.match.id : "start"} max={playing ? card.maxHeight : undefined}>
          {body}
        </Rooms>
        {duo.error && duo.match && (
          <p className="duo-toast" role="alert" key={duo.error}>
            {duo.error}
          </p>
        )}
      </div>
      {playing && (
        <div className="duo-foot" data-done={(duo.done && duo.revealed) || undefined} data-short={hush || undefined}>
          {card.headline !== false && <Headline duo={room} card={card} override={said ? { text: said } : spoke.current === duo.match?.id ? null : lastGame} />}
          {/* A live game may want every pixel mid-race: card.hideStrip(duo) → true. */}
          {!hush && <Strip duo={room} card={card} />}
        </div>
      )}
      <Cheer burst={room.burst} />
      <Menu open={menu} duo={duo} card={card} playing={playing} onClose={closeMenu} />
    </div>
  );
}

/**
 * The board, and the one it takes the place of: the old one stays a moment and fades while the new one is already there (it only
 * ever changes its opacity, so whatever a game pins to the screen stays where it is).
 */
function Rooms({ at, max, children }) {
  const [shown, setShown] = useState([{ at, max, children }]);
  const seen = useRef(children);
  const room = useRef(null);
  const last = shown.at(-1);
  if (last.at !== at) {
    // (It goes from exactly where it lay: what's round it may take more or less room by now.)
    const was = room.current && { top: room.current.offsetTop, height: room.current.offsetHeight };
    setShown([...shown.filter((one) => one.at !== at).slice(-1).map((one) => ({ ...one, was, children: seen.current, gone: true })), { at, max, children }]);
  }
  useLayoutEffect(() => void (seen.current = children));
  useEffect(() => {
    if (shown.length < 2) return undefined;
    const timer = setTimeout(() => setShown((all) => all.slice(-1)), stillness() ? 0 : 240);
    return () => clearTimeout(timer);
  }, [shown]);
  return shown.map((one) => (
    <div key={one.at} ref={one.gone ? undefined : room} className="duo__game" data-gone={one.gone || undefined} inert={one.gone || undefined} style={one.gone ? one.was : max ? { "--game-max": max } : undefined}>
      {one.at === at && !one.gone ? children : one.children}
    </div>
  ));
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
  const [moment, setMoment] = useState(null);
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
      if (!result.ended) setMoment({ key: match.id, kind: tie ? "tie" : good ? "won" : coop ? "almost" : "theirs" });
      if (good) {
        feel("win");
        setBurst({ key: match.id, origin: origin ?? null, owners: coop ? ["a", "b"] : [me], count: 12 });
      } else if (tie) {
        // A tie is a together moment: a small burst of both.
        feel("right", 1);
        setBurst({ key: match.id, origin: origin ?? null, owners: ["a", "b"], count: 8 });
      } else feel("right", 1);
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
  return useMemo(() => ({ ...duo, stats, revealed, reveal, burst, moment }), [duo, stats, revealed, reveal, burst, moment]);
}

/** The line that speaks, at the foot: your turn, they're thinking, or how it ended. */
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
        <span className="duo-headline__say" key={override.text}>
          <Soft>{override.text}</Soft>
        </span>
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
    text = cardSays(card.status, duo) ?? (match.turn === "both" ? "your move" : "your turn");
    owner = me;
  } else if (duo.theirTurn) {
    text = cardSays(card.status, duo) ?? (duo.here ? `${themName}’s thinking…` : `waiting for ${themName}`);
    owner = them;
  } else text = cardSays(card.status, duo) ?? "";
  if (!duo.done) last.current = { text, owner };
  // A kaomoji at the end reads better smaller, in the plain font; a heart too.
  const face = /\s(\(.+)$/.exec(text);
  return (
    <p className="duo-headline" data-owner={owner ?? undefined} data-done={duo.done || undefined} aria-live="polite">
      <span className="duo-headline__say" key={text}>
        {face ? (
          <>
            {text.slice(0, face.index)} <span className="duo-headline__face">{face[1]}</span>
          </>
        ) : (
          <Soft>{text}</Soft>
        )}
      </span>
    </p>
  );
}

/** Another game that waits for this person's move, from what the phone already knows (the list keeps it current). */
function useWaitingElsewhere(id) {
  const { data } = useDuoSummary({ enabled: false });
  const when = (game) => Date.parse(data.games[game.id].live.updatedAt) || 0;
  return data?.me ? (DUO_GAMES.filter((game) => game.id !== id && data.games?.[game.id]?.live?.yourTurn).sort((a, b) => when(a) - when(b))[0] ?? null) : null;
}

/** "hush waits for you": the way on to it, without going back to the list first. */
function Elsewhere({ game }) {
  const navigate = useNavigate();
  const Icon = game.Icon;
  return (
    <button type="button" className="duo-elsewhere" onClick={() => navigate({ pathname: "/world/play", search: `?duo=${game.id}` }, { replace: true, state: { over: true } })}>
      <span className="duo-elsewhere__art" aria-hidden="true">
        {Icon ? <Icon /> : null}
      </span>
      <span className="duo-elsewhere__words">
        <strong>{game.title}</strong>
        <span>waits for you</span>
      </span>
      <svg className="duo-elsewhere__go" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

/** Under the line that speaks: who's here, the nudge, another game that waits, and "again". */
function Strip({ duo, card }) {
  const { match, names, them, me, stats } = duo;
  const elsewhere = useWaitingElsewhere(card.id);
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
        <span className="duo-strip__line duo-strip__line--quiet" role="status">your move is kept, it goes out when you’re back online</span>
      </div>
    );
  }
  const here = <span className="duo-strip__here">{themName} is here</span>;
  if (duo.done) {
    if (!duo.revealed) return <div className="duo-strip" aria-hidden="true" />;
    // Something the players bar doesn't already say: a run of wins, or who starts the next one.
    const nextFirst = match.nextFirst ?? (match.first === me ? them : me);
    const run =
      card.kind === "versus"
        ? stats?.streak > 1 && stats?.streakBy
          ? stats.streakBy === me
            ? `${stats.streak} wins in a row`
            : `${themName} has won ${stats.streak} in a row`
          : null
        : stats?.streak > 1
          ? card.kind === "team"
            ? `${stats.streak} wins in a row, together`
            : `${stats.streak} good ones in a row`
          : null;
    // Live games have no turns: no "who goes first", just an invitation.
    const together = card.mode === "live" || card.mode === "rounds";
    const line = run ?? cardSays(card.againLine, duo) ?? (together ? "one more?" : nextFirst === me ? "you go first next" : `${themName} goes first next`);
    return (
      <div className="duo-strip" data-tone="done">
        <Go className="duo-button" disabled={duo.pending} onClick={() => (card.made ? (feel("tap"), duo.make?.()) : (feel("gone"), duo.start(cardSays(card.again, duo))))}>
          <span className="bo-again">
            {card.made ? (match.view?.making ? "make another" : "make one back") : "again"}
            {line && <small>{line.replace(/ ♡$/, "")}</small>}
          </span>
        </Go>
      </div>
    );
  }
  if (duo.myTurn) {
    // A game may put its own quiet tip here (letter garden, during its 80 seconds).
    const note = cardSays(card.note, duo);
    return <div className="duo-strip">{duo.here && !note ? here : <span className="duo-strip__line duo-strip__line--quiet">{note ?? "no rush, take your time"}</span>}</div>;
  }
  const nudgedRecently = match.nudgedAt && Date.now() - Date.parse(match.nudgedAt) < NUDGE_AGAIN_MS;
  const canNudge = !duo.here && duo.theirTurn && me && !nudgedRecently;
  return (
    <div className="duo-strip">
      {elsewhere ? (
        <Elsewhere game={elsewhere} />
      ) : duo.here ? (
        here
      ) : (
        <span className="duo-strip__line duo-strip__line--quiet">{nudgedRecently ? `${themName} got a gentle nudge` : `${themName} knows, no rush`}</span>
      )}
      {canNudge && (
        <Quiet className="bo-nudge" onClick={() => (feel("tap"), duo.nudge())}>
          nudge
        </Quiet>
      )}
      {elsewhere && nudgedRecently && !duo.here && (
        <span className="duo-strip__line duo-strip__line--quiet" role="status">
          nudged
        </span>
      )}
    </div>
  );
}

function resultLine({ result, me, them, names }, card) {
  if (!result) return "finished";
  if (card.kind !== "versus") {
    if (result.ended === "stopped") return typeof result.score === "number" ? `stopped early · ${result.score}` : "stopped early ♡";
    const score = typeof result.score === "number" ? ` · ${result.score}` : "";
    return result.won === false ? `so close ♡${score}` : `you did it together ♡${score}`;
  }
  if (result.winner === "draw") return "a perfect tie ♡";
  if (result.ended === "resigned") return result.winner === me ? `${names[them]} gave you this one ♡` : `you gave ${names[them]} this one ♡`;
  return result.winner === me ? "you won!" : `${names[them]} got this one ♡`;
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

/** The winner's few hearts (partner A) or stars (partner B), out of the board's middle or where the game says. */
function Cheer({ burst }) {
  const host = useRef(null);
  useEffect(() => {
    const box = host.current?.getBoundingClientRect();
    if (!burst || !box) return;
    // Kept away from the edges, so all of it stays on the screen.
    const x = Math.min(box.width * 0.7, Math.max(box.width * 0.3, burst.origin ? burst.origin.x - box.left : box.width / 2));
    const y = burst.origin ? burst.origin.y - box.top : box.height * 0.45;
    fling(host.current, x, y, { count: burst.count, kinds: burst.owners.map((owner) => (owner === "a" ? "heart" : "star")), far: 96, size: 21 });
  }, [burst?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="duo-burst" ref={host} aria-hidden="true" />;
}

/** "?": how to play, and (gently) ending the game early. */
function Menu({ open, duo, card, playing, onClose }) {
  const [confirming, setConfirming] = useState(false);
  useEffect(() => {
    if (open) setConfirming(false);
  }, [open]);
  const themName = duo.names[duo.them] ?? "them";
  const versus = card.kind === "versus";
  // A game may say what ending means right now (`endText: (duo) => ({ label, confirm, cancel?, stay? })`).
  const custom = duo.active ? cardSays(card.endText, duo) : null;
  const ends = playing && duo.active && cardSays(card.canEnd, duo) !== false;
  return (
    <Card open={open} title={confirming ? undefined : "how it goes"} label={confirming ? "end this game?" : undefined} onClose={onClose} className="bo-menu">
      {confirming ? (
        <>
          <p className="bo-menu__ask">
            <Soft>{custom?.confirm ?? (duo.match?.version === 0 ? "nobody’s moved yet, cancel this game?" : versus ? `give this one to ${themName}?` : "stop here for both of you?")}</Soft>
          </p>
          <Go onClick={onClose}>
            <Soft>{custom?.cancel ?? "no, keep playing"}</Soft>
          </Go>
          <Quiet
            onClick={async () => {
              await duo.end();
              onClose();
            }}
          >
            {custom ? (custom.yes ?? "yes, end it") : duo.match?.version === 0 ? "yes, cancel it" : versus ? `yes, ${themName} wins this one` : "yes, stop here"}
          </Quiet>
        </>
      ) : (
        <>
          {card.how?.length > 0 && (
            <div className="solo-rules">
              <ul>
                {card.how.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          <Go onClick={onClose}>
            <Soft>{ends ? (custom?.stay ?? "keep playing") : "got it"}</Soft>
          </Go>
          {ends && <Quiet onClick={() => setConfirming(true)}>{custom?.label ?? (duo.match?.version === 0 ? "cancel this game" : versus ? `let ${themName} have this one` : "stop this game")}</Quiet>}
        </>
      )}
    </Card>
  );
}
