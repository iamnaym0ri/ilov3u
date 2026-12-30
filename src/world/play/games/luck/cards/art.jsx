// The lilac deck and the room it's played in, as the page shows them. The drawings are in print.js (the cards) and table.js (the room).
import { memo } from "react";
import { Painted, Still, usePicture } from "../../_solo/paint.jsx";
import { CARD, cardBack, cardFace } from "./print.js";
import { TABLE, place, table, wall } from "./table.js";

const night = () => document.documentElement.dataset.scheme === "dark";
const FREE = { width: undefined, height: undefined };
const WIDE = 158; // px a card is painted for
const nameOf = (card) => `lilac-${card.suit}${card.rank}:${night()}`;

/** Its picture is painted before it's thrown: one card ahead. */
export const useNext = (card) => usePicture(card ? nameOf(card) : null, card ? { svg: cardFace(card, night()) } : null, CARD, card ? WIDE : 0);

export const CardFace = memo(function CardFace({ card }) {
  return (
    <div className="lilac-card lilac-card--face" data-suit={card.suit}>
      <Painted now id={nameOf(card)} box={CARD} width={WIDE} className="lilac-card__print" style={FREE}>
        {{ svg: cardFace(card, night()) }}
      </Painted>
      <b className="lilac-card__corner" data-two={card.rank > 9 || undefined}>{card.rank}</b>
      <b className="lilac-card__corner lilac-card__corner--end" data-two={card.rank > 9 || undefined}>{card.rank}</b>
    </div>
  );
});

export const CardBack = memo(function CardBack() {
  return (
    <div className="lilac-card lilac-card--back" aria-hidden="true">
      <Painted now id="lilac-back" box={CARD} width={WIDE} className="lilac-card__print" style={FREE}>
        {{ svg: cardBack() }}
      </Painted>
    </div>
  );
});

/** The wall behind the table: striped paper, two little pictures, a lamp's light from above left. */
export const Room = memo(function Room() {
  return (
    <div className="cards-room" aria-hidden="true">
      <Still id={`cards-wall:${night()}`} box={[0, 0, 414, 420]} width={414} style={FREE}>
        {{ svg: wall(night()) }}
      </Still>
    </div>
  );
});
/** The table with its carved edge, and its felt down to where one sits. */
export const Table = memo(function Table() {
  return (
    <div className="cards-cloth" aria-hidden="true">
      <Still id={`cards-table:${night()}`} box={TABLE} width={414} style={FREE}>
        {{ svg: table(night()) }}
      </Still>
    </div>
  );
});
export const Spot = memo(function Spot() {
  return (
    <Painted id={`cards-spot:${night()}`} box={CARD} width={WIDE} className="cards-spot" style={FREE}>
      {{ svg: place(night()) }}
    </Painted>
  );
});

const HEART = "M12 21S3 14.8 3 8.6A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 9 2.2C21 14.8 12 21 12 21Z";
/** A heart sewn onto the felt; it's filled with satin when it counts. */
export const Sewn = ({ lit, gold, big }) => (
  <svg viewBox="0 0 24 24" data-lit={lit || undefined} data-big={big || undefined}>
    <path className="cards-sewn__under" d={HEART} transform="translate(.4 1.2)" />
    <path className="cards-sewn" d={HEART} fill={lit ? (gold ? "url(#cards-gold)" : "url(#cards-red)") : gold ? "url(#cards-red)" : undefined} />
    <path className="cards-sewn__stitch" d="M12 18.7S5 13.7 5 8.8A2.9 2.9 0 0 1 10.7 7.7L12 9.3 13.3 7.7A2.9 2.9 0 0 1 19 8.8C19 13.7 12 18.7 12 18.7Z" />
    {(lit || gold) && <path className="cards-sewn__shine" d="M5.3 9C5.1 6.5 6.9 5.3 8.7 5.6" />}
  </svg>
);
export const Threads = () => (
  <svg className="cards-threads" width="0" height="0" aria-hidden="true">
    <defs>
      <radialGradient id="cards-red" cx=".34" cy=".24" r=".86"><stop offset="0" stopColor="#ffb3bf" /><stop offset=".42" stopColor="#ee4863" /><stop offset="1" stopColor="#b01d40" /></radialGradient>
      <radialGradient id="cards-gold" cx=".34" cy=".24" r=".86"><stop offset="0" stopColor="#fffbe0" /><stop offset=".42" stopColor="#f8cd58" /><stop offset="1" stopColor="#c1801c" /></radialGradient>
    </defs>
  </svg>
);
