// "what's new", act by act (round 10). Each comes on once, plays two to four seconds and then stands still; a tap plays it again.
// What stands here is how an act ends: news.css only says where each thing comes from, so with little motion the end is all there is.
import { Painted } from "../../play/games/_solo/paint.jsx";
import { DrawnIcon } from "../drawn/icons.jsx";
import { Bird, Lamp, LampGlow } from "../drawn/pieces.jsx";
import { LILAC, RUBY } from "../drawn/workshop.jsx";
import { BACK, BOX as DECK, BackArt, DeckArt } from "../../play/ask/deckArt.jsx";
import { BOX as CASE, BoxArt } from "../../play/ask/boxArt.jsx";
import { Drawn } from "../../first/whats.jsx";
import * as art from "./art.jsx";

/** One thing on the stage (340 x 270): `x` `y` its corner, `w` its width; `move` how it comes on, `late` when (ms), `long` how long. */
function Bit({ is: Art, name, box, x, y, w, move, late = 0, long, from, children, ...rest }) {
  return (
    <span className={`set-bit${move ? ` set-bit--${move}` : ""}`} style={{ left: x, top: y, transformOrigin: from, animationDelay: `${late}ms`, animationDuration: long ? `${long}ms` : undefined }}>
      <Painted id={`set:new:${name}:${JSON.stringify(rest)}`} box={box} width={w}>
        <Art {...rest} />
      </Painted>
      {children}
    </span>
  );
}
const Cloth = (props) => <Bit box={art.CLOTH} x={0} y={0} w={340} {...props} />;

// ---- the box opens, three cards come out of it, and one turns over
const Card = ({ set, x, y, w, turn = 0, fromX, late, children }) => (
  <span className="set-bit set-bit--deal" style={{ left: x, top: y, "--set-x": `${fromX}px`, animationDelay: `${late}ms` }}>
    <span className="set-lean" style={{ transform: `rotate(${turn}deg)` }}>
      <span className={children ? "set-bit--under" : undefined}>
        <Painted id={`set:new:back:${set}`} box={BACK} width={w}>
          <BackArt set={set} />
        </Painted>
      </span>
      {children}
    </span>
  </span>
);
const Questions = () => (
  <>
    <Cloth is={art.StripedCloth} name="stripes" />
    <Bit is={BoxArt} name="case" part="lid" box={CASE} x={82} y={86} w={176} move="lid" late={860} from="50% 41.300%" />
    <Bit is={BoxArt} name="case" part="well" box={CASE} x={82} y={86} w={176} />
    <Bit is={BoxArt} name="case" part="cards" box={CASE} x={82} y={86} w={176} move="rise" late={1120} />
    <Bit is={BoxArt} name="case" part="front" box={CASE} x={82} y={86} w={176} />
    <Bit is={BoxArt} name="case" part="shut" box={CASE} x={82} y={86} w={176} move="unlid" late={680} from="50% 44%" />
    <Card set="us" x={56} y={148} w={66} turn={-11} fromX={74} late={1520} />
    <Card set="wr" x={218} y={148} w={66} turn={11} fromX={-74} late={1660} />
    <Card set="ml" x={122} y={109} w={96} fromX={0} late={1800}>
      <span className="set-bit--over">
        <Painted id="set:new:question" box={art.CARD} width={96}>
          <art.CardPaper />
        </Painted>
        <span className="set-question">
          <Painted id="set:new:rosette" box={DECK} width={23}>
            <DeckArt set="ml" />
          </Painted>
          <small>who’s most likely to</small>
          <b>say sorry first?</b>
        </span>
        <span className="set-bit--beat">
          <Painted id="set:new:two" box={art.TWO} width={29}>
            <art.TwoHalves />
          </Painted>
        </span>
      </span>
    </Card>
  </>
);

// ---- two taps on a message, and it has a heart; and there's more where that came from
const KNACKS = [
  { of: "turn", x: 51, y: 158 },
  { of: "thumbs", x: 97, y: 169 },
  { of: "wait", x: 194, y: 169 },
  { of: "half", x: 240, y: 158 },
];
const LittleThings = () => (
  <>
    <Cloth is={art.QuietCloth} name="quiet" />
    <Bit is={art.Says} name="says" box={art.SAYS} x={75} y={70} w={190} move="stand" late={150} from="50% 96%">
      <b className="set-message">i made us soup</b>
    </Bit>
    <Bit is={art.Love} name="love" box={art.LOVE} x={221} y={133} w={40} move="given" late={1680} />
    {KNACKS.map(({ of, x, y }, i) => (
      <Bit key={of} is={art.Knack} name="knack" box={art.KNACK} x={x} y={y} w={50} move="stand" late={2150 + i * 130}>
        <span className="set-knack">
          <Painted id={`set:new:knack:${of}`} box={[0, 0, 56, 45]} width={34}>
            <Drawn of={of} />
          </Painted>
        </span>
      </Bit>
    ))}
    <Bit is={art.Hand} name="hand" box={art.HAND} x={188} y={124} w={54} move="twice" late={700} />
  </>
);

// ---- a rose opens: three rings of petals round its heart, the outer ones first
const RINGS = [
  { ring: 0, count: 5, k: 0.74, turn: 36, late: 760 },
  { ring: 1, count: 5, k: 0.58, turn: 0, late: 1060 },
  { ring: 2, count: 4, k: 0.42, turn: 20, late: 1360 },
];
const Rose = ({ x, y }) => (
  <span className="set-bit set-bit--ride set-rose" style={{ left: x, top: y }}>
    {RINGS.map(({ ring, count, k, turn, late }) =>
      Array.from({ length: count }, (_, i) => (
        <span key={`${ring}${i}`} className="set-petal" style={{ left: -40 * k, top: -62 * k, width: 80 * k, height: 70 * k, transform: `rotate(${turn + (i * 360) / count}deg)` }}>
          <span className="set-bit--bloom" style={{ animationDelay: `${late + ((i * 5) % count) * 55}ms` }}>
            <Painted id={`set:new:petal:${ring}`} box={art.PETAL} width={80 * k}>
              <art.Petal ring={ring} />
            </Painted>
          </span>
        </span>
      )),
    )}
    <span className="set-petal" style={{ left: -14, top: -14, width: 28, height: 28 }}>
      <Painted id="set:new:bud" box={art.BUD} width={28}>
        <art.Bud />
      </Painted>
    </span>
  </span>
);
const Flowers = () => (
  <>
    <Cloth is={art.GardenCloth} name="garden" />
    <Bit is={art.Tulip} name="tulip" box={art.TULIP} x={80} y={100} w={52} move="grow" late={260} />
    <Bit is={art.Daisy} name="daisy" box={art.DAISY} x={210} y={108} w={62} move="grow" late={420} />
    <Bit is={art.Stem} name="stem" box={art.STEM} x={141} y={120} w={58} move="grow" />
    <Rose x={170} y={123} />
    <Bit is={art.FlowerBox} name="box" box={art.BOX} x={65} y={188} w={210} />
  </>
);

// ---- three things to wear, one after the other
const Wardrobe = () => (
  <>
    <Cloth is={art.DressingCloth} name="dressing" />
    <Bit is={art.Rail} name="rail" box={art.RAIL} x={222} y={110} w={84} move="roll" />
    <Bit is={art.DressForm} name="form" box={art.FORM} x={128} y={80} w={84} />
    <Bit is={art.Dress} name="dress" which={0} box={art.DRESS} x={102} y={88} w={136} move="worn" late={300} />
    <Bit is={art.Dress} name="dress" which={1} box={art.DRESS} x={102} y={88} w={136} move="worn2" late={1250} />
    <Bit is={art.Dress} name="dress" which={2} box={art.DRESS} x={102} y={88} w={136} move="wear" late={2250} />
  </>
);

// ---- a book opens, and places stand up in it
const Places = () => (
  <>
    <Cloth is={art.EveningCloth} name="evening" />
    <Bit is={art.Lights} name="lights" box={art.LIGHTS} x={45} y={62} w={250} move="drop" late={1500} />
    <Bit is={art.Book} name="book" box={art.BOOK} x={60} y={196} w={220} move="unfold" />
    <Bit is={art.Hills} name="hills" box={art.HILLS} x={68} y={102} w={204} move="stand" late={560} />
    <Bit is={art.Tower} name="tower" box={art.TOWER} x={90} y={120} w={50} move="stand" late={820} />
    <Bit is={art.Tent} name="tent" box={art.TENT} x={192} y={146} w={70} move="stand" late={980} />
    <Bit is={art.Boat} name="boat" box={art.BOAT} x={146} y={172} w={42} move="sail" late={1250} />
    <Bit is={art.Sea} name="sea" box={art.SEA} x={75} y={197} w={190} move="stand" late={1100} />
  </>
);

// ---- it answers: the first time somebody's finger comes, after that it's yours
const HEARTS = [
  [120, 84, 20, 0],
  [206, 92, 16, 110],
  [150, 66, 14, 200],
];
const Pet = ({ round }) => {
  const now = round ? 0 : 1050;
  return (
    <>
      <Cloth is={art.RoomCloth} name="room" />
      <Bit is={art.Tail} name="tail" box={art.TAIL} x={186} y={160} w={62} move="wag" late={now} from="20% 88%" />
      <Bit is={art.Body} name="body" box={art.BODY} x={114} y={146} w={100} move="purr" late={now} from="50% 96%" />
      <Bit is={art.Face} name="face" box={art.FACE} x={112} y={84} w={104} move="nod" late={now} from="50% 84%">
        <span className="set-glad" style={{ animationDelay: `${now}ms` }}>
          <Painted id="set:new:glad" box={art.FACE} width={104}>
            <art.Face glad />
          </Painted>
        </span>
      </Bit>
      {HEARTS.map(([x, y, w, late]) => (
        <Bit key={x} is={art.Love} name="love" box={art.LOVE} x={x - w / 2} y={y} w={w} move="love" late={now + late} />
      ))}
      {!round && <Bit is={art.Hand} name="hand" box={art.HAND} x={182} y={92} w={54} move="hand" late={150} />}
    </>
  );
};

// ---- two taps on the floor, and it comes running
const Called = () => (
  <>
    <Cloth is={art.RoomCloth} name="room" />
    <span className="set-bit set-bit--deal" style={{ left: 0, top: 0, width: 340, height: 270, "--set-x": "190px", animationDelay: "1500ms", animationDuration: "620ms" }}>
      <Bit is={art.Tail} name="tail" box={art.TAIL} x={186} y={160} w={62} move="wag" late={2100} from="20% 88%" />
      <Bit is={art.Body} name="body" box={art.BODY} x={114} y={146} w={100} />
      <Bit is={art.Face} name="face" box={art.FACE} x={112} y={84} w={104} move="nod" late={2100} from="50% 84%">
        <span className="set-glad" style={{ animationDelay: "2100ms" }}>
          <Painted id="set:new:glad" box={art.FACE} width={104}>
            <art.Face glad />
          </Painted>
        </span>
      </Bit>
    </span>
    <Bit is={art.Love} name="love" box={art.LOVE} x={92} y={104} w={26} move="given" late={2450} />
    <Bit is={art.Hand} name="hand" box={art.HAND} x={62} y={176} w={54} move="twice" late={300} />
  </>
);

// ---- the seven places of the look around, one after the other
const PLACES = [["turn", 45, 150], ["wait", 82, 106], ["make", 128, 78], ["card", 180, 70], ["thumbs", 228, 92], ["button", 244, 138], ["call", 212, 178]];
const Around = () => (
  <>
    <Cloth is={art.QuietCloth} name="quiet" />
    {PLACES.map(([of, x, y], i) => (
      <Bit key={of} is={art.Knack} name="knack" box={art.KNACK} x={x} y={y} w={50} move="stand" late={350 + i * 230}>
        <span className="set-knack">
          <Painted id={`set:new:knack:${of}`} box={[0, 0, 56, 45]} width={34}>
            <Drawn of={of} />
          </Painted>
        </span>
      </Bit>
    ))}
    <Bit is={art.Hand} name="hand" box={art.HAND} x={232} y={196} w={54} move="hand" late={2100} />
  </>
);

// ---- this chest: its drawers come open one by one
const DRAWERS = [
  { y: 115, icons: ["bell", "look"] },
  { y: 153.500, icons: ["key", "heart"] },
  { y: 192, icons: ["brush", "calendar"] },
];
const Chest = () => (
  <>
    <Cloth is={art.HallCloth} name="hall" />
    <Bit is={art.ChestBody} name="chest" box={art.CHEST} x={95} y={100} w={150} />
    <Bit is={PerchedBird} name="perched" who={0} box={BIRD} x={122} y={80} w={36} move="hop" late={1700} />
    <Bit is={PerchedBird} name="perched" who={1} box={BIRD} x={178} y={80} w={36} move="hop" late={1850} />
    {DRAWERS.map(({ y, icons }, i) => (
      <span key={y}>
        {icons.map((name, k) => (
          <span key={name} className="set-bit set-bit--peep" style={{ left: 113 + k * 82, top: y + 1, animationDelay: `${380 + i * 420 + k * 90}ms` }}>
            <DrawnIcon name={name} size={32} />
          </span>
        ))}
        <span className="set-bit set-bit--pull" style={{ left: 108.500, top: y + 15, animationDelay: `${250 + i * 420}ms` }}>
          <Painted id={`set:new:front:${i}`} box={art.FRONT} width={123}>
            <art.DrawerFront name={i} />
          </Painted>
        </span>
      </span>
    ))}
  </>
);

// ---- it gets dark outside, and somebody puts the lamp on
const Evening = () => (
  <>
    <Cloth is={art.DayCloth} name="day" />
    <Cloth is={art.DayCloth} name="day" night move="dusk" late={700} long={1300} />
    <Bit is={LampGlow} name="glow" box={[-26, -30, 188, 176]} x={188} y={62} w={120} move="light" late={2100} />
    <Bit is={art.Table} name="table" box={art.TABLE} x={196} y={172} w={100} />
    <Bit is={Lamp} name="lamp" box={[0, 0, 128, 146]} x={205} y={83} w={82} />
    <Bit is={Lamp} name="lamp" lit box={[0, 0, 128, 146]} x={205} y={83} w={82} move="light" late={2050} />
  </>
);

const BIRD = [-24, -29, 42, 32];
const PerchedBird = ({ who }) => (who ? <g transform="translate(-6 0) scale(-1 1)"><Bird c={LILAC} id="l" glad /></g> : <Bird c={RUBY} id="r" />);
/** The two who made it all bow at the end, in front of the curtain. */
export const Bows = () => (
  <>
    {[0, 1].map((who) => (
      <span key={who} className="set-bows__one" data-who={who}>
        <Painted id={`set:new:bow:${who}`} box={BIRD} width={104}>
          <PerchedBird who={who} />
        </Painted>
      </span>
    ))}
  </>
);

/**
 * The news, newest first, six at most, only what everybody has (`needs`: what this phone must have for it). Whoever ships a new round
 * changes this list and NEWS_ROUND (seen.js): then the dot on settings' row is there again until it was opened once.
 */
export const NEWS = [
  { key: "called", title: "it comes when you call", words: "tap twice where nothing else is, and your pet comes running. it’s the same one on both your phones.", Scene: Called, needs: "pet" },
  { key: "questions", title: "so many more questions", words: "nearly 4,000 cards now. one you’ve both answered doesn’t come back.", Scene: Questions, needs: "ask" },
  { key: "around", title: "a look around, with things to try", words: "seven little windows, and nothing you do in them is sent. it’s further down, in “ilov3u”.", Scene: Around },
  { key: "little", title: "little things nobody tells you", words: "tap twice on a message: a heart. there’s more in “what’s what”, further down.", Scene: LittleThings },
  { key: "flowers", title: "flowers that look like flowers", words: "petals, veins and all. send one, and look closely.", Scene: Flowers },
  { key: "wardrobe", title: "a whole new wardrobe", words: "dresses, coats, something for the stars. the paper doll won’t know what to pick.", Scene: Wardrobe },
  { key: "places", title: "games that feel like places", words: "every one has a little world of its own now, not only a board.", Scene: Places },
  { key: "pet", title: "a pet that answers", words: "touch it, and it answers that very moment. go on, try it here.", Scene: Pet, needs: "pet" },
  { key: "chest", title: "settings to look around in", words: "every drawer is where it was. it’s only nicer to open now.", Scene: Chest },
  { key: "evening", title: "light or dark", words: "pick one, or let it follow your phone. it’s in “how it looks”.", Scene: Evening },
];
