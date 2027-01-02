// The box's own page (/world/play?ask=1, round 14): what waits, the mix and the seven decks, the evening side by side ("out loud"),
// and below them everything the two have both answered, to be read again.
import { useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { useAnswered, useAsk, useAskLook, useHeartAsk } from "../../../lib/useAsk.js";
import { useAppBack } from "../../../shared/AppFrame.jsx";
import { useNight, useWide } from "../../sketchbook/art.jsx";
import { Painted } from "../games/_solo/paint.jsx";
import { BOX, BoxArt } from "./boxArt.jsx";
import { ALL_KEYS, DECKS, toned } from "./sets.js";
import { Art, Back, Heart, Keep, Talk, Who, useTwo } from "./parts.jsx";
import { Look, Small } from "./Kept.jsx";
import { useKeep } from "./useKeep.js";
import "./ask.css";
import "./page.css";

const ALOUD = "ilov3u-ask-aloud"; // this phone only, until it's switched off again

const counted = (n) => (n > 999 ? n.toLocaleString("en-GB") : n);

/** One deck: its cards' back on a stack as thick as what's left of it. A card sticks out of it when one waits for this person. */
function Deck({ set, state, dark, width, onPlay, aloud }) {
  const { all, left, waiting } = state, done = left === 0;
  const thick = done ? 0 : left > 250 ? 4 : left > 100 ? 3 : left > 20 ? 2 : 1;
  const name = DECKS[set].name;
  return (
    <button type="button" className="qa-pack" data-set={set} data-done={done || undefined} style={{ ...toned(set), "--thick": thick }} onClick={() => onPlay(set)} aria-label={`${name}, ${DECKS[set].says}. ${done ? "all answered" : `${left} left`}${waiting && !aloud ? `, ${waiting} waiting for you` : ""}`}>
      <span className="qa-pack__stack" aria-hidden="true">
        {waiting > 0 && !aloud && <u />}
        {Array.from({ length: thick }, (_, i) => <i key={i} style={{ "--k": thick - i }} />)}
        <Back set={set} dark={dark} width={width} />
      </span>
      <span className="qa-pack__name" aria-hidden="true">{name}</span>
      {set === "pc" && <small className="qa-pack__says" aria-hidden="true">{DECKS[set].says}</small>}
      <small aria-hidden="true">{done ? "all answered" : left < all ? `${counted(left)} left` : `${counted(left)} cards`}</small>
    </button>
  );
}

export default function AskPage({ onPlay, covered = false }) {
  const back = useAppBack("/world/play"), two = useTwo(), dark = useNight();
  const state = useAsk(), them = two.them.short;
  const [aloud, setAloud] = useState(() => { try { return localStorage.getItem(ALOUD) === "1"; } catch { return false; } });
  const body = useRef(null), wide = useWide(body);
  const pack = Math.max(0, Math.floor((wide - 2 * 14 - 4) / 3));
  useAskLook();
  const play = (set) => (haptic("light"), onPlay(set, aloud && !["waiting", "news"].includes(set)));
  const turn = () => {
    const to = !aloud;
    setAloud(to);
    haptic("selection");
    try { to ? localStorage.setItem(ALOUD, "1") : localStorage.removeItem(ALOUD); } catch { /* (only for now, then) */ }
  };
  useLayoutEffect(() => {
    const root = document.getElementById("root");
    root?.classList.add("qa-page-cloth");
    return () => root?.classList.remove("qa-page-cloth");
  }, []);
  const { waiting, theirTurn, news, beyond } = state;
  return (
    <div className="app-screen qa-page" inert={covered || undefined}>
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={back}>play</button>
        <h1 className="app-section__title">questions</h1>
      </header>
      <div className="app-section__body" ref={body}>
        {(news.length > 0 || waiting > 0 || theirTurn > 0 || beyond > 0) && (
          <div className="qa-waits">
            {news.length > 0 && <button type="button" className="qa-slip" onClick={() => play("news")}><Who one={two.them} size={34} ring={false} /><span className="qa-slip__says"><b>{them} answered too</b><small>{news.length === 1 ? "one card to turn over" : `${news.length} cards to turn over`}</small></span><i className="qa-pill">see</i></button>}
            {!news.length && waiting > 0 && <button type="button" className="qa-slip" onClick={() => play("waiting")}><Who one={two.them} size={34} ring={false} /><span className="qa-slip__says"><b>{them} answered {waiting === 1 ? "a card" : `${waiting} cards`}</b><small>{waiting === 1 ? "yours turns it over" : "yours turn them over"}</small></span><i className="qa-pill">answer</i></button>}
            {theirTurn > 0 && !news.length && !waiting && <p className="qa-waits__theirs">{theirTurn === 1 ? "one of your answers waits" : `${theirTurn} of your answers wait`} for {them}</p>}
            {beyond > 0 && <p className="qa-waits__theirs">{them} has answered some of the newest cards. they come with the next update of your app</p>}
          </div>
        )}
        <div className="qa-packs">
          {wide > 0 && state.ready && (
            <>
              <button type="button" className="qa-mix" onClick={() => play("mix")} aria-label={`${DECKS.mix.name}, ${DECKS.mix.says}`}>
                <Painted id={`qa-box-${dark ? "d" : "l"}`} box={BOX} width={Math.round(pack * 1.66)} now><BoxArt dark={dark} /></Painted>
                <span className="qa-pack__name" aria-hidden="true">{DECKS.mix.name}</span>
                <small aria-hidden="true">{DECKS.mix.says}</small>
              </button>
              {ALL_KEYS.filter((set) => state.sets[set]).map((set) => <Deck key={set} set={set} state={state.sets[set]} dark={dark} width={pack} onPlay={play} aloud={aloud} />)}
            </>
          )}
        </div>
        <button type="button" className="qa-aloud" role="switch" aria-checked={aloud} onClick={turn}>
          <Talk />
          <span><b>out loud</b><small>for an evening side by side: one phone, no typing. read the card, talk, next</small></span>
          <i aria-hidden="true" />
        </button>
        <LookBack two={two} state={state} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- what you both said
function LookBack({ two, state }) {
  const [set, setSet] = useState("all"), [open, setOpen] = useState(null);
  const { cards, whole, more } = useAnswered(set);
  const heart = useHeartAsk(), keep = useKeep();
  const chips = ALL_KEYS.filter((one) => state.sets[one]?.both > 0);
  const now = open && (cards.find((card) => card.key === open.key) ?? open);
  return (
    <section className="qa-look" aria-labelledby="qa-look-title">
      <h2 id="qa-look-title">what you both said</h2>
      {!state.ready ? null : chips.length === 0 ? (
        <p className="qa-look__none">once you’ve both answered a card, it lies here with both answers, to read again any time.</p>
      ) : (
        <>
          {chips.length > 1 && (
            <div className="qa-chips" role="radiogroup" aria-label="which deck">
              {["all", ...chips].map((one) => (
                <button key={one} type="button" role="radio" aria-checked={set === one} style={one === "all" ? undefined : toned(one)} aria-label={one === "all" ? "all of them" : DECKS[one].name} onClick={() => (haptic("selection"), setSet(one))}>
                  {one === "all" ? "all" : <><Art set={one} width={26} />{set === one && <span>{DECKS[one].name}</span>}</>}
                </button>
              ))}
            </div>
          )}
          <ul className="qa-list" aria-label={`${whole} both answered`}>
            {cards.map((card) => <li key={card.key}><Small card={card} two={two} onOpen={setOpen} /></li>)}
          </ul>
          {more && <button type="button" className="qa-more" onClick={more}>more of them</button>}
        </>
      )}
      {now && (
        <Look card={now} two={two} onClose={() => setOpen(null)}>
          <button type="button" className="qa-round qa-round--heart" aria-pressed={Boolean(now.theirs?.hearted)} aria-label={`heart ${two.them.short}’s answer`} onClick={() => (haptic("light"), heart.mutate({ card: now, on: !now.theirs?.hearted }))}><Heart /></button>
          <button type="button" className="qa-round qa-round--keep" aria-pressed={now.kept} aria-label={now.kept ? "kept in our memories. take it out again" : "keep it in our memories"} onClick={() => keep(now, !now.kept)}><Keep />{now.kept ? "kept" : "keep"}</button>
        </Look>
      )}
    </section>
  );
}
