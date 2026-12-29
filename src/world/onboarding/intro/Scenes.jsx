// The pictures on the slideshow's pages: the approved scenes (design/intro), redrawn where the app has
// moved on since, so each shows what a person really gets: the Signals widget and its notification
// (ios/App/Widgets/Signals, Notifications.swift), the letter that opens in its notification
// (ios/App/NotificationContent/FormalLetter), the chat and its themes (world/chat/theme/list.js), the
// shrine (shrine/stage, its own drawings) and the Us tab (world/me/us, its own pieces).
//
// Each is drawn in a box of 354 × 392 points, finished; intro.css says how it builds. `data-share`:
// the thing that travels from its page to the next one (flights.js); `data-whole`: with its own box. Decoration: VoiceOver hears the
// page's sentence instead.
import { smallLtSvg, smallThreeSvg } from "../../../shared/logo/art.js";
import { Candle, Flame, PinHead, SatinBow, Swash } from "../../../shrine/stage/art.jsx";
import { TodayTag, UsObject } from "../../me/us/Feeling.jsx";
import LoveLink from "../../me/us/LoveLink.jsx";
import "../../me/us/us.css";
import { Glyph, RubyHeart } from "./glyphs.jsx";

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
      <circle cx="26.2" cy="38" r="2.2" fill="#f19aa6" opacity=".55" />
      <circle cx="37.8" cy="38" r="2.2" fill="#f19aa6" opacity=".55" />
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
const LockScreen = () => (
  <>
    <Glyph name="lock" className="intro-lock__lock" />
    <span className="intro-lock__date">saturday 12 december</span>
    <span className="intro-lock__time">9:41</span>
  </>
);

// ---------- 1: a tap on the widget, and it's on their lock screen ----------

/** The medium widget's six signals, in its order: the drawn ♡, then each one's own shape. */
const SIGNALS = [
  ["thinking", null],
  ["love", "M8.6 20.4C4.2 17.2 1 14.3 1 10.8 1 8.2 2.9 6.3 5.3 6.3c1.4 0 2.6.7 3.3 1.8.7-1.1 1.9-1.8 3.3-1.8 2.4 0 4.3 1.9 4.3 4.5 0 3.5-3.2 6.4-7.6 9.6ZM18.7 9.7c-2.3-1.6-3.9-3.1-3.9-4.8 0-1.3 1-2.3 2.2-2.3.7 0 1.3.3 1.7.9.4-.6 1-.9 1.7-.9 1.2 0 2.2 1 2.2 2.3 0 1.7-1.6 3.2-3.9 4.8Z"],
  ["hug", null],
  ["kiss", "M1 12c2.9-3.4 6.7-6.2 11-4.1 4.3-2.1 8.1.7 11 4.1-3.4 10.5-18.6 10.5-22 0Z"],
  ["miss", null],
  ["eat", "M12 2c3.4.5 11.5 12.4 10 17.5-1.4 3.6-18.6 3.6-20 0C.5 14.4 8.6 2.5 12 2Z"],
];
const signalArt = {
  hug: (
    <>
      <path d="M12 17c-3.6-2.6-5.5-4.5-5.5-6.8 0-1.7 1.3-2.9 2.9-2.9 1.1 0 2.1.6 2.6 1.5.5-.9 1.5-1.5 2.6-1.5 1.6 0 2.9 1.2 2.9 2.9 0 2.3-1.9 4.2-5.5 6.8Z" />
      <path d="M5.6 3.4c-4.7 5.7-4.5 11.6.5 17.2M18.4 3.4c4.7 5.7 4.5 11.6-.5 17.2" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    </>
  ),
  miss: (
    <>
      <circle cx="12" cy="12.5" r="10.5" />
      <path d="M7.7 9.900a2.900 2.900 0 1 1-.010 0ZM16.300 9.900a2.900 2.900 0 1 1-.010 0Z" fill="var(--tile)" />
      <path d="M6.900 11.700h.010M15.500 11.700h.010" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M5.300 8c1-.300 1.900-.900 2.500-1.700M18.700 8c-1-.300-1.900-.900-2.500-1.700M10.400 18.700c.900-1 2.300-1 3.200 0" fill="none" stroke="var(--tile)" strokeWidth="1.500" strokeLinecap="round" />
    </>
  ),
};
function Signals() {
  const apps = (row) => (
    <span className="in1-apps" data-row={row}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
  return (
    <>
      <div className="intro-phone in1-home">
        <span className="in1-status">9:41</span>
        {apps("1")}
        <div className="in1-widget">
          <span className="in1-widget__head">
            <span className="in1-widget__to">
              to mochi <b>♡</b>
            </span>
            <span className="in1-widget__sent">
              sent to mochi <b>♡</b>
            </span>
            <small>ilov3u</small>
          </span>
          <span className="in1-widget__tiles">
            {SIGNALS.map(([name, d]) => (
              <i key={name} data-signal={name}>
                {name === "thinking" ? <RubyHeart /> : <svg viewBox="0 0 24 24">{d ? <path d={d} /> : signalArt[name]}</svg>}
              </i>
            ))}
          </span>
        </div>
        {apps("2")}
        {apps("3")}
        <span className="in1-dock">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="intro-touch in1-tap" />
      </div>
      <div className="intro-phone in1-theirs">
        <LockScreen />
        <i className="in1-dim" />
        <div className="intro-note in1-note">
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
            <span>
              right now <RubyHeart className="in-inline" shine={false} />
            </span>
          </span>
        </div>
        <div className="intro-answers in1-answers">
          <span>
            thinking of you too <Glyph name="heart" />
          </span>
          <span>
            send a hug <Glyph name="hug" />
          </span>
        </div>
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
        <span className="intro-touch in1-press" />
      </div>
      <span className="in1-fly">
        <i>
          <RubyHeart />
        </i>
      </span>
      <span className="intro-caption in1-caption--a">your widget</span>
      <span className="intro-caption in1-caption--b">mochi’s lock screen</span>
    </>
  );
}

// ---------- 2: a letter opens on the lock screen ----------

const SEAL = "M18 1.5a5.4 5.4 0 0 1 9.8 3.6 5.4 5.4 0 0 1 5.2 9 5.4 5.4 0 0 1-1.8 10.3 5.4 5.4 0 0 1-8 6.7 5.4 5.4 0 0 1-10.4 0 5.4 5.4 0 0 1-8-6.7A5.4 5.4 0 0 1 3 14.1a5.4 5.4 0 0 1 5.2-9A5.4 5.4 0 0 1 18 1.5z";
const HEART_ON_SEAL = "M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z";
const Seal = () => (
  <svg className="intro-seal" viewBox="-1 -1 38 37" aria-hidden="true" focusable="false">
    <path d={SEAL} />
    <circle cx="18" cy="17.2" r="9.6" />
    <path className="intro-seal__heart" transform="translate(12.4 11.9) scale(.48)" d={HEART_ON_SEAL} />
  </svg>
);
/** A paper scallop, stuck on (the approved jar's). */
const SCALLOP = (() => {
  const n = 15, R = 44;
  const at = (i) => [50 + R * Math.cos((i / n) * Math.PI * 2 - Math.PI / 2), 50 + R * Math.sin((i / n) * Math.PI * 2 - Math.PI / 2)].map((v) => v.toFixed(2)).join(" ");
  const r = (2 * R * Math.sin(Math.PI / n) * 0.62).toFixed(2);
  return `M${at(0)}${Array.from({ length: n }, (_, i) => `A${r} ${r} 0 0 1 ${at(i + 1)}`).join("")}Z`;
})();
function Notes() {
  return (
    <>
      <div className="intro-phone in2-phone">
        <LockScreen />
        <div className="in2-card">
          <span className="in2-card__head">
            <From who="mochi" />
            <span>
              <b>
                a new letter for you <Glyph name="envelope" className="in-inline" />
              </b>
              <i>
                open it when you’re ready <RubyHeart className="in-inline" shine={false} />
              </i>
            </span>
            <small>now</small>
          </span>
          <div className="in2-post">
            <svg className="in2-back" viewBox="0 0 168 104" aria-hidden="true" focusable="false">
              <rect x=".6" y=".6" width="166.8" height="102.8" rx="5" />
            </svg>
            <div className="in2-flap">
              <svg viewBox="0 0 168 62" aria-hidden="true" focusable="false">
                <path d="M.6 .6h166.8L87 60.5a4.5 4.5 0 0 1-6 0Z" />
              </svg>
              <svg className="in2-flap__liner" viewBox="0 0 168 62" aria-hidden="true" focusable="false">
                <path d="M.6 .6h166.8L87 60.5a4.5 4.5 0 0 1-6 0Z" />
                <path className="in2-liner" d="M11 .6h146L86 53.5a3 3 0 0 1-4 0Z" />
              </svg>
            </div>
            <div className="in2-paper" data-share="1" data-whole>
              <span className="in2-paper__top">
                you hum when
                <br />
                you cook.
              </span>
              <span className="in2-paper__middle">please never stop.</span>
              <span className="in2-paper__end">
                <em>
                  mochi <RubyHeart shine={false} />
                </em>
              </span>
            </div>
            <svg className="in2-pocket" viewBox="0 0 168 104" aria-hidden="true" focusable="false">
              <path d="M.6 4 78 60a10 10 0 0 0 12 0L167.4 4V98.4a5 5 0 0 1-5 5H5.6a5 5 0 0 1-5-5Z" />
              <path className="in2-seams" d="M2.5 101.5 66 51.5M165.5 101.5 102 51.5" />
            </svg>
            <span className="in2-seal" data-share="0">
              <Seal />
            </span>
          </div>
        </div>
        <div className="intro-answers in2-answers">
          <span>
            Open in app <Glyph name="open" />
          </span>
        </div>
      </div>
      <div className="intro-sticker in2-jar">
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path d={SCALLOP} />
          <circle cx="50" cy="50" r="36.5" />
        </svg>
        <span>
          <UsObject name="jar" />
          <b>pull one</b>
        </span>
      </div>
    </>
  );
}

// ---------- 3: the chat, and the theme they pick ----------

/** Five of the chat's themes, in their own colours (world/chat/theme/list.js): the page, mine, theirs. */
const THEMES = [["pink", "#fdf3f8", "#f4bedf", "#ffffff"], ["cream", "#faf3e6", "#ecd5b5", "#ffffff"], ["love", "#fff0f4", "#c42a60", "#ffd9e5"], ["cloudy sky", "#eef4fd", "#376aae", "#ffffff"], ["crochet blanket", "#fbf5ec", "#a8456a", "#fffaf3"]];
const WAVE = [6, 11, 16, 9, 14, 18, 12, 7, 13, 17, 10, 6, 9, 14, 8];
function Chat() {
  return (
    <div className="in3">
      <i className="in3-sky" />
      <div className="in3-head">
        <span className="in3-face">
          <Person who="mochi" />
        </span>
        <span>
          <b>mochi</b>
          <small>active</small>
        </span>
        <span className="in3-e2e">
          <Glyph name="lock" /> E2E
        </span>
      </div>
      <p className="in3-bub in3-first" data-share="1" data-whole>
        did you read my letter?
      </p>
      <p className="in3-bub in3-mine">
        <i />
        <span>i’m keeping it forever</span>
        <span className="in3-mine__picked">i’m keeping it forever</span>
      </p>
      <p className="in3-bub in3-voice">
        <span className="in3-play">
          <svg viewBox="0 0 24 24">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </span>
        <span className="in3-wave">
          {WAVE.map((high, i) => (
            <i key={i} style={{ height: high, "--n": i }} />
          ))}
        </span>
        <small>0:07</small>
      </p>
      <span className="in3-typing">
        <i />
        <i />
        <i />
      </span>
      <span className="in3-sent">
        <span className="in-photo" data-share="2" data-whole>
          <Person who="mochi" />
        </span>
      </span>
      <div className="in3-look">
        {THEMES.map(([name, page, mine, theirs]) => (
          <span key={name} style={{ background: page }}>
            <i style={{ background: theirs }} />
            <i style={{ background: mine }} />
          </span>
        ))}
        <i className="in3-ring" />
      </div>
    </div>
  );
}

// ---------- 4: the shrine, and a candle lit in it ----------
function Shrine() {
  return (
    <div className="in4">
      <div className="in4-page">
        <span className="in4-name">
          <span>
            <b>mochi</b>
          </span>
          <Swash />
        </span>
        <i className="in4-halo" />
        <div className="in4-frame">
          <i className="in4-mat" />
          <span className="in4-window">
            <span className="in-photo" data-share="3" data-whole>
              <span className="in-photo" data-share="2" data-whole>
                <Person who="mochi" />
              </span>
            </span>
          </span>
          <i className="in4-stitch" />
          <SatinBow className="in4-bow" />
        </div>
        <div className="in4-pin in4-pin--reason">
          <PinHead />
          <b>reasons i love you</b>
          <span>you hum when you cook</span>
        </div>
        <div className="in4-pin in4-pin--favourites">
          <PinHead />
          <b>mochi’s favourites</b>
          <span>matcha</span>
          <span>rainy days</span>
          <span>peonies</span>
        </div>
        <div className="in4-shelf">
          <Candle tall={false} />
          <span className="in4-lit">
            <Candle />
            <Candle lit />
          </span>
          <Candle tall={false} />
        </div>
        <span className="in4-pill">
          <Flame /> light a candle
        </span>
        <span className="intro-touch in4-press" />
      </div>
      <div className="intro-note in4-note">
        <From who="bun" />
        <span className="intro-note__words">
          <small>mochi’s phone · now</small>
          <b>
            thinking of you <Glyph name="candle" className="in-inline" />
          </b>
          <span>bun lit a candle in your shrine. no reason. just you</span>
        </span>
      </div>
    </div>
  );
}

// ---------- 5: the Us tab ----------
const Face = ({ who }) => (
  <span className="us-photo" style={{ "--size": "120px" }}>
    <span className="us-photo__img">
      <span className="in-photo" data-share={who === "mochi" ? "3" : undefined} data-whole>
        <Person who={who} />
      </span>
    </span>
  </span>
);
const Half = ({ who, feeling, battery }) => (
  <span className={`us-half us-half--${who === "bun" ? "mine" : "theirs"} in5-half`}>
    <span className="us-half__photo">
      <Face who={who} />
    </span>
    <span className="us-half__name">{who}</span>
    <span className="us-half__bits">
      <TodayTag feeling={feeling} battery={battery} still />
    </span>
  </span>
);
const NUMBERS = [["day streak", "flame", 21], ["notes", "jar", 86], ["letters", "envelope", 12], ["games", "controller", 34]];
function Us() {
  return (
    <div className="in5">
      <div className="us-hero in5-hero">
        <LoveLink />
        <Half who="bun" feeling="happy" battery={5} />
        <Half who="mochi" feeling="cosy" battery={4} />
      </div>
      <div className="us-card us-stat in5-days">
        <span className="us-stat__words">
          <span className="us-stat__label">days together</span>
          <span className="us-stat__caption">day 500 on 10 mar</span>
        </span>
        <span className="us-stat__value">
          <span className="in5-heart" data-share="4">
            <UsObject name="heart" />
          </span>
          <b className="us-num">412</b>
        </span>
      </div>
      <div className="us-card us-stat in5-apart">
        <span className="us-stat__words">
          <span className="us-stat__label">apart</span>
          <span className="us-stat__caption">give or take</span>
        </span>
        <span className="us-stat__value">
          <span className="in5-plane">
            <UsObject name="plane" />
          </span>
          <b className="us-num">1,300</b>
          <span className="us-stat__unit">km</span>
        </span>
      </div>
      <div className="us-card us-nums in5-nums">
        <span className="us-nums__title">our little numbers</span>
        <span className="us-nums__grid">
          {NUMBERS.map(([label, art, value]) => (
            <span key={label} className="us-nums__cell">
              <span className="us-nums__label">{label}</span>
              <span className="us-nums__value">
                <UsObject name={art} />
                <b className="us-num">{value}</b>
              </span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

export const SCENES = { signals: Signals, notes: Notes, chat: Chat, shrine: Shrine, us: Us };
