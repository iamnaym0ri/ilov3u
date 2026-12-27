// The score between them, at the top of play (round 2; it was a number on the profile). A thread runs
// from one to the other with a knot that sits nearer whoever has won more: a very friendly tug of war.
// Counted on this phone from each finished match's outcome (together/gameTotals.js).
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { readCard, usePartnerCard } from "../../lib/account.js";
import { useStats } from "../../lib/days.js";
import { keptCurrent, staleAfter } from "../../lib/firstFrame.js";
import { haptic } from "../../lib/native.js";
import { phoneZone } from "../../../shared/timeZone.js";
import Roll from "../../shared/Roll.jsx";
import { Seg } from "../mail/soft.jsx";
import { Photo } from "../me/us/Photo.jsx";
import NameTag from "../me/us/rings/NameTag.jsx";
import { ringOf } from "../me/us/rings/list.js";
import { gameTotals } from "./together/gameTotals.js";
import "../me/us/us.css";
import "./PlayScore.css";

const SPANS = [["thisWeek", "this week"], ["allTime", "ever"]];

/** From -1 (all theirs) to 1 (all mine), and never quite to the end. */
export const pull = ({ mine, theirs }) => (mine + theirs ? ((mine - theirs) / (mine + theirs)) * Math.min(1, 0.4 + (mine + theirs) / 40) : 0);

/** One of the two: their picture in its ring, and under it their name in their own hand. */
const Side = ({ card, name, flip = false }) => (
  <span className="score__side">
    <Photo picture={card?.picture} name={name} ring={card?.ring} size={52} flip={flip && Boolean(ringOf(card?.ring)?.faces)} together />
    <span className="score__name">{card?.nameLook ? <NameTag name={name} look={card.nameLook} size={20} width={74} quiet short /> : name}</span>
  </span>
);

export default function PlayScore() {
  const results = useQuery({ queryKey: ["me", "duo-results"], queryFn: () => api("/me/duo/results"), staleTime: staleAfter(60_000), refetchOnWindowFocus: () => !keptCurrent() });
  const weekStart = useStats().data?.weekStart;
  const partner = usePartnerCard().data ?? null;
  const [span, setSpan] = useState("allTime");
  if (!results.data) return null;
  const all = gameTotals(results.data.results, results.data.me, { weekStart, zone: phoneZone() });
  if (!all.allTime.played) return null;
  const me = readCard();
  const score = all[span];
  const name = partner?.name ?? "your person";
  const lead = score.mine === score.theirs ? "it’s even" : score.mine > score.theirs ? "you’re ahead" : `${name} is ahead`;
  const line = [score.played ? `${score.played} ${score.played === 1 ? "game" : "games"}` : "none yet", score.together ? `${score.together} won together` : null, score.draws ? `${score.draws} ${score.draws === 1 ? "draw" : "draws"}` : null].filter(Boolean).join(", ");
  return (
    <section className="score" aria-label={`the score, ${span === "allTime" ? "ever" : "this week"}: you ${score.mine}, ${name} ${score.theirs}. ${line}.`}>
      <div className="score__row" aria-hidden="true">
        <Side card={me} name={me?.name ?? "you"} />
        <b className="score__number"><Roll value={score.mine} rise="score-mine" /></b>
        <span className="score__rope" style={{ "--p": pull(score) }}>
          <svg viewBox="0 0 120 40" preserveAspectRatio="none"><path d="M0 14C30 26 90 26 120 14" vectorEffect="non-scaling-stroke" /></svg>
          <span className="score__knot">
            <svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 20.5S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5Z" /></svg>
          </span>
        </span>
        <b className="score__number"><Roll value={score.theirs} rise="score-theirs" /></b>
        <Side card={partner} name={name} flip />
      </div>
      <p className="score__words" aria-hidden="true">
        <b>{score.played ? lead : "nothing finished yet"}</b>
        <span>{line}</span>
      </p>
      <Seg className="score__span" label="which games" value={span} options={SPANS} onChange={(key) => (haptic("light"), setSpan(key))} />
    </section>
  );
}
