// The last card of the look around where plus exists (loaded only behind PLUS_ON). "free": what's theirs for good and what plus adds, side
// by side, as long as each other; staying with free is as large a button as the other one (Tour.jsx). "paid": everything is theirs, and
// how one uses it on an ordinary tuesday. Every line is true today (owner/FREE-AND-PLUS.md); no price is ever written here.
import { clockText } from "../../../shared/phoneUnits.js";
import { PlusMark } from "../plus/gate.jsx";
import "./plusEnd.css";

const FREE = ["the chat, photos and voice, with no limit", "every game and all the questions", "your pet, your road, the widgets", "notes and letters, as many as you like", "a shrine each, a candle every day", "1 gb for photos and videos"];
const PLUS = ["love you, kiss, miss you, and signals you draw yourselves", "every note, paper and seal", "29 frames, 35 backdrops, 32 gifts", "12 chat worlds, or your own photo", "every ring, every little one", "20 gb for photos and videos"];
const at = (h, m) => clockText(Date.UTC(2026, 0, 6, h, m), { timeZone: "UTC" }); // (as their phone writes the time)
const TUESDAY = (name) => [
  [at(7, 40), `a kiss before ${name} is up. hold the heart in the chat`],
  [at(12, 30), "a sticker you drew on the bus, into the chat"],
  [at(18, 10), "a new frame on their shrine, for no reason at all"],
  [at(22, 50), "one question card each, and the lights go out"],
];
const TICK = <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.200 6.400 4.900 9 9.800 3.300" /></svg>;
const HEART = <svg viewBox="-7 -6 14 13" aria-hidden="true" focusable="false"><path d="M0 5.400C-4.400 2.300-6 .5-6-2A3.300 3.300 0 0 1 0-3.600 3.300 3.300 0 0 1 6-2C6 .5 4.400 2.300 0 5.400Z" /></svg>;

export default function PlusEnd({ plus, name }) {
  if (plus === "paid")
    return (
      <ol className="tr-day" aria-label="an ordinary tuesday">
        {TUESDAY(name).map(([time, words]) => (
          <li key={time}>
            <b>{time}</b>
            <span>{words}</span>
          </li>
        ))}
      </ol>
    );
  return (
    <>
      <div className="tr-two">
        <section aria-label="free">
          <h3>free, for good</h3>
          <ul>{FREE.map((words) => <li key={words}>{TICK}{words}</li>)}</ul>
        </section>
        <section aria-label="plus" data-plus="">
          <h3>plus adds <PlusMark /></h3>
          <ul>{PLUS.map((words) => <li key={words}>{HEART}{words}</li>)}</ul>
        </section>
      </div>
      <p className="tr-two__both">one of you pays, you both have it.</p>
    </>
  );
}
