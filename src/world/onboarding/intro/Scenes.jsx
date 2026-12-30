// The pictures on the slideshow's pages, made of the app's own drawings, so each shows what a person really gets: the home
// screen widgets (me/widgets), a drawing on a lock screen (draw), a letter in its envelope and the jar of notes (mail), the
// chat's worlds (chat/theme/worlds), the shrine's frame, shelf and candle (shrine/stage), the road of the days with its two
// creatures (me/us/walk.jsx) and the games' covers (play).
//
// Each is drawn in a box of 354 × 392 points, finished; intro.css places it, build.css says how it builds. `data-share`:
// the thing that travels from its page to the next one (flights.js); `data-whole`: with its own box. Decoration: VoiceOver
// hears the page's sentence instead.
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { smallLtSvg, smallThreeSvg } from "../../../shared/logo/art.js";
import { zonedToInstant } from "../../../../shared/meetCountdown.js";
import { NameArt } from "../../../shrine/stage/NameArt.jsx";
import { Swash } from "../../../shrine/stage/art.jsx";
import { PortraitFrame } from "../../../shrine/stage/frames.jsx";
import { Item } from "../../../shrine/stage/items/gifts.jsx";
import { Shelf } from "../../../shrine/stage/items/Shelf.jsx";
import "../../../shrine/stage/portrait.css";
import "../../../shrine/stage/frames.css";
import "../../../shrine/stage/items.css";
import { chatLook } from "../../chat/theme/index.js";
import { coverOf } from "../../play/coverOf.js";
import PhoneScreen from "../../draw/PhoneScreen.jsx";
import { Back, FlapIn, FlapOut, Pocket } from "../../mail/Envelope.jsx";
import Jar from "../../mail/Jar.jsx";
import { WaxSeal } from "../../mail/stationery.jsx";
import { LetterGround, SHEET } from "../../mail/papers/letterPapers.jsx";
import { groundOf, moonAt, moonPhase, placeOf, skyOf, wayOf } from "../../me/us/sky.js";
import { lookAt } from "../../me/us/useWalk.js";
import WalkScene from "../../me/us/walk.jsx";
import { JarFace, SignalsFace } from "../../me/widgets/WidgetFaces.jsx";
import InkCanvas from "../../sketchbook/InkCanvas.jsx";
import { DRAWING } from "./drawing.js";
import { Glyph, RubyHeart } from "./glyphs.jsx";

/** The page a picture is on: whether it's building ("ready", "active", "done"), and whether it's the one that's turned to. */
function usePage(ref) {
  const [page, setPage] = useState({ state: "ready", on: false });
  useEffect(() => {
    const of = ref.current.closest(".intro-page");
    const look = () => {
      const state = of.dataset.state ?? "ready", on = of.getAttribute("aria-hidden") === "false";
      setPage((was) => (was.state === state && was.on === on ? was : { state, on }));
    };
    look();
    const watcher = new MutationObserver(look);
    watcher.observe(of, { attributes: true, attributeFilter: ["data-state", "aria-hidden"] });
    return () => watcher.disconnect();
  }, [ref]);
  return page;
}
/** True from `ms` after the page was turned to, or once its picture is done. */
function useMoment({ state }, ms) {
  const [come, setCome] = useState(false);
  useEffect(() => {
    if (state === "done") setCome(true);
    if (state !== "active") return undefined;
    const timer = setTimeout(() => setCome(true), ms);
    return () => clearTimeout(timer);
  }, [state, ms]);
  return come;
}

/** How the phone is while they look at these pages. */
const dark = () => document.documentElement.dataset.scheme === "dark";

/** bun and mochi, the couple in these pictures: drawn, made up. */
const PEOPLE = {
  bun: { back: "#f8dcea", hair: "M12 42c0-15 9-25.5 20-25.5S52 27 52 42v12H12z", over: false, hairColour: "#7b4a36", top: "#d993b5", skin: "#f2c9a6", cy: 35, r: 11.5 },
  mochi: { back: "#ffe4d2", hair: "M19 33c-1.2-9.5 5-16.5 13-16.5S46.2 23.5 45 33c-2.6-4.8-7.2-7.4-13-7.4S21.6 28.2 19 33z", over: true, hairColour: "#3a2a2e", top: "#8fa8d6", skin: "#e8b48f", cy: 34, r: 12 },
};
function Person({ who }) {
  const p = PEOPLE[who];
  const hair = <path d={p.hair} fill={p.hairColour} />;
  return (
    <svg viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect x="-20" y="-20" width="104" height="104" fill={p.back} />
      {!p.over && hair}
      <path d="M9 68c0-12 10-18.5 23-18.5S55 56 55 68z" fill={p.top} />
      <circle cx="32" cy={p.cy} r={p.r} fill={p.skin} />
      {p.over && hair}
      <path d="M26.2 34.600c.9-1.200 2.500-1.200 3.400 0M34.400 34.600c.9-1.200 2.500-1.200 3.400 0M29.800 39.400c1.300 1.300 3.100 1.300 4.400 0" fill="none" stroke="#5a2b2f" strokeWidth="1.150" strokeLinecap="round" />
      <circle cx="25.400" cy="38" r="2.200" fill="#f19aa6" opacity=".6" />
      <circle cx="38.600" cy="38" r="2.200" fill="#f19aa6" opacity=".6" />
    </svg>
  );
}

const AppIcon = () => (
  <span className="intro-app">
    <i dangerouslySetInnerHTML={{ __html: smallLtSvg() }} />
    <i dangerouslySetInnerHTML={{ __html: smallThreeSvg() }} />
  </span>
);
/** A notification's picture: whose it's from, and the app's badge. */
const From = ({ who }) => (
  <span className="intro-from">
    <span className="intro-from__face">
      <Person who={who} />
    </span>
    <AppIcon />
  </span>
);

// ---------- 1: a tap on the widget, and it's on their lock screen; then a drawing ----------

/** The wide widget: four of the seven, and two they made themselves. */
const SIGNALS = ["thinking", "love", "hug", { id: "fr-noodles", word: "noodles?", emoji: "🍜", colour: "#e08a3c" }, "miss", { id: "fr-nap", word: "nap time", emoji: "🧸", colour: "#7f9ad6" }];
const SENT = { thinking: "sent" };
const NONE = {};
const NOTE = { text: "you hum when you cook", from: "mochi", paper: "blush" };
const Icons = ({ n, className }) => (
  <span className={className}>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} />
    ))}
  </span>
);
function Signals() {
  const root = useRef(null);
  const page = usePage(root);
  const sent = useMoment(page, 760);
  const drawn = useMoment(page, 1780);
  const night = dark();
  return (
    <div ref={root} className="fr-one">
      <div className="fr-phone fr-theirs">
        <PhoneScreen />
        <i className="fr-island" />
        <div className="intro-note fr-note">
          <From who="bun" />
          <span className="intro-note__words">
            <small>now</small>
            <b>
              bun is thinking
              <br />
              of you{" "}
              <span className="in1-landed" data-share="0">
                <RubyHeart />
              </span>
            </b>
          </span>
        </div>
        <span className="fr-card">
          <InkCanvas strokes={DRAWING} h={400} bold={[2.5, 1.35]} play={page.state === "done" && !drawn ? 0 : drawn ? 1 : -1} most={1000} edge />
        </span>
        <span className="in1-burst">
          <i className="in1-burst__ring" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <i key={angle} className="in1-burst__mini" style={{ "--a": `${angle}deg` }}>
              <RubyHeart shine={false} />
            </i>
          ))}
          <i className="in1-burst__big">
            <RubyHeart />
          </i>
        </span>
      </div>
      <div className="fr-phone fr-mine">
        <i className="fr-island" />
        <span className="fr-widget fr-widget--wide">
          <SignalsFace w={182} h={86} signals={SIGNALS} states={sent ? SENT : NONE} line={sent ? "sent to mochi" : "to mochi"} heart={sent ? "sent" : "idle"} dark={night} />
        </span>
        <span className="fr-widget fr-widget--jar">
          <JarFace w={86} h={86} total={9} fresh={2} line="pull a note" dark={night} />
        </span>
        <span className="fr-widget fr-widget--note">
          <JarFace w={86} h={86} total={9} note={NOTE} calm dark={night} />
        </span>
        <Icons n={4} className="fr-apps" />
        <Icons n={4} className="fr-apps fr-apps--dock" />
        <span className="intro-touch fr-tap" />
      </div>
      <span className="in1-fly">
        <i>
          <RubyHeart />
        </i>
      </span>
      <span className="intro-caption fr-caption--a">your home screen</span>
      <span className="intro-caption fr-caption--b">mochi’s lock screen</span>
    </div>
  );
}

// ---------- 2: a letter comes out of its envelope, on real paper ----------
const PAPER = "petals";
const HIGH = 338;
/** The envelope's own sheet is 200 by 150 (mail/Envelope.jsx); it's drawn in three parts here, the letter between them. */
const Post = ({ className = "", children }) => (
  <svg className={`fr-post__part ${className}`} viewBox="0 0 200 150" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
function Notes() {
  return (
    <div className="fr-two">
      <div className="fr-post stationery" data-paper={PAPER}>
        <Post className="fr-post__in">
          <FlapIn stock={PAPER} />
        </Post>
        <Post>
          <Back />
        </Post>
        <div className="fr-post__slot">
          <div className="fr-letter stationery" data-paper={PAPER} data-share="1" data-whole>
            <svg viewBox={`0 0 ${SHEET} ${(HIGH * SHEET) / 226}`} aria-hidden="true" focusable="false">
              <LetterGround paper={PAPER} h={(HIGH * SHEET) / 226} id="fr-letter" />
            </svg>
            <span className="fr-letter__words">
              <i>for you, bun</i>
              <b>
                you hum when
                <br />
                you cook.
                <br />
                please never stop.
              </b>
              <em>mochi</em>
            </span>
          </div>
        </div>
        <Post className="fr-post__pocket">
          <Pocket stock={PAPER} id="fr-post" />
        </Post>
        <Post className="fr-post__flap">
          <FlapOut stock={PAPER} />
        </Post>
        <span className="fr-seal" data-share="0">
          <WaxSeal size={46} />
        </span>
      </div>
      <Jar className="fr-jar" total={10} fresh={3} />
    </div>
  );
}

// ---------- 3: the chat, in one world after another ----------
const WAVE = [6, 11, 16, 9, 14, 18, 12, 7, 13, 17, 10, 6, 9, 14, 8];
/** One world, whole: its ground, its bubbles and its bar. Only the first one's message travels. */
const World = memo(function World({ world, first = false }) {
  const { style, ...look } = useMemo(() => chatLook({ theme: world, bubble: world, background: world, theirs: { bubble: world } }), [world]);
  return (
    <span className={`chat-preview fr-chat fr-chat--${world}`} {...look} style={style}>
      <span className="chat__backdrop" />
      <span className="fr-chat__bar">
        <span className="fr-chat__face">
          <Person who="mochi" />
        </span>
        <b>mochi</b>
        <small>
          <Glyph name="lock" /> E2E
        </small>
      </span>
      <span className="fr-chat__list">
        <span className="chat-preview fr-chat__fly" data-theme={world} {...(first ? { "data-share": "1", "data-whole": true } : {})}>
          <span className="msg" data-first data-last data-design={world}>
            <span className="bubble">did you read my letter?</span>
          </span>
        </span>
        <span className="msg fr-chat__two" data-mine data-first data-last data-design={world}>
          <span className="bubble">i’m keeping it forever</span>
        </span>
        <span className="msg fr-chat__three" data-first data-last data-design={world}>
          <span className="bubble fr-chat__voice">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M8 5.5v13l10.5-6.5z" />
            </svg>
            <span>
              {WAVE.map((high, i) => (
                <i key={i} style={{ height: high, "--n": i }} />
              ))}
            </span>
            <small>0:07</small>
          </span>
        </span>
      </span>
    </span>
  );
});
function Chat() {
  return (
    <div className="fr-three">
      <World world="cats" first />
      <World world="ocean" />
      <World world="space" />
      <span className="fr-chat__photo">
        <span className="in-photo" data-share="2" data-whole>
          <Person who="mochi" />
        </span>
      </span>
    </div>
  );
}

// ---------- 4: the shrine, and a candle lit in it ----------
function Shrine() {
  const root = useRef(null);
  const page = usePage(root);
  const lit = useMoment(page, 1120);
  return (
    <div ref={root} className="fr-four" data-lit={lit || undefined}>
      <span className="fr-name">
        <NameArt text="mochi" size={50} width={260} />
        <span className="fr-name__line">
          <Swash />
          <span className="fr-name__heart" data-share="3">
            <RubyHeart shine={false} />
          </span>
        </span>
      </span>
      <PortraitFrame frame="vine">
        <span className="shrine-portrait__window">
          <span className="in-photo" data-share="2" data-whole>
            <Person who="mochi" />
          </span>
        </span>
      </PortraitFrame>
      <span className="fr-ledge">
        <i className="fr-ledge__glow" />
        <Shelf />
        <span className="fr-ledge__thing fr-ledge__tulips">
          <Item gift="tulips" offset="-3s" warmLeft={lit ? 0.5 : 0} />
        </span>
        <span className="fr-ledge__thing fr-ledge__note">
          <Item gift="note" offset="-9s" warmLeft={lit ? 0.9 : 0} />
        </span>
        <span className="fr-ledge__thing fr-ledge__candle">
          <Item candle="red" lit={lit} catching={lit && page.state === "active"} offset="-6s" />
        </span>
      </span>
    </div>
  );
}

// ---------- 5: the road of their days, and what they play on the way ----------

/** A spring day by the sea, always the same one; an evening when the phone is dark. */
function hereOf(hour) {
  const zone = "Europe/Lisbon";
  const now = zonedToInstant({ year: 2026, month: 4, day: 24, hour, minute: 10 }, zone);
  const place = placeOf(zone, null, now), sky = skyOf(place, now);
  return {
    place,
    sky: { ...sky, way: wayOf(sky.sun, now), moon: moonAt(place, now), phase: moonPhase(now), path: null },
    light: Math.round(sky.light * 12) / 12,
    cast: sky.cast[1] ? `${sky.cast[0]} ${Math.round(sky.cast[1] * 25) / 25}` : "",
    ground: groundOf(place, now),
    hour: hour + 1 / 6,
  };
}
const TWO = ["cat", "bunny"];
const GAMES = ["bouquet", "letter-garden", "one-in-common"];
const Road = memo(WalkScene);
lookAt("intro", 0);
function Us() {
  const root = useRef(null);
  const { state, on } = usePage(root);
  const here = useMemo(() => hereOf(dark() ? 20 : 12), []);
  return (
    <div ref={root} className="fr-five">
      <span className="fr-road">
        <Road kinds={TWO} here={here} words="day 413" day={413} on={on && state !== "ready"} name="intro" />
      </span>
      <span className="fr-line">
        <svg viewBox="0 0 354 40" aria-hidden="true" focusable="false">
          <path d="M8 4Q177 34 346 4" />
        </svg>
        {GAMES.map((game, i) => (
          <span key={game} className="fr-line__game" data-n={i}>
            <i />
            <img src={coverOf(game)} alt="" draggable="false" />
          </span>
        ))}
        <span className="fr-line__heart" data-share="4">
          <span data-share="3" className="fr-line__in">
            <RubyHeart />
          </span>
        </span>
      </span>
    </div>
  );
}

export const SCENES = { signals: Signals, notes: Notes, chat: Chat, shrine: Shrine, us: Us };
