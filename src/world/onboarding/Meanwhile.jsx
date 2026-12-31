// While they wait: small things to do on the waiting screens (PairHome's bench, "almost there"), none of them needed.
// All of it is either on their card, which goes across sealed when the two of them are in (lib/account.js
// shareCardInSpace), or stays on this phone (lib/firstWords.js). Nothing here asks the server anything.
import { lazy, Suspense, useState } from "react";
import { BirthdayFields } from "../../shared/edit/BirthdayFields.jsx";
import { birthdayOf } from "../../../shared/birthday.js";
import { readCard, saveCard } from "../../lib/account.js";
import { FIRST_WORDS_MAX, firstWords, keepFirstWords } from "../../lib/firstWords.js";
import { haptic } from "../../lib/native.js";
import { NameStep, Screen } from "./AccountGate.jsx";
import { goingBack, tellStage } from "./journey/journey.js";
import { Go, Heart, putKeyboardAway } from "./journey/ui.jsx";
import "./meanwhile.css";
import { pointOut } from "../../shared/missing/missing.js";

const LittleOne = lazy(() => import("./LittleOne.jsx"));
const CritterSheet = lazy(() => import("../me/us/CritterSheet.jsx"));

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const birthdayIn = (card) => (card?.birthday ? { month: Number(card.birthday.slice(0, 2)), day: Number(card.birthday.slice(3, 5)) } : null);

/** Their card with something more on it, kept on this phone. */
function keepOnCard(patch) {
  const now = readCard() ?? {};
  return saveCard({ ...now, ...patch, skipName: !(patch.name ?? now.name) });
}

/**
 * `step`: the screen someone went to from here, or null; the waiting screen shows `tiles` otherwise.
 * `onCard`: their card changed.
 */
export function useMeanwhile({ onCard } = {}) {
  const [doing, setDoing] = useState(null);
  const [card, setCard] = useState(() => readCard());
  const [words, setWords] = useState(() => firstWords());
  const back = () => {
    goingBack();
    setDoing(null);
  };
  const took = (next) => {
    setCard(next);
    onCard?.(next);
  };
  const born = birthdayIn(card);

  const step =
    doing === "you" ? (
      <NameStep
        initial={card}
        from={card?.name ? "picture" : "name"}
        onBack={back}
        onDone={(next) => {
          took(next);
          setDoing(null);
        }}
      />
    ) : doing === "birthday" ? (
      <BirthdayStep
        born={born}
        onBack={back}
        onDone={(birthday) => {
          took(keepOnCard({ birthday }));
          setDoing(null);
        }}
      />
    ) : doing === "words" ? (
      <WordsStep
        words={words}
        onBack={back}
        onWords={(next) => setWords(keepFirstWords(next))}
        onDone={() => setDoing(null)}
      />
    ) : null;

  const go = (to) => {
    haptic("light");
    setDoing(to);
  };
  const tiles = (
    <section className="fr-meanwhile" aria-label="while you wait">
      <h2 className="fr-meanwhile__title">while you wait</h2>
      <div className="fr-meanwhile__row">
        {!(card?.name && card?.picture) && (
          <Tile label={card?.name ? "a picture" : "your name"} says={card?.name ? "add a picture of you" : "your name and a picture"} onClick={() => go("you")}>
            <Polaroid />
          </Tile>
        )}
        <Tile label="little one" says="choose the little one who walks for you" done={Boolean(card?.critter)} onClick={() => go("critter")}>
          <Suspense fallback={null}>
            <LittleOne name={card?.critter} />
          </Suspense>
        </Tile>
        <Tile label="birthday" says={born ? `your birthday, ${born.day} ${MONTHS[born.month - 1]}. change it` : "say when your birthday is"} done={Boolean(born)} onClick={() => go("birthday")}>
          <Calendar born={born} />
        </Tile>
        <Tile label="say hi" says={words ? "your first words, ready. change them" : "write what you will say first"} done={Boolean(words)} onClick={() => go("words")}>
          <Bubble words={words} />
        </Tile>
      </div>
      {doing === "critter" && (
        <Suspense fallback={null}>
          <CritterSheet open card={card} partner={null} partnerName="your person" onKeep={(patch) => took(keepOnCard(patch))} onClose={() => setDoing(null)} />
        </Suspense>
      )}
    </section>
  );
  return { step, tiles };
}

function Tile({ label, says, done = false, onClick, children }) {
  return (
    <button type="button" className={done ? "fr-tile is-done" : "fr-tile"} aria-label={says} onClick={onClick}>
      <span className="fr-tile__art" aria-hidden="true">
        {children}
      </span>
      <span className="fr-tile__name">{label}</span>
      {done && (
        <i className="fr-tile__done" aria-hidden="true">
          <Heart />
        </i>
      )}
    </button>
  );
}

// ---------- the drawings on them ----------
const edge = { stroke: "var(--mat-paper-line, #805d6d)", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
const Polaroid = () => (
  <svg viewBox="0 0 56 56" focusable="false">
    <g transform="rotate(-5 28 28)">
      <rect x="11" y="6" width="34" height="42" rx="4" fill="var(--mat-paper, #fffcf8)" {...edge} />
      <rect x="15.500" y="10.500" width="25" height="25" rx="2.500" fill="#cfe3ee" />
      <circle cx="28" cy="20.500" r="5" fill="#fffcf8" />
      <path d="M18.500 35.500c0-6 4.200-9 9.500-9s9.500 3 9.500 9Z" fill="#fffcf8" />
      <path d="M22 41.500h12" fill="none" {...edge} opacity=".5" />
    </g>
  </svg>
);
const Calendar = ({ born }) => (
  <svg viewBox="0 0 56 56" focusable="false">
    <rect x="9" y="11" width="38" height="37" rx="7" fill="var(--mat-paper, #fffcf8)" {...edge} />
    <path d="M9 23v-5a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7v5Z" fill="var(--mat-ruby, #be2e4d)" {...edge} />
    <path d="M19 7v8M37 7v8" fill="none" {...edge} strokeWidth="3" />
    {born ? (
      <>
        <text x="28" y="20.500" textAnchor="middle" className="fr-cal__month">
          {MONTHS[born.month - 1].slice(0, 3)}
        </text>
        <text x="28" y="42" textAnchor="middle" className="fr-cal__day">
          {born.day}
        </text>
      </>
    ) : (
      <path d="M28 42.500c-5.200-3.600-7.600-6-7.600-8.800a3.900 3.900 0 0 1 7.600-1.300 3.900 3.900 0 0 1 7.600 1.300c0 2.800-2.400 5.200-7.600 8.800Z" fill="var(--mat-ruby, #be2e4d)" opacity=".85" />
    )}
  </svg>
);
const Bubble = ({ words }) => (
  <svg viewBox="0 0 56 56" focusable="false">
    <path d="M17 9h22a10 10 0 0 1 10 10v9a10 10 0 0 1-10 10H26l-9.500 8.500c-.9.800-2 .200-2-1V37.700A10 10 0 0 1 7 28v-9A10 10 0 0 1 17 9Z" fill="var(--mat-paper, #fffcf8)" {...edge} />
    {words ? (
      <path d="M17 19.500h22M17 27h14" fill="none" {...edge} strokeWidth="2.600" stroke="var(--mat-ruby, #be2e4d)" />
    ) : (
      <g className="fr-bubble__dots" fill="var(--mat-ruby, #be2e4d)">
        <circle cx="19.500" cy="23.500" r="2.800" />
        <circle cx="28" cy="23.500" r="2.800" />
        <circle cx="36.500" cy="23.500" r="2.800" />
      </g>
    )}
  </svg>
);

// ---------- the two small screens of its own ----------
function BirthdayStep({ born, onDone, onBack }) {
  const [month, setMonth] = useState(born?.month ?? "");
  const [day, setDay] = useState(born?.day ?? "");
  const turn = (m, d) => {
    haptic("selection");
    tellStage("day", { month: m ? MONTHS[m - 1] : "", day: d });
  };
  return (
    <Screen
      key="birthday"
      act="birthday"
      detail={{ words: { month: month ? MONTHS[month - 1] : "your day", day: day ? String(day) : "" } }}
      corner={false}
      at={4}
      title="and when’s your [birthday]?"
      how="pop"
      line="just the month and the day. it’s sealed like your name, and ilov3u remembers it for you both."
      onBack={onBack}
      foot={
        <Go
          onClick={() => {
            const field = (label) => () => document.querySelector(`.birthday-fields [aria-label="${label}"]`);
            if (!pointOut([!month && { at: field("Month"), say: "the month" }, !day && { at: field("Day"), say: "the day" }], { so: "it’s remembered" })) onDone(birthdayOf(month, day));
          }}
        >
          keep it
        </Go>
      }
    >
      <div className="jy-field">
        <span className="jy-field__label" id="onboard-birthday">
          your birthday
        </span>
        <BirthdayFields
          labelledBy="onboard-birthday"
          month={month}
          day={day}
          onMonth={(m) => {
            setMonth(m);
            turn(m, day);
          }}
          onDay={(d) => {
            setDay(d);
            turn(month, d);
          }}
          className="app-signin__field"
        />
      </div>
    </Screen>
  );
}

/** Kept as they are typed: their space may open in the middle of a word. */
function WordsStep({ words: kept, onWords, onDone, onBack }) {
  const [words, setWords] = useState(kept);
  return (
    <Screen
      key="words"
      act="letter"
      detail={{}}
      corner={false}
      at={4}
      title="what will you [say first]?"
      how="ink"
      line="it waits on this phone, in your chat. once you’re both here, you send it."
      onBack={onBack}
      foot={
        <Go type="submit" form="onboard-words">
          keep it
        </Go>
      }
    >
      <form
        id="onboard-words"
        className="jy-field"
        onSubmit={(event) => {
          event.preventDefault();
          if (pointOut([!words.trim() && { at: () => document.getElementById("onboard-first-words"), say: "your first words" }], { so: "they wait for your person" })) return;
          putKeyboardAway();
          onDone();
        }}
      >
        <label className="sr-only" htmlFor="onboard-first-words">
          your first words
        </label>
        <textarea id="onboard-first-words" className="app-signin__field fr-words" rows={3} maxLength={FIRST_WORDS_MAX} placeholder="hi, you" value={words} onFocus={() => tellStage("focus")} onChange={(event) => (setWords(event.target.value), onWords(event.target.value))} />
      </form>
    </Screen>
  );
}
