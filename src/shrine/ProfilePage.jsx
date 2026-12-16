import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useNames } from "../lib/account.js";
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
import { AboutBoard } from "./stage/AboutBoard.jsx";
import { MuteButton, SongCard } from "./stage/SongCard.jsx";
import { useShrineSong } from "./stage/useShrineSong.js";
import { setMuted } from "../lib/shrineAudio.js";
import { mediaUrl } from "../lib/media.js";
import { paletteVars, toneOf, usePhotoPalette } from "../lib/palette.js";
import { isHexColour } from "../../shared/shrine.js";
import { phoneDay, useSpaceValues } from "../lib/days.js";
import "../world/home/home.css";
import "./ProfilePage.css";
import "./shrine.css";
import "./stage/stage.css";
import "./stage/backdrops.css";
import "./stage/scene.css";
import "./stage/air.css";
import "./stage/frames.css";
import "./stage/song.css";

// The shrine (lists/69, 71, 72, 74, 75; refs v7 shrine-portrait.png): the app's home page. Each person
// has a shrine made for them by their partner; the tab opens on your partner's (the one you design),
// and "you" shows the one they made for you, a gift you visit. Top to bottom: whose it is, the
// person's name, the portrait in its frame, the caption, the candle and offering ledge, the pinboard
// about them, their song. No numbers (they live in Us). Every part is a sealed item in the space
// (src/lib/shrine.js); edits reach the partner as one notice per session, gestures at once.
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

export default function ProfilePage() {
  const names = useNames();
  const query = useShrine();
  const { available } = query;
  const actions = useShrineActions();
  const [params, setParams] = useSearchParams();
  // A shrine notice opens your own ("{name} changed your shrine" opens the "you" view).
  const whose = params.get("whose") === "mine" ? "mine" : "theirs";
  const setWhose = (next) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === "mine") copy.set("whose", "mine");
        else copy.delete("whose");
        // The other shrine opens at its top.
        copy.delete("at");
        return copy;
      },
      { replace: true },
    );
  // `?at=ledge|board|song`: opened at that part (NOTIFICATIONS.md 1: "a tap opens the shrine at the
  // thing that changed"), once the shrine has its items.
  const at = params.get("at");
  const together = useSpaceValues({ enabled: available }).data?.together;
  const [tab, setTab] = useState(null);
  const [opening, setOpening] = useState(!opened);
  const stage = useRef(null);
  useEffect(() => {
    document.title = "the shrine ♡";
    opened = true;
    const timer = setTimeout(() => setOpening(false), OPENING_MS);
    // iOS shows :active (a pin's press) only once the page listens for touches.
    const touch = () => {};
    document.addEventListener("touchstart", touch, { passive: true });
    // Leaving the shrine ends the decorating session: the partner hears of it now.
    return () => {
      clearTimeout(timer);
      flushShrineNotices();
      document.removeEventListener("touchstart", touch);
    };
  }, []);

  // After the frame's own scroll for a new link (AppFrame: to the top), so each link lands where it says.
  const { key } = useLocation();
  useEffect(() => {
    if (!at || query.isPending) return;
    document.getElementById(`shrine-${at}`)?.scrollIntoView({ block: "start" });
  }, [at, query.isPending, key]);

  const shown = available ? (whose === "mine" ? query.mine : query.theirs) : null;
  const hero = shown?.hero ?? null;
  const backdropPhoto = shown?.look?.background === "custom" && shown.look.backdrop?.kind === "photo" ? shown.look.backdrop : null;
  const palette = usePhotoPalette(hero ? { key: hero.photo, src: mediaUrl(hero.photo, "full") } : null, backdropPhoto ? { key: backdropPhoto.media, src: mediaUrl(backdropPhoto.media, "full") } : null);
  // The song plays by itself while the shrine is open, never while the editor is (it plays its own).
  const song = useShrineSong(shown?.songs?.[0] ?? null, { enabled: available && !tab });
  const player = { ...song, setMuted };
  const playing = song.kind === "loop" && song.playing && !song.muted;
  useScenePulse(stage, playing);
  const look = shown?.look;
  const side = sceneSide({ look, scheme: usePageScheme(), tone: backdropPhoto ? toneOf(backdropPhoto.media) : null });
  useSceneOnBars({ background: look?.background ?? "lilac", side, palette });
  // The other shrine's frame opens ahead, so switching shows it at once.
  const otherFrame = (available && (whose === "mine" ? query.theirs : query.mine)?.hero?.frame) || null;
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
  const own = whose === "mine";
  const view = own ? query.mine : query.theirs;
  // The name in the frame: the designer's nickname for them, else their own.
  const name = view.look.name ?? (own ? me : partner);
  const by = own ? partner : me;
  const designer = !own;
  const edit = (to) => () => setTab(to);
  const empty = !view.hero && !view.bio && !view.pins.length && !view.songs.length && !view.ledge.candles.length && !view.ledge.offerings.length;
  const frame = view.hero?.frame ?? "plain";
  const inked = isHexColour(view.look.colour);

  return (
    // data-opening-wait: the app's opening animation stays up until the shrine has its items (capped).
    <div
      ref={stage}
      className="app-section app-section--home home shrine shrine--stage"
      data-opening-wait={query.isPending || undefined}
      data-opening={opening || undefined}
      data-whose={whose}
      data-bg={view.look.background}
      data-font={view.look.font}
      data-colour={inked ? "custom" : view.look.colour}
      data-side={side}
      data-playing={playing ? "true" : "false"}
      data-own={(view.look.background === "custom" && Boolean(view.look.backdrop)) || undefined}
      data-empty={empty || undefined}
      data-pal={palette ? true : undefined}
      style={{ ...(palette ? paletteVars(palette) : {}), ...(inked ? { "--stage-name": view.look.colour } : {}) }}
    >
      <Scene look={view.look} />
      <Air frame={frame} where="behind" />
      <div className="app-section__body home__body shrine-stage">
        <div className="shrine-top" id="shrine-top">
          <WhoseSwitch whose={whose} partner={partner} onChange={setWhose} />
          {designer && <EditButton name={partner} onClick={edit("photo")} />}
          {song.kind === "loop" && <MuteButton muted={song.muted} onToggle={() => setMuted(!song.muted)} />}
        </div>
        <ShrineName name={name} by={empty ? null : by} days={storyDays(together?.since)} />
        <Portrait hero={view.hero} name={name} canEdit={designer} gifts={<FrameGifts gifts={frameGifts(view.ledge)} own={own} onTap={(gift) => actions.thank(gift.id, true)} />} />
        <Caption bio={view.bio} name={name} canEdit={designer} />
        {own && empty && <p className="shrine-waiting">{`${partner} hasn’t decorated your shrine yet. it’s coming ♡`}</p>}
        <Ledge ledge={view.ledge} own={own} name={name} partner={partner} actions={actions} />
        <AboutBoard pins={view.pins} wishes={view.wishes} name={name} designer={designer} own={own} actions={actions} />
        <SongCard songs={view.songs} name={name} designer={designer} player={player} />
        {query.isError && (
          <button type="button" className="quiet-button profile-retry" onClick={() => query.refetch()}>
            The shrine couldn’t open · try again
          </button>
        )}
      </div>
      <Air frame={frame} where="front" />
      <SceneTop look={view.look} />
      {import.meta.env.DEV && <Timings />}
      {tab && designer && <Decorate tab={tab} setTab={setTab} shrine={query.theirs} name={partner} counts={query.counts} actions={actions} onClose={() => setTab(null)} />}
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
