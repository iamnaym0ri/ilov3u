import { cardSymbols, common } from "../../../../../../shared/duo/one-in-common.js";
import { At, Finger, Scene } from "../../demo.jsx";
import Card from "./Card.jsx";
import { cardLayout } from "./layout.js";
import "./common.css";

// One in common on its start page: two real cards, the one picture they share, and whoever taps it
// first takes the card.
const SEED = 5;
const PAIRS = [
  [3, 21],
  [21, 40],
];
const S = 150;
const X = [82, 238];
const place = (card, symbol, side) => {
  const spot = cardLayout(SEED, card).find((slot) => cardSymbols(SEED, card)[slot.pick] === symbol);
  return { x: X[side] + (spot.x / 100 - 0.5) * S, y: 120 + (spot.y / 100 - 0.5) * S };
};

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const [mine, middle] = PAIRS[0];
  const shared = common(SEED, mine, middle);
  return (
    <Scene beats={[1700, 520, 260, 1500, 560, 1200, 420]} rest={3}>
      {(beat) => {
        const found = beat >= 2;
        const taken = beat >= 4;
        const cardFor = (id, owner) => <Card card={{ id, symbols: cardSymbols(SEED, id) }} seed={SEED} owner={owner} glow={found && !(taken && owner) ? shared : null} glowBy={found ? me : undefined} />;
        return (
          <>
            <At x={X[1]} y={120} w={S} className="oic-show" o={taken ? 1 : 0} ms={300}>
              <Card card={null} />
            </At>
            <At x={X[0]} y={120} w={S} className="oic-show" o={taken ? 0 : 1} s={taken ? 0.94 : 1}>
              {cardFor(mine, me)}
            </At>
            <At x={taken ? X[0] : X[1]} y={120} w={S} className="oic-show" ms={560} ease="var(--move)">
              {cardFor(middle, taken ? me : undefined)}
            </At>
            <Finger {...(beat && beat < 4 ? { ...place(middle, shared, 1), o: 1 } : { x: 250, y: 260, o: 0 })} down={beat === 2} />
          </>
        );
      }}
    </Scene>
  );
}
