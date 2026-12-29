// The two of them in a solo game: whose little one is whose, and both bests side by side.
import { memo } from "react";
import { readCard, usePartnerCard } from "../../../../lib/account.js";
import { Critter, critterOf } from "../../../me/us/critters.jsx";
import "../../../me/us/critters.css";
import { usePlayState } from "../../playState.js";

/** { me: { critter }, them: { critter, name } }; `name` is null until their card is here. */
export function useUs() {
  const partner = usePartnerCard().data ?? null;
  const own = readCard();
  return {
    me: { critter: critterOf(own, partner), name: own?.name ?? null },
    them: { critter: critterOf(partner, own, "bunny", "cat"), name: partner?.name ?? null },
  };
}

/** My best and theirs in one game, as the server keeps them (theirs is null until they have one). */
export function useBests(game, local = 0) {
  const progress = usePlayState().data?.progress;
  const number = (value) => (typeof value === "number" && value > 0 ? value : null);
  return { mine: Math.max(local ?? 0, number(progress?.me?.[game]?.best) ?? 0) || null, theirs: number(progress?.partner?.[game]?.best) };
}

/** One of the two little ones. `who`: "me" | "them". */
export const Little = memo(function Little({ who = "them", size = 60, ...pose }) {
  const us = useUs();
  return <Critter name={us[who].critter} size={size} {...pose} />;
});

/**
 * Both bests, each beside its own little one: no words needed. Nothing at all until somebody has one,
 * and theirs only once there is one.
 */
export function Bests({ game, local = 0, say = (n) => n, only = false }) {
  const us = useUs();
  const { mine, theirs } = useBests(game, local);
  // `only`: the number itself is already on the screen, so mine is worth saying only beside theirs.
  if ((!mine || only) && !theirs) return null;
  const label = [mine && `your best: ${say(mine)}`, theirs && `${us.them.name ?? "your partner"}: ${say(theirs)}`].filter(Boolean).join(", ");
  return (
    <span className="solo-bests" role="img" aria-label={label}>
      {mine && (
        <span className="solo-best">
          <Critter name={us.me.critter} size={26} sit still />
          <b>{mine}</b>
        </span>
      )}
      {theirs && (
        <span className="solo-best">
          <Critter name={us.them.critter} size={26} sit still flip />
          <b>{theirs}</b>
        </span>
      )}
    </span>
  );
}
