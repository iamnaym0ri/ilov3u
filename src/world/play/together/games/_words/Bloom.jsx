// Little original flowers the two word games share (letter garden's plots and blooms, whisper grid's petals and cards), painted once and
// shown as pictures (bloom-art.jsx); `tone` picks the petals' colour. How large they are, the games' own CSS says.
import { Painted } from "../../../games/_solo/paint.jsx";
import { BloomArt, PetalArt, SproutArt, tones } from "./bloom-art.jsx";

export const PETAL_TONES = ["#f7a8c4", "#c9b6f2", "#ffd98a", "#ffbfa3", "#a9dcc6"];
const FREE = { width: null, height: null, maxWidth: "none" }, BOX = [0, 0, 40, 40];
const nth = (tone) => ((tone % tones) + tones) % tones;

export function Bloom({ tone = 0, className, style }) {
  return <Painted now id={`words:bloom:${nth(tone)}`} box={BOX} width={44} className={className} style={{ ...FREE, ...style }}><BloomArt tone={nth(tone)} /></Painted>;
}

/** A plot's growth: 1 a sprout, 2 a bud, 3+ a small flower. */
export function Growth({ level, tone = 0, className, style }) {
  if (!level) return null;
  if (level >= 3) return <Bloom tone={tone} className={className} style={style} />;
  const bud = level >= 2;
  return <Painted now id={bud ? `words:bud:${nth(tone)}` : "words:sprout"} box={BOX} width={48} className={className} style={{ ...FREE, ...style }}><SproutArt bud={bud} tone={nth(tone)} /></Painted>;
}

/** A single petal (whisper grid counts its turns in these). */
export function Petal({ tone = 0, className, style }) {
  return <Painted now id={`words:petal:${nth(tone)}`} box={[0, 0, 20, 32]} width={24} className={className} style={{ ...FREE, ...style }}><PetalArt tone={nth(tone)} /></Painted>;
}
