import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useSearchParams } from "react-router";
import { useNames } from "../lib/account.js";
import { setPendingRestore } from "../shared/AppFrame.jsx";
import { flushShrineNotices, useShrine, useShrineActions } from "../lib/shrine.js";
import { timings, useTimings } from "../lib/optimistic.js";
import GlanceCard from "../world/home/GlanceCard.jsx";
import Decorate from "./Decorate.jsx";
import { Caption, EditButton, Portrait, ShrineName, WhoseSwitch } from "./stage/Stage.jsx";
import { Scene, SceneTop, sceneSide, useSceneOnBars } from "./stage/Scene.jsx";
import { Air } from "./stage/Air.jsx";
import { openFrame } from "./stage/frames.jsx";
import { usePageScheme, useScenePulse } from "./stage/useScene.js";
import { Ledge, frameGifts } from "./stage/Ledge.jsx";
import { FrameGifts } from "./stage/FrameGifts.jsx";
import { NoteHost } from "./stage/notes/NoteHost.jsx";
import { AboutBoard } from "./stage/AboutBoard.jsx";
import { MuteButton, SongCard } from "./stage/SongCard.jsx";
import { SHRINES, usePager } from "./stage/pager.js";
import { useSongAhead, useShrineSong } from "./stage/useShrineSong.js";
import { setMuted } from "../lib/shrineAudio.js";
import { mediaUrl } from "../lib/media.js";
import { paletteVars, toneOf, usePhotoPalette } from "../lib/palette.js";
import { isHexColour } from "../../shared/shrine.js";
import { onStands } from "../shared/glide.js";
import { phoneDay, useSpaceValues } from "../lib/days.js";
import "../world/home/home.css";
import "./ProfilePage.css";
import "./shrine.css";
import "./stage/stage.css";
import "./stage/backdrops.css";
import "./stage/scene.css";
import "./stage/air.css";
import "./stage/portrait.css";
import "./stage/frames.css";
import "./stage/song.css";

/** Where a page that waits keeps what was worked out for it (shared/shelf.js; iOS 18 and newer). */
const SHELF = Boolean(globalThis.CSS?.supports?.("content-visibility", "hidden"));

// The shrine (lists/69, 71, 72, 74, 75; refs v7 shrine-portrait.png): the app's home page. Each person
// has a shrine made for them by their partner; the tab opens on your partner's (the one you design),
// and "you" shows the one they made for you, a gift you visit. Top to bottom: whose it is, the
// person's name, the portrait in its frame, the caption, the candle and offering ledge, their song, the
// pinboard about them. No numbers (they live in Us). Every part is a sealed item in the space
// (src/lib/shrine.js); edits reach the partner as one notice per session, gestures at once.
//
// Both shrines are on the page, side by side, and a finger turns from one to the other (stage/pager.js): the one
// in front is in the page's flow, the other waits beside it, still. The switch, the pencil and the speaker at the
// top belong to both.
//
// The opening (lists/72, 4): the light fades up, the frame settles into its tilt, the name writes
// itself in and the candles flicker on, all inside 1.2 s; with Reduce Motion it's simply there.

const OPENING_MS = 1_200;

/** Days since "together since" (day 1 is the first day), for the story line; null without one. */
export function storyDays(since, today = phoneDay()) {
  if (typeof since !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(since) || since > today) return null;
  return Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${since}T12:00:00Z`)) / 86_400_000) + 1;
}

// The opening plays once, when the app first shows a shrine; coming back to the tab, it's simply there.
let opened = false;

/** The app's bars take the colours of the shrine in front (while it's there: this is mounted by it). */
function OnBars(props) {
  useSceneOnBars(props);
  return null;
}

const NOBODY = Object.freeze({ kind: null, playing: false, muted: false, held: false, trouble: null, toggle() {}, round: null });

/**
 * One of the two, whole, with its own backdrop. `front`: this is the one in front (its things live, its song
 * plays, its colours are on the bars); `home`: it's the one the page scrolls by; the other lies beside it.
 */
const Shrine = memo(function Shrine({ which, view, front, home, opening, ready, name, partner, by, days, actions, song, retry, children }) {
  const stage = useRef(null);
  const own = which === "mine";
  const { hero, look } = view;
  const backdropPhoto = look.background === "custom" && look.backdrop?.kind === "photo" ? look.backdrop : null;
  const palette = usePhotoPalette(hero ? { key: hero.photo, src: mediaUrl(hero.photo, "full") } : null, backdropPhoto ? { key: backdropPhoto.media, src: mediaUrl(backdropPhoto.media, "full") } : null);
  const side = sceneSide({ look, scheme: usePageScheme(), tone: backdropPhoto ? toneOf(backdropPhoto.media) : null });
  const playing = front && song.kind === "loop" && song.playing && !song.muted;
  useScenePulse(stage, playing);
  const empty = !hero && !view.bio && !view.pins.length && !view.songs.length && !view.ledge.candles.length && !view.ledge.offerings.length;
  const inked = isHexColour(look.colour);
  const gifts = useMemo(() => frameGifts(view.ledge), [view.ledge]);
  return (
    <div
      ref={stage}
      className="home shrine shrine--stage"
      data-page={which}
      data-whose={which}
      data-off={home ? undefined : true}
      data-front={front || undefined}
      inert={home ? undefined : true}
      data-opening={opening || undefined}
      data-bg={look.background}
      data-font={look.font}
      data-colour={inked ? "custom" : look.colour}
      data-side={side}
      data-playing={playing ? "true" : "false"}
      data-own={(look.background === "custom" && Boolean(look.backdrop)) || undefined}
      data-empty={empty || undefined}
      data-pal={palette ? true : undefined}
      style={{ ...(palette ? paletteVars(palette) : {}), ...(inked ? { "--stage-name": look.colour } : {}) }}
    >
      <div className="shrine-back">
        <Scene look={look} />
      </div>
      <div className="app-section__body home__body shrine-stage shrine-page">
        <div className="shrine-headroom" />
        <ShrineName name={name} by={empty ? null : by} days={days} look={look} front={home} told={(look?.story ?? "favourite") !== "favourite"} />
        <Portrait hero={hero} name={name} canEdit={!own} gifts={<FrameGifts gifts={gifts} own={own} front={front} onTap={(gift) => actions.thank(gift.id, true)} />} />
        <Caption bio={view.bio} name={name} canEdit={!own} />
        {own && empty && <p className="shrine-waiting-line">{`${partner} hasn’t decorated your shrine yet. it’s coming ♡`}</p>}
        <Ledge ledge={view.ledge} own={own} name={name} partner={partner} actions={actions} front={front && home} ready={ready} />
        <SongCard songs={view.songs} name={name} designer={!own} player={front ? song : NOBODY} front={home} />
        <AboutBoard pins={view.pins} wishes={view.wishes} name={name} designer={!own} own={own} actions={actions} front={home} />
        {retry}
      </div>
      <div className="shrine-front">
        <Air look={look} where="front" />
      </div>
      {front && <OnBars background={look.background ?? "lilac"} side={side} palette={palette} />}
      {front && <SceneTop look={look} />}
      {children}
    </div>
  );
});

export default function ProfilePage() {
  const names = useNames();
  const query = useShrine();
  const { available } = query;
  const actions = useShrineActions();
  const [params, setParams] = useSearchParams();
  // A shrine notice opens your own ("{name} changed your shrine" opens the "you" view).
  const asked = params.get("whose") === "mine" ? "mine" : "theirs";
  // The one that stands. A turn settles here at once, and the address follows when React gets to it; an address
  // from outside (a link) is followed too.
  const [whose, setHome] = useState(asked);
  const turned = useRef(-Infinity); // when it last turned here: the address that follows is no news
  useEffect(() => {
    if (performance.now() - turned.current > 3000) setHome(asked);
  }, [asked]);
  useEffect(() => {
    if (whose === asked) return undefined;
    // (a new address would scroll to the top: it's told to stay where the page is by then)
    const keep = () => setPendingRestore(window.scrollY);
    window.addEventListener("scroll", keep, { passive: true });
    return () => window.removeEventListener("scroll", keep);
  }, [whose, asked]);
  const stand = useCallback(
    (next, y = 0) => {
      flushSync(() => setHome(next));
      window.scrollTo(0, y);
      turned.current = performance.now();
      setPendingRestore(y);
      setParams(
        (current) => {
          const copy = new URLSearchParams(current);
          if (next === "mine") copy.set("whose", "mine");
          else copy.delete("whose");
          copy.delete("at");
          return copy;
        },
        { replace: true },
      );
    },
    [setParams],
  );
  // `?at=ledge|board|song`: opened at that part (NOTIFICATIONS.md 1: "a tap opens the shrine at the
  // thing that changed"), once the shrine has its items.
  const at = params.get("at");
  const together = useSpaceValues({ enabled: available }).data?.together;
  const [tab, setTab] = useState(null);
  // `?edit=photo|song`: the editor for theirs, open there (a step of "moving in": world/first/steps.js). Once, when the shrine has its
  // items; the address is put back at once, so coming back to the shrine doesn't open it again.
  const edit = params.get("edit");
  useEffect(() => {
    if (!edit || !available || query.isPending) return;
    if (whose !== "theirs") return void setHome("theirs");
    setTab(edit === "song" ? "song" : "photo");
    setParams((was) => {
      const next = new URLSearchParams(was);
      next.delete("edit");
      return next;
    }, { replace: true });
  }, [edit, available, query.isPending, whose, setParams]);
  const [opening, setOpening] = useState(!opened);
  // The other shrine is made a moment after the first, so opening the app draws one.
  const [both, setBoth] = useState(opened);
  // Whose song plays and whose colours are on the bars: changes as the middle is passed.
  const [front, setFront] = useState(whose);
  const root = useRef(null);
  useEffect(() => {
    document.title = "the shrine ♡";
    opened = true;
    const timer = setTimeout(() => setOpening(false), OPENING_MS);
    const later = setTimeout(() => setBoth(true), OPENING_MS + 400);
    // iOS shows :active (a pin's press) only once the page listens for touches.
    const touch = () => {};
    document.addEventListener("touchstart", touch, { passive: true });
    // Leaving the shrine ends the decorating session: the partner hears of it now.
    return () => {
      clearTimeout(timer);
      clearTimeout(later);
      flushShrineNotices();
      document.removeEventListener("touchstart", touch);
    };
  }, []);
  // The other one sleeps until the page stands: only the one that's seen has to be worked out before anything can move. A finger that
  // goes sideways wakes it at once (stage.css). Waking is one long piece of work, so it waits for a calm moment, which there is none of
  // while they leaf through the sections (round 16; it was 640 ms, just when the next tap came).
  // It falls asleep again only once its section is out of sight, on the shelf (shared/shelf.js): there it costs nothing, and in the middle
  // of the change it cost everything both shrines are made of. (Where there's no such shelf, on iOS 17, all is laid out anew anyway.)
  const falls = useRef(null);
  useLayoutEffect(() => {
    const box = root.current;
    falls.current?.();
    const QUIET = 400;
    const touches = ["touchstart", "touchmove", "touchend", "scroll"];
    let last = -QUIET;
    const touched = () => (last = performance.now());
    const look = () => {
      const left = last + QUIET - performance.now();
      if (left > 0) return void (wake = setTimeout(look, left + 20));
      box?.removeAttribute("data-asleep");
      deaf();
    };
    let wake = setTimeout(look, 2200);
    const deaf = () => touches.forEach((kind) => removeEventListener(kind, touched, true));
    touches.forEach((kind) => addEventListener(kind, touched, { passive: true, capture: true }));
    return () => {
      clearTimeout(wake);
      deaf();
      if (!SHELF) return void box?.setAttribute("data-asleep", "");
      const off = onStands(() => {
        if (box?.isConnected && !box.closest("[data-sx-away]")) return;
        off();
        box?.setAttribute("data-asleep", "");
      });
      falls.current = off;
    };
  }, []);
  const turn = usePager({ root, whose, enabled: available && both && !tab, onFront: setFront, onSettle: stand });

  // After the frame's own scroll for a new link (AppFrame: to the top), so each link lands where it says.
  const { key } = useLocation();
  useEffect(() => {
    if (!at || query.isPending) return;
    document.getElementById(`shrine-${at}`)?.scrollIntoView({ block: "start" });
  }, [at, query.isPending, key]);

  const views = { theirs: available ? query.theirs : null, mine: available ? query.mine : null };
  const heard = views[front]?.songs?.[0] ?? null;
  // The song plays by itself while the shrine is open, never while the editor is (it plays its own).
  const song = useShrineSong(heard, { enabled: available && !tab });
  useSongAhead(available && both ? (views[front === "mine" ? "theirs" : "mine"]?.songs?.[0] ?? null) : null, !song.muted);
  const player = song; // (the same object as long as nothing about it changed)
  // The other shrine's frame opens ahead, so turning to it shows it at once.
  const otherFrame = views[whose === "mine" ? "theirs" : "mine"]?.hero?.frame || null;
  useEffect(() => {
    if (otherFrame) openFrame(otherFrame);
  }, [otherFrame]);

  if (!available) {
    return (
      <div className="app-section app-section--home home shrine" data-bg="lilac">
        <div className="app-section__body home__body">
          <section className="shrine-away" aria-labelledby="shrine-away-title">
            <h1 id="shrine-away-title">your shrine lives on your phones ♡</h1>
            <p>It’s sealed between the two of you, so it opens in the ilov3u app.</p>
          </section>
          <GlanceCard />
        </div>
      </div>
    );
  }

  const partner = names.partner ?? "your person";
  const me = names.myName ?? "you";
  const days = storyDays(together?.since);
  return (
    // data-opening-wait: the app's opening animation stays up until the shrine has its items (capped).
    <div ref={root} className="app-section app-section--home shrines" data-opening-wait={query.isPending || undefined}>
      {SHRINES.map((which) => {
        if (which !== whose && !both) return null;
        const own = which === "mine";
        const view = views[which];
        return (
          <Shrine
            key={which}
            which={which}
            view={view}
            front={which === front}
            home={which === whose}
            opening={opening && which === whose}
            ready={!query.isPending}
            // The name in the frame: the designer's nickname for them, else their own.
            name={view.look.name ?? (own ? me : partner)}
            partner={partner}
            by={own ? partner : me}
            days={days}
            actions={actions}
            song={which === front ? player : NOBODY}
            retry={
              query.isError && (
                <button type="button" className="quiet-button profile-retry" onClick={() => query.refetch()}>
                  The shrine couldn’t open · try again
                </button>
              )
            }
          >
            {tab && !own && <Decorate tab={tab} setTab={setTab} shrine={query.theirs} name={partner} counts={query.counts} actions={actions} onClose={() => setTab(null)} />}
          </Shrine>
        );
      })}
      <div className="shrine-top" id="shrine-top">
        <EditButton name={partner} onClick={() => setTab("photo")} data-only="theirs" inert={whose === "mine" ? true : undefined} />
        <WhoseSwitch whose={whose} partner={partner} onChange={turn} />
        {song.kind === "loop" && <MuteButton muted={song.muted} onToggle={() => setMuted(!song.muted)} />}
      </div>
      <span className="shrine-thread" aria-hidden="true">
        <svg height="100" width="10" focusable="false">
          <path pathLength="1" />
        </svg>
      </span>
      <NoteHost />
      {import.meta.env.DEV && <Timings />}
    </div>
  );
}

/**
 * request 445 A5, development builds only: each change's tap-to-visible and tap-to-confirmed times (ms),
 * for the simulator run to read ("FLOW-TIMING candle 9/812 …"). Nothing personal: names of actions.
 */
function Timings() {
  useTimings();
  const line = timings.map((t) => `${t.what} ${t.visible ?? "?"}/${t.confirmed}`).join(" · ");
  return (
    <p className="sr-only" data-testid="shrine-timings">
      {`FLOW-TIMING ${line || "none"}`}
    </p>
  );
}
