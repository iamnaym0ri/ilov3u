// Small things every screen of the question game shares: the two people, the heart in two halves (this person's lavender on the left,
// the other's red on the right, as on the daily question), a deck's drawing, the marks on buttons.
import { useMemo } from "react";
import { useCard, useNames, usePartnerCard } from "../../../lib/account.js";
import { Photo } from "../../me/us/Photo.jsx";
import { Painted } from "../games/_solo/paint.jsx";
import { BACK, BOX as ART_BOX, BackArt, DeckArt } from "./deckArt.jsx";

const firstOf = (name) => String(name).split(" ")[0];
/** The two: `me` is called "you"; `them` by their name, `short` its first word. */
export function useTwo() {
  const own = useCard();
  const card = usePartnerCard().data;
  const { partner } = useNames();
  return useMemo(() => {
    const name = !partner || partner === "your partner" ? "your person" : partner;
    const text = (picture) => (typeof picture === "string" ? picture : null);
    return {
      me: { name: "you", initial: own?.name ?? "you", picture: text(own?.picture), ring: own?.ring },
      them: { name, short: name === "your person" ? name : firstOf(name), initial: name, picture: text(card?.picture), ring: card?.ring },
    };
  }, [own, card, partner]);
}
export const Who = ({ one, size, flip = false, ring = true }) => <Photo picture={one.picture} name={one.initial} ring={ring ? one.ring : undefined} size={size} flip={flip} />;

/** Who said it: their face and their name. */
export const By = ({ who, two, says = "" }) => <span className="qa-by" data-who={who}><Who one={two[who]} size={26} ring={false} /><span>{who === "me" ? "you" : two.them.short}</span>{says}</span>;

// ---------------------------------------------------------------- the heart in two halves
const LEFT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C23.200 40.500 4.500 29.200 4.500 15.800A10.200 10.200 0 0 1 24 11.500Z";
const RIGHT = "M24 11.500C30.500 19 17.500 27.500 24 40.500C24.800 40.500 43.500 29.200 43.500 15.800A10.200 10.200 0 0 0 24 11.500Z";
/** One half. `on`: filled; else only its place, dashed. */
export const Half = ({ whose, on = true }) => (
  <svg className="qa-half" data-whose={whose} data-on={on || undefined} viewBox="0 0 48 46" aria-hidden="true" focusable="false">
    <path d={whose === "me" ? LEFT : RIGHT} />
    {on && <path className="qa-half__shine" d={whose === "me" ? "M9.600 15.600A5.400 5.400 0 0 1 13.400 10.600" : "M29.800 11.400A5.600 5.600 0 0 1 35.400 10.300"} />}
  </svg>
);

// ---------------------------------------------------------------- pictures
/** A deck's drawing alone. */
export const Art = ({ set, width, className = "" }) => <Painted id={`qa-art-${set}`} box={ART_BOX} width={width} className={className} now><DeckArt set={set} /></Painted>;
/** The back of its cards. */
export const Back = ({ set, width, dark, tall = BACK[3], className = "" }) => <Painted id={`qa-back-${set}-${tall}-${dark ? "d" : "l"}`} box={[0, 0, BACK[2], tall]} width={width} className={className} now><BackArt set={set} dark={dark} tall={tall} /></Painted>;

// ---------------------------------------------------------------- marks
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.3, strokeLinecap: "round", strokeLinejoin: "round" };
const Mark = ({ size = 20, children, ...more }) => <svg className="qa-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...line} {...more}>{children}</svg>;
export const Heart = ({ size = 22 }) => <Mark size={size}><path d="M12 20.200S3.200 15 3.200 8.900A4.800 4.800 0 0 1 12 6.300a4.800 4.800 0 0 1 8.800 2.600c0 6.100-8.800 11.300-8.800 11.300Z" /></Mark>;
/** A box with a heart over it: into our memories. */
export const Keep = ({ size = 22 }) => <Mark size={size}><path d="M4.200 12.500v5.700a2 2 0 0 0 2 2h11.600a2 2 0 0 0 2-2v-5.700" /><path className="qa-mark__heart" d="M12 15.200S6.600 12 6.600 8.100A3 3 0 0 1 12 6.400a3 3 0 0 1 5.400 1.700c0 3.900-5.400 7.100-5.400 7.100Z" /></Mark>;
export const Close = () => <Mark size={22}><path d="M6 6l12 12M18 6 6 18" /></Mark>;
export const Before = () => <Mark size={18}><path d="M14.500 5.500 8 12l6.500 6.500" /></Mark>;
export const Go = ({ size = 16 }) => <Mark size={size} strokeWidth="2.600"><path d="M9 5.500 15.500 12 9 18.500" /></Mark>;
/** Two speech bubbles: out loud. */
export const Talk = ({ size = 26 }) => <Mark size={size} strokeWidth="2"><path d="M3.500 6.500a2.500 2.500 0 0 1 2.500-2.500h6.500A2.500 2.500 0 0 1 15 6.500v3A2.500 2.500 0 0 1 12.500 12H8l-3 2.500V12a2 2 0 0 1-1.500-2Z" /><path d="M18 9h.3a2.200 2.200 0 0 1 2.200 2.200V14a2.200 2.200 0 0 1-1.500 2.100v2.700L16 16.300h-3.700A2.200 2.200 0 0 1 10.200 15" /></Mark>;
/** Somebody is thinking: three dots that take turns. */
export const Dots = () => <span className="qa-dots" aria-hidden="true"><i /><i /><i /></span>;
