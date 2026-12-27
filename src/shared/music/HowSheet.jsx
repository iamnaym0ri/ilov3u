// "how do you listen?" (round 4): three answers, each drawn as what will happen: a record that turns right here, a radio
// that plays over there, a little drive-in with its picture. One tap answers it, the sheet goes, and the song they
// asked for begins. (`song-mark` is the place of each service's own mark; the builder puts the official ones in.)
import { useEffect, useRef, useState } from "react";
import { EditSheet } from "../edit/EditPencil.jsx";
import { spotifyReady } from "../../lib/music.js";
import { useNames } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { answerHow, useAsking } from "./how.js";
import { useListens, useMember } from "./listen.js";
import "./how.css";

/** A record player with its lid off: Apple Music plays right on the card. */
export const RecordPic = () => (
  <svg className="how-pic" data-pic="record" viewBox="0 0 80 64" focusable="false" aria-hidden="true">
    <path d="M8 45.6V52C8 54.4 9.4 56 12 56H68C70.6 56 72 54.4 72 52V45.6Z" fill="var(--i-wood-3)" stroke="var(--i-wood-4)" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M16.4 56V59M63.6 56V59" stroke="var(--i-wood-4)" strokeWidth="4" strokeLinecap="round" />
    <path d="M14.6 24.6H65.4C67 24.6 68 25.2 68.6 26.6L72 44C72.4 45.8 71.4 47 69.6 47H10.4C8.6 47 7.6 45.8 8 44L11.4 26.6C12 25.2 13 24.6 14.6 24.6Z" fill="var(--i-wood-2)" stroke="var(--i-wood-4)" strokeWidth="1.6" strokeLinejoin="round" />
    <ellipse cx="35" cy="35.4" rx="20.6" ry="8.2" fill="var(--i-ink-2)" stroke="var(--i-ink-4)" strokeWidth="1.5" />
    <ellipse cx="35" cy="35.4" rx="15" ry="5.8" fill="none" stroke="var(--i-ink-1)" strokeWidth=".9" opacity=".6" />
    <path d="M35 32A8 3.4 0 0 0 35 38.8Z" fill="var(--i-red-2)" />
    <path d="M35 32A8 3.4 0 0 1 35 38.8Z" fill="var(--i-lilac-2)" />
    <ellipse cx="35" cy="35.4" rx="8" ry="3.4" fill="none" stroke="var(--i-ink-4)" strokeWidth="1.2" />
    <path d="M18.6 32.6C20.6 30.8 23.6 29.6 27 29" fill="none" stroke="var(--it-shine)" strokeWidth="1.7" strokeLinecap="round" opacity=".6" />
    <path d="M62.4 28.6L60 38.6L48.6 37.4" fill="none" stroke="var(--i-gold-4)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M62.4 28.6L60 38.6L48.6 37.4" fill="none" stroke="var(--i-gold-2)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="62.4" cy="28.4" r="3.2" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" strokeWidth="1.3" />
    <path d="M12.6 52H22" stroke="var(--i-wood-1)" strokeWidth="1.6" strokeLinecap="round" />
    <g className="how-pic__note">
      <path d="M40.6 18V7.4L49.4 5V15.6" fill="none" stroke="var(--i-red-3)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40.8 18.2a3.1 2.4 -14 1 1 -6 1.4a3.1 2.4 -14 1 1 6 -1.4ZM49.6 15.8a3.1 2.4 -14 1 1 -6 1.4a3.1 2.4 -14 1 1 6 -1.4Z" fill="var(--i-red-3)" />
    </g>
  </svg>
);

/** A small radio with its aerial out: it plays through another app. */
export const RadioPic = () => (
  <svg className="how-pic" data-pic="radio" viewBox="0 0 80 64" focusable="false" aria-hidden="true">
    <path d="M58 19L69.4 4.6" stroke="var(--i-metal-4)" strokeWidth="3" strokeLinecap="round" />
    <path d="M58 19L69.4 4.6" stroke="var(--i-metal-2)" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx="69.8" cy="4.6" r="2.3" fill="var(--i-metal-1)" stroke="var(--i-metal-4)" strokeWidth="1.2" />
    <path d="M25 19.4C25 9.6 53 9.6 53 19.4" fill="none" stroke="var(--i-mint-4)" strokeWidth="5" />
    <path d="M25 19.4C25 9.6 53 9.6 53 19.4" fill="none" stroke="var(--i-mint-3)" strokeWidth="2.2" />
    <path d="M9 26C9 21.6 11.6 19 16 19H64C68.4 19 71 21.6 71 26V50C71 54.4 68.4 57 64 57H16C11.6 57 9 54.4 9 50Z" fill="var(--i-mint-2)" stroke="var(--i-mint-4)" strokeWidth="1.6" />
    <path d="M9.8 47C26 50.6 54 50.6 70.2 47V50C70.2 54 68 56.2 64 56.2H16C12 56.2 9.8 54 9.8 50Z" fill="var(--i-mint-3)" />
    <circle cx="27.4" cy="38" r="11.6" fill="var(--i-ink-2)" stroke="var(--i-mint-4)" strokeWidth="1.6" />
    <path d="M20.4 34.4H34.4M19 38H35.8M20.4 41.6H34.4" stroke="var(--i-mint-1)" strokeWidth="1.5" strokeLinecap="round" opacity=".75" />
    <path d="M45 26.4H64.4V35.4H45Z" fill="var(--i-wax-2)" stroke="var(--i-mint-4)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M48.4 31.4V33M52 30.4V33M55.6 31.4V33M59.2 30.4V33M62 31.4V33" stroke="var(--i-ink-1)" strokeWidth="1" strokeLinecap="round" />
    <path className="how-pic__needle" d="M54 27.6V34.2" stroke="var(--i-red-2)" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="49.6" cy="44" r="3.8" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" strokeWidth="1.3" />
    <circle cx="60.6" cy="44" r="3.8" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" strokeWidth="1.3" />
    <path d="M49.6 41.8V44M60.6 44L62.2 42.4" stroke="var(--i-gold-4)" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M13.4 27C13.4 24.6 14.4 23.4 17 23.4" fill="none" stroke="var(--i-mint-1)" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M17 57V60M63 57V60" stroke="var(--i-mint-4)" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

/** The drive-in, small: YouTube plays with its picture. */
export const DrivePic = () => (
  <svg className="how-pic" data-pic="drive" viewBox="0 0 80 64" focusable="false" aria-hidden="true">
    <path d="M7 14C7 8.6 10 6 15 6H65C70 6 73 8.6 73 14V50C73 55.4 70 58 65 58H15C10 58 7 55.4 7 50Z" fill="var(--i-night-3)" stroke="var(--i-night-4)" strokeWidth="1.6" />
    <path d="M7.8 44C18 39 26 43.4 40 42C54 40.6 64 40 72.2 44V50C72.2 55 69.6 57.2 65 57.2H15C10.4 57.2 7.8 55 7.8 50Z" fill="var(--i-night-4)" />
    <path d="M13 12.4l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9ZM67.4 24l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z" fill="var(--i-gold-1)" />
    <path d="M25 36V46M55 36V46" stroke="var(--i-wood-3)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M18.6 12H61.4V36.6H18.6Z" fill="var(--i-wax-2)" stroke="var(--i-ink-4)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M40 31.4C34.2 27.4 31.4 24.6 31.4 21.2A4.4 4.4 0 0 1 40 19.4A4.4 4.4 0 0 1 48.6 21.2C48.6 24.6 45.8 27.4 40 31.4Z" fill="var(--i-red-2)" />
    <path className="how-pic__glow" d="M21 14.4H59V34.2H21Z" fill="#fff" opacity=".0" />
    <g className="how-pic__car">
      <path d="M31.4 47.4C31.8 42.4 34.6 40 40 40S48.2 42.4 48.6 47.4Z" fill="var(--i-red-2)" stroke="var(--i-red-4)" strokeWidth="1.3" />
      <path d="M34.4 47C34.8 44 36.4 42.6 40 42.6S45.2 44 45.6 47Z" fill="var(--i-night-1)" />
      <circle cx="37.8" cy="46" r="1.9" fill="var(--i-pumpkin-2)" />
      <circle cx="42.4" cy="46" r="1.9" fill="var(--i-lilac-2)" />
      <path d="M26 50.6C26 47.8 28 46.8 31 46.8H49C52 46.8 54 47.8 54 50.6V53.4C54 54.6 53.2 55.4 52 55.4H28C26.8 55.4 26 54.6 26 53.4Z" fill="var(--i-red-2)" stroke="var(--i-red-4)" strokeWidth="1.3" />
      <circle cx="30" cy="50.8" r="1.5" fill="var(--i-red-1)" />
      <circle cx="50" cy="50.8" r="1.5" fill="var(--i-red-1)" />
      <path d="M26.6 53.2H53.4" stroke="var(--i-metal-2)" strokeWidth="1.7" strokeLinecap="round" />
    </g>
  </svg>
);

export const PICS = Object.freeze({ apple: RecordPic, spotify: RadioPic, youtube: DrivePic });

const choices = (ready) => [
  { key: "apple", name: "Apple Music", line: "whole songs, right on the page, with a membership" },
  { key: "spotify", name: "Spotify", line: ready ? "whole songs through their app, with Premium" : "each song opens in the Spotify app" },
  { key: "youtube", name: "neither one", line: "YouTube plays the whole song, with its picture" },
];

export default function HowSheet() {
  const asking = useAsking();
  const listens = useListens();
  const member = useMember(asking);
  const { partner } = useNames();
  const [picked, setPicked] = useState(null);
  const timer = useRef(0);
  useEffect(() => {
    if (asking) setPicked(null);
    return () => clearTimeout(timer.current);
  }, [asking]);
  const on = picked ?? listens;
  const list = choices(spotifyReady());
  const at = list.findIndex((one) => one.key === on);
  const pick = (key) => {
    if (picked) return;
    haptic("selection");
    setPicked(key);
    // (Long enough to see the heart arrive.)
    timer.current = setTimeout(() => answerHow(key), 280);
  };
  return (
    <EditSheet open={asking} title="how do you listen?" variant="us" onClose={() => answerHow(null)} doneOnly>
      <div className="how">
        <div className="how__list" role="radiogroup" aria-label="how you listen">
          {/* (The first answer: it comes up where it belongs, it doesn't travel there.) */}
          <span key={at < 0 ? "none" : "on"} className="how__here" data-none={at < 0 || undefined} style={{ transform: `translate3d(0, calc(${Math.max(0, at)} * (100% + 8px)), 0)` }} aria-hidden="true">
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M12 19.4C6.6 15.6 4 12.8 4 9.6a4 4 0 0 1 8-1.2 4 4 0 0 1 8 1.2c0 3.2-2.6 6-8 9.8Z" />
            </svg>
          </span>
          {list.map(({ key, name, line }) => {
            const Pic = PICS[key];
            return (
              <button key={key} type="button" role="radio" aria-checked={on === key} className="how__one" onClick={() => pick(key)}>
                <Pic />
                <span>
                  <strong>
                    <i className="song-mark" data-service={key} aria-hidden="true" />
                    {name}
                  </strong>
                  <small>{key === "apple" && listens === "apple" && member === false ? "no membership found on this iPhone" : line}</small>
                </span>
              </button>
            );
          })}
        </div>
        <p className="how__note">{`you can change it on any song. ${partner ?? "your person"}’s phone learns it too, sealed, so the songs you’re given come with the right link`}</p>
      </div>
    </EditSheet>
  );
}
