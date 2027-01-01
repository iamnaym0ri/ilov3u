import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { api } from "../../lib/api.js";
import PageLoader from "../../shared/PageLoader.jsx";
import { GAMES, SHELVES, gameById } from "./games/registry.js";
import GameSheet from "./games/GameSheet.jsx";
import { tappedDoor } from "./games/door.js";
import Cover from "./Cover.jsx";
import PlayScore from "./PlayScore.jsx";
import Sketchbook from "../sketchbook/Sketchbook.jsx";
import { useAskReady } from "../../lib/askTurn.js";
import SittingDoor from "./ask/SittingDoor.jsx";
import { StickerMoment } from "./Stickers.jsx";
import { openFrom } from "./together/outOfCard.js";
import TogetherSection, { TogetherWaiting } from "./together/TogetherSection.jsx";
import DuoStage from "./together/DuoStage.jsx";
import { duoGameById } from "./together/registry.js";
import { onLateStickers } from "./together/kept.js";
import { finishGame, useMarkPlayed, usePlayState, usePopularGames } from "./playState.js";
import { similarGames } from "../../../shared/games/catalogue.js";
import { lately, playedNow } from "./lately.js";
import "./PlaySection.css";

const Album = lazy(() => import("../sketchbook/Album.jsx"));
const AskSection = lazy(() => import("./ask/AskSection.jsx")); // (it brings the library of questions with it)
const AskPage = lazy(() => import("./ask/AskPage.jsx"));
const ScreenSettings = lazy(() => import("../draw/ScreenSettings.jsx"));

// Our sketchbook is the first thing here (../sketchbook/): ?sketchbook=1 is its canvas, colour-club paints
// (?paint=) open that with them on the brush. The whole book is a pushed screen: ?gallery=1, and ?doodle=<id> (a
// note's notification) opens one drawing in it (lib/appLinks.js maps the website's
// /world?gallery=1&doodle=<id>#play-desk here). ?drawings=1: may the partner's drawings land on this phone.
// The question game (round 14, ./ask/) is right after it: ?ask=1 is its own page, ?sit=<deck> a sitting over whichever of the two is there.
const SKETCH_PARAMS = ["paint"];

/**
 * The app's play section: our sketchbook, the games made for each other (quizzes among them), and the
 * game library's five shelves. A game opens in a full-screen sheet; the URL says which (?game=<id>), so the
 * tab comes back to it.
 */
export default function PlaySection() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const state = usePlayState();
  const markPlayed = useMarkPlayed();
  // Sticker moments wait their turn: a game can give two at once (a first word, found in two
  // tries), and each gets its own few seconds.
  const [moments, setMoments] = useState([]);
  const moment = moments[0] ?? null;
  const setMoment = useCallback((next) => setMoments((queue) => [...queue, next]), []);
  const endMoment = useCallback(() => setMoments((queue) => queue.slice(1)), []);

  // A colour-club link (?paint=) opens the sketchbook, and keeps it open while the sketchbook
  // tidies the param away.
  useEffect(() => {
    if (params.get("sketchbook") !== "1" && SKETCH_PARAMS.some((key) => params.has(key))) {
      setParams((next) => {
        next.set("sketchbook", "1");
        return next;
      }, { replace: true });
    }
  }, [params, setParams]);

  const gameId = params.get("game");
  const game = gameById(gameId);
  // Play together: a two-player game opens the same way (?duo=<id>).
  const duoGame = duoGameById(params.get("duo"));
  // lists/66 U5: a notification opens ?match=<id> only (the push never names the game); which game
  // it is comes from the server once the app is open. A match that's gone leaves the hub showing.
  const matchOnly = !params.get("duo") ? params.get("match") : null;
  useEffect(() => {
    if (!matchOnly) return undefined;
    let gone = false;
    api(`/me/duo/matches/${encodeURIComponent(matchOnly)}`)
      .then((answer) => {
        if (gone) return;
        setParams((next) => {
          if (duoGameById(answer?.game)) next.set("duo", answer.game);
          else next.delete("match");
          return next;
        }, { replace: true });
      })
      .catch(() => {
        if (!gone) setParams((next) => (next.delete("match"), next), { replace: true });
      });
    return () => {
      gone = true;
    };
  }, [matchOnly, setParams]);
  // The canvas (?sketchbook=1) opens over whichever of the two is there: this page, or the book further in.
  const gallery = !game && !duoGame && (params.get("gallery") === "1" || params.has("doodle"));

  // Opening something pushes a history entry, so the back button and the edge swipe close it.
  const open = useCallback(
    (entries, over = false) => {
      const next = new URLSearchParams();
      for (const [key, value] of Object.entries(entries)) if (value !== undefined && value !== null) next.set(key, value);
      // A game lies over this page, which stays where it was (AppFrame.jsx); the book is a page of its own.
      navigate({ pathname: "/world/play", search: `?${next}` }, over ? { state: { over } } : undefined);
    },
    [navigate],
  );
  const close = useCallback(() => {
    if (tabDepth() > 0) navigate(-1);
    else navigate("/world/play", { replace: true });
  }, [navigate]);

  const asks = useAskReady();
  const askPage = asks && !game && !duoGame && !gallery && params.get("ask") === "1";
  const sitting = asks && !game && !duoGame && !gallery ? params.get("sit") : null;
  // (Two decks tapped before the first one is there: one sitting.)
  const sit = useCallback((set, aloud = false) => new URLSearchParams(window.location.search).has("sit") || open({ ask: askPage ? 1 : null, sit: set, aloud: aloud ? 1 : null }, true), [open, askPage]);

  const openGame = (id) => {
    open({ game: id }, true);
  };
  const openDuo = (id) => {
    open({ duo: id }, true);
  };
  useEffect(() => {
    if (game && !state.data?.played?.includes(game.id) && state.isSuccess) markPlayed.mutate(game.id);
  }, [game?.id, state.isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (duoGame && !state.data?.played?.includes(duoGame.id) && state.isSuccess) markPlayed.mutate(duoGame.id);
  }, [duoGame?.id, state.isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps
  const seen = useMemo(() => new Set(state.data?.played ?? []), [state.data?.played]);
  // The game just closed, for "more like …" (this visit only; never sent anywhere).
  const [lastGame, setLastGame] = useState(null);
  const openId = game?.id ?? duoGame?.id ?? null;
  const previousOpen = useRef(null);
  useEffect(() => {
    if (openId) playedNow(openId);
    if (!openId && previousOpen.current) setLastGame(previousOpen.current);
    previousOpen.current = openId;
  }, [openId]);

  // A sticker the server gave: its moment (a game's own sticker brings its art, games/registry.js).
  const celebrate = useCallback(
    (card) => {
      if (!card?.id) return;
      setMoment({ key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, sticker: card });
    },
    [setMoment],
  );
  // A finished solo game (phase 7a): the report goes to the server, which answers with the stickers
  // it earned. Games the server referees itself (the capsule machine, the fortune slip, the golden
  // lantern, the secret word) hand over the cards their own routes gave (`onSticker`).
  // Answers with the server's answer (a game's own end card can show what the round earned).
  const onFinish = useCallback(
    (game, result) =>
      finishGame(game, result).then((answer) => {
        (answer?.rewards ?? []).forEach(celebrate);
        return answer;
      }),
    [celebrate],
  );
  // A round finished in flight mode: its stickers come when its report gets through.
  useEffect(() => onLateStickers((cards) => cards.forEach(celebrate)), [celebrate]);
  const onSticker = useCallback(
    (card) => {
      celebrate(card);
      state.refetch();
    },
    [celebrate, state],
  );

  if (gallery) {
    return (
      <>
        <Suspense fallback={<PageLoader />}>
          <Album />
        </Suspense>
        <StickerMoment moment={moment} onDone={endMoment} />
      </>
    );
  }

  if (params.get("drawings") === "1") {
    return (
      <Suspense fallback={<PageLoader />}>
        <ScreenSettings />
      </Suspense>
    );
  }

  if (askPage) {
    return (
      <>
        <Suspense fallback={<PageLoader />}>
          <AskPage onPlay={sit} covered={Boolean(sitting)} />
        </Suspense>
        <SittingDoor set={sitting} aloud={params.get("aloud") === "1"} onClose={close} />
      </>
    );
  }

  const covered = Boolean(game) || Boolean(duoGame) || Boolean(sitting);
  return (
    <div className="app-section app-section--play">
      {/* While a game or the sketchbook is open, the hub behind it is out of reach (VoiceOver, taps). */}
      <header className="app-section__head" inert={covered}>
        <h1 className="app-section__title">play</h1>
      </header>
      <div className="app-section__body" inert={covered}>
        <TogetherWaiting onOpen={openDuo} />
        <Sketchbook onAll={() => open({ gallery: 1 })} />
        {asks && <Suspense fallback={<section className="play-asks" aria-hidden="true" />}><AskSection onPlay={sit} onAll={() => open({ ask: 1 })} /></Suspense>}
        <PlayScore />
        <Lately onOpen={openGame} onOpenDuo={openDuo} />
        <TogetherSection onOpen={openDuo} seen={seen} ready={state.isSuccess} />
        {duoGameById(lastGame) && <MoreLike alone from={lastGame} onOpen={openGame} onOpenDuo={openDuo} />}
        <GameLibrary seen={seen} ready={state.isSuccess} onOpen={openGame} last={lastGame} onOpenDuo={openDuo} />
      </div>

      <DuoStage card={duoGame} onClose={close} />
      <SittingDoor set={sitting} aloud={params.get("aloud") === "1"} onClose={close} />
      <GameStage game={game} onClose={close} onFinish={onFinish} onSticker={onSticker} />
      <StickerMoment moment={moment} onDone={endMoment} />
    </div>
  );
}

/** The open game, kept on screen while its sheet slides away. */
function GameStage({ game, onClose, onFinish, onSticker }) {
  const [shown, setShown] = useState(game);
  useEffect(() => {
    if (game) setShown(game);
  }, [game]);
  const Game = useMemo(() => (shown ? lazy(shown.load) : null), [shown]);
  return (
    <GameSheet open={Boolean(game)} title={shown?.title ?? ""} onClose={onClose} door={shown?.id}>
      {Game && (
        <Suspense fallback={<PageLoader />}>
          <Game key={shown.id} onExit={onClose} onFinish={(result) => onFinish(shown.id, result ?? {})} onSticker={onSticker} />
        </Suspense>
      )}
    </GameSheet>
  );
}

/** What was played last, solo or together: one tap back in. The row is as it was when the page came up,
 * so nothing moves under a finger (or under a game that closes back into its picture). */
function Lately({ onOpen, onOpenDuo }) {
  const [ids, setIds] = useState(lately);
  // (Back from another section, where the page waited as it was: the row is looked at anew before it's seen.)
  useLayoutEffect(() => setIds((was) => (was.join() === lately().join() ? was : lately())), []);
  const games = ids.map((id) => ({ solo: gameById(id), duo: duoGameById(id) })).filter(({ solo, duo }) => solo || duo).slice(0, 5);
  if (!games.length) return null;
  return (
    <section className="game-shelf" aria-labelledby="play-lately">
      <header className="game-shelf__head">
        <h2 id="play-lately">played lately</h2>
      </header>
      <ul className="game-shelf__grid">
        {games.map(({ solo, duo }) => (
          <li key={(solo ?? duo).id}>
            <Tile game={solo ?? duo} shelf={solo ? solo.shelf : `duo-${duo.kind}`} onOpen={() => (solo ? onOpen(solo.id) : onOpenDuo(duo.id))} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The game library: one card per shelf with every game of it in sight, five to a row, so finding one
 * takes a look and no swiping. The dot is on the games this person hasn't opened yet (none at all
 * until they've opened a first one: then everything is new, and a dot on everything says nothing).
 */
function GameLibrary({ seen, ready, onOpen, last, onOpenDuo }) {
  const shelves = SHELVES.map((shelf) => ({ ...shelf, games: GAMES.filter((game) => game.shelf === shelf.id) })).filter((shelf) => shelf.games.length);
  const dots = ready && GAMES.some((game) => seen.has(game.id));
  if (!shelves.length) {
    return (
      <section className="app-card app-empty">
        <strong>games are on their way</strong>
        <span>a whole library of little games is being set up for you.</span>
      </section>
    );
  }
  return (
    <section className="play-library" aria-labelledby="play-library-title">
      <h2 className="play-library__title" id="play-library-title">
        games
      </h2>
      {shelves.map((shelf) => {
        const fresh = dots ? shelf.games.filter((game) => !seen.has(game.id)).length : 0;
        return (
          <section key={shelf.id} className="game-shelf" aria-labelledby={`play-shelf-${shelf.id}`}>
            <header className="game-shelf__head">
              <h3 id={`play-shelf-${shelf.id}`}>{shelf.title}</h3>
              <span>{shelf.blurb}</span>
              {fresh > 0 && <em>{fresh} new</em>}
            </header>
            <ul className="game-shelf__grid">
              {shelf.games.map((game) => (
                <li key={game.id}>
                  <Tile game={game} shelf={shelf.id} isNew={dots && !seen.has(game.id)} onOpen={() => onOpen(game.id)} />
                </li>
              ))}
            </ul>
            {shelf.games.some((game) => game.id === last) && <MoreLike from={last} onOpen={onOpen} onOpenDuo={onOpenDuo} />}
          </section>
        );
      })}
    </section>
  );
}

// The one title too long for its place gets a spot where it may break.
const SOFT = { kaleidoscope: "kaleido\u00adscope" };

/** A game: its picture and its name. The picture is the door it opens out of (games/door.js). */
function Tile({ game, shelf, isNew = false, onOpen }) {
  return (
    <button
      type="button"
      className="game-tile"
      data-shelf={shelf}
      aria-label={`${game.title}${isNew ? ", new" : ""}. ${game.blurb ?? ""}`}
      onClick={(event) => {
        // Alone, a game opens out of its picture (games/door.js); one for two has the same motion of its own.
        const picture = event.currentTarget.firstElementChild;
        if (shelf.startsWith("duo-")) openFrom(picture);
        else tappedDoor(picture);
        onOpen();
      }}
    >
      <span className="game-tile__art" data-door={game.id} aria-hidden="true">
        <Cover game={game} />
      </span>
      {isNew && <i className="game-tile__dot" aria-hidden="true" />}
      <span className="game-tile__name" aria-hidden="true">
        {SOFT[game.title] ?? game.title}
      </span>
    </button>
  );
}

/**
 * After a game closes: up to five that share its tags (shared/games/catalogue.js), the most played
 * across the app lately first (/me/games/popular: plays per game, no space, no person). It stands
 * under the shelf the game came from, so nothing above it moves (`alone`: a card of its own, under
 * play together).
 */
function MoreLike({ from, onOpen, onOpenDuo, alone = false }) {
  const popular = usePopularGames({ enabled: Boolean(from) });
  const source = gameById(from) ?? duoGameById(from);
  if (!source || popular.isLoading) return null;
  // Its own shelf is right above, so these come from the others.
  const here = source.shelf ?? `duo-${source.kind}`;
  const picks = similarGames(source.id, popular.data?.plays, { limit: 12 })
    .map((id) => {
      const solo = gameById(id);
      if (solo) return { game: solo, shelf: solo.shelf, open: () => onOpen(id) };
      const duo = duoGameById(id);
      return duo ? { game: duo, shelf: `duo-${duo.kind}`, open: () => onOpenDuo(id) } : null;
    })
    .filter((pick) => pick && pick.shelf !== here)
    .slice(0, 5);
  if (!picks.length) return null;
  return (
    <div className={alone ? "game-shelf" : "game-shelf__more"}>
      <h4 className="game-shelf__like">more like {source.title}</h4>
      <ul className="game-shelf__grid">
        {picks.map(({ game, shelf, open }) => (
          <li key={game.id}>
            <Tile game={game} shelf={shelf} onOpen={open} />
          </li>
        ))}
      </ul>
    </div>
  );
}
