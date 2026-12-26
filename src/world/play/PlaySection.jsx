import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { api } from "../../lib/api.js";
import PageLoader from "../../shared/PageLoader.jsx";
import { GAMES, SHELVES, gameById } from "./games/registry.js";
import GameSheet from "./games/GameSheet.jsx";
import DoodleCard from "./DoodleCard.jsx";
import PlayScore from "./PlayScore.jsx";
import GalleryCard from "./gallery/GalleryCard.jsx";
import { StickerMoment } from "./Stickers.jsx";
import TogetherSection, { TogetherWaiting } from "./together/TogetherSection.jsx";
import DuoStage from "./together/DuoStage.jsx";
import { duoGameById } from "./together/registry.js";
import { onLateStickers } from "./together/kept.js";
import { finishGame, useMarkPlayed, usePlayState, usePopularGames } from "./playState.js";
import { similarGames } from "../../../shared/games/catalogue.js";
import "./PlaySection.css";

const MiniSketchbook = lazy(() => import("./MiniSketchbook.jsx"));
const GalleryScreen = lazy(() => import("./gallery/GalleryScreen.jsx"));

// Colour-club paints (?paint=) open the sketchbook with them on the brush. Partner A's gallery is a pushed
// screen of its own: ?gallery=1, and ?doodle=<id> (a note's notification) opens one piece in it
// (lib/appLinks.js maps the website's /world?gallery=1&doodle=<id>#play-desk here).
const SKETCH_PARAMS = ["paint"];

/**
 * The app's play section: doodle, the games made for each other (quizzes among them)
 * for each other, and the game library's five shelves. Games and the sketchbook open in a
 * full-screen sheet; the URL says which (?game=<id>, ?sketchbook=1), so the tab comes back to it.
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
  const sketchbook = params.get("sketchbook") === "1";
  const gallery = !sketchbook && !game && !duoGame && (params.get("gallery") === "1" || params.has("doodle"));

  // Opening something pushes a history entry, so the back button and the edge swipe close it.
  const open = useCallback(
    (entries) => {
      const next = new URLSearchParams();
      for (const [key, value] of Object.entries(entries)) if (value !== undefined && value !== null) next.set(key, value);
      navigate({ pathname: "/world/play", search: `?${next}` });
    },
    [navigate],
  );
  const close = useCallback(() => {
    if (tabDepth() > 0) navigate(-1);
    else navigate("/world/play", { replace: true });
  }, [navigate]);

  const openGame = (id) => {
    open({ game: id });
  };
  const openDuo = (id) => {
    open({ duo: id });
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
          <GalleryScreen onStartDoodle={() => open({ sketchbook: 1 })} />
        </Suspense>
        <StickerMoment moment={moment} onDone={endMoment} />
      </>
    );
  }

  const covered = Boolean(game) || Boolean(duoGame) || sketchbook;
  return (
    <div className="app-section app-section--play">
      {/* While a game or the sketchbook is open, the hub behind it is out of reach (VoiceOver, taps). */}
      <header className="app-section__head" inert={covered}>
        <h1 className="app-section__title">play</h1>
      </header>
      <div className="app-section__body" inert={covered}>
        {/* A game waiting on this person's move is the first thing they see here. */}
        <TogetherWaiting onOpen={openDuo} />
        <PlayScore />
        <DoodleCard onOpenSketchbook={() => open({ sketchbook: 1 })} />
        <GalleryCard onOpen={() => open({ gallery: 1 })} onOpenArt={(id) => open({ gallery: 1, doodle: id })} onStart={() => open({ sketchbook: 1 })} />
        <MoreLike from={lastGame} seen={seen} ready={state.isSuccess} onOpen={openGame} onOpenDuo={openDuo} />
        <TogetherSection onOpen={openDuo} seen={seen} ready={state.isSuccess} />
        <GameLibrary played={state.data?.played} ready={state.isSuccess} onOpen={openGame} />
      </div>

      <DuoStage card={duoGame} onClose={close} />
      <GameStage game={game} onClose={close} onFinish={onFinish} onSticker={onSticker} />
      <GameSheet open={sketchbook} title="lets doodle<3" onClose={close} stageClassName="game-sheet__stage--scroll play-sketch-stage">
        <Suspense fallback={<PageLoader />}>
          <MiniSketchbook />
        </Suspense>
      </GameSheet>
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
    <GameSheet open={Boolean(game)} title={shown?.title ?? ""} onClose={onClose}>
      {Game && (
        <Suspense fallback={<PageLoader />}>
          <Game key={shown.id} onExit={onClose} onFinish={(result) => onFinish(shown.id, result ?? {})} onSticker={onSticker} />
        </Suspense>
      )}
    </GameSheet>
  );
}

/** The game library: one row per shelf, games new to this person marked "new". Works with 2 games or 30. */
function GameLibrary({ played, ready, onOpen }) {
  const seen = useMemo(() => new Set(played ?? []), [played]);
  const shelves = SHELVES.map((shelf) => ({ ...shelf, games: GAMES.filter((game) => game.shelf === shelf.id) })).filter((shelf) => shelf.games.length);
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
      {shelves.map((shelf) => (
        <Shelf key={shelf.id} shelf={shelf} seen={seen} ready={ready} onOpen={onOpen} />
      ))}
    </section>
  );
}

function Shelf({ shelf, seen, ready, onOpen }) {
  const row = useRef(null);
  const fresh = ready ? shelf.games.filter((game) => !seen.has(game.id)).length : 0;
  return (
    <section className="play-shelf" data-shelf={shelf.id} aria-labelledby={`play-shelf-${shelf.id}`}>
      <header className="play-shelf__head">
        <span className="play-shelf__mark" aria-hidden="true">
          {shelf.mark}
        </span>
        <h3 id={`play-shelf-${shelf.id}`}>{shelf.title}</h3>
        <span className="play-shelf__blurb">{shelf.blurb}</span>
        <span className="play-shelf__count">
          {fresh > 0 ? `${fresh} new` : `${shelf.games.length} ${shelf.games.length === 1 ? "game" : "games"}`}
        </span>
      </header>
      <ul className="play-shelf__row app-bleed" ref={row} data-few={shelf.games.length < 3 || undefined}>
        {shelf.games.map((game) => (
          <li key={game.id}>
            <Tile game={game} mark={shelf.mark} isNew={ready && !seen.has(game.id)} onOpen={() => onOpen(game.id)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({ game, mark, isNew, onOpen }) {
  const Icon = game.Icon;
  return (
    <button type="button" className="play-tile" onClick={onOpen} aria-label={`${game.title}${isNew ? ", new" : ""}. ${game.blurb ?? ""}`}>
      <span className="play-tile__art" aria-hidden="true">
        {Icon ? <Icon /> : <span className="play-tile__glyph">{mark}</span>}
        {isNew && <span className="play-tile__new">new</span>}
      </span>
      <span className="play-tile__text" aria-hidden="true">
        <strong>{game.title}</strong>
        {game.blurb && <span>{game.blurb}</span>}
      </span>
    </button>
  );
}

/**
 * After a game closes: up to four that share its tags (shared/games/catalogue.js), the most played
 * across the app lately first (/me/games/popular: plays per game, no space, no person).
 */
function MoreLike({ from, seen, ready, onOpen, onOpenDuo }) {
  const popular = usePopularGames({ enabled: Boolean(from) });
  const source = from ? (gameById(from) ?? duoGameById(from)) : null;
  if (!source) return null;
  const picks = similarGames(source.id, popular.data?.plays)
    .map((id) => {
      const solo = gameById(id);
      if (solo) return { game: solo, open: () => onOpen(id) };
      const duo = duoGameById(id);
      return duo ? { game: duo, open: () => onOpenDuo(id) } : null;
    })
    .filter(Boolean);
  if (!picks.length) return null;
  return (
    <section className="play-shelf play-shelf--similar" aria-labelledby="play-similar-title">
      <header className="play-shelf__head">
        <span className="play-shelf__mark" aria-hidden="true">
          ♡
        </span>
        <h3 id="play-similar-title">more like {source.title}</h3>
      </header>
      <ul className="play-shelf__row app-bleed" data-few={picks.length < 3 || undefined}>
        {picks.map(({ game, open }) => (
          <li key={game.id}>
            <Tile game={game} mark="♡" isNew={ready && !seen.has(game.id)} onOpen={open} />
          </li>
        ))}
      </ul>
    </section>
  );
}
