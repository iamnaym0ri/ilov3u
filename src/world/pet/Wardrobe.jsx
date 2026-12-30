// What it wears, put together: whole looks to begin with, or its colour, band, tag and a little something each by itself. Everything
// is drawn by the same hand as on the pet (body/collar.js), in the colours chosen so far.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { tagText } from "../../lib/pet.js";
import { BANDS, CHARMS, COLOURS, LOOKS, METALS, TAGS, collarOf, wearOf, wearText } from "../../lib/petWear.js";
import { drawCollar } from "./body/collar.js";

/** One collar, or one part of it (`only`), by itself on a tile. */
export function WearPicture({ wear, tag = "", only, width = 72, tall = 50, scale = 1.75, lift = 12 }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), ctx = el.getContext("2d"), k = scale * dpr, w = 15;
    el.width = Math.round(width * dpr);
    el.height = Math.round(tall * dpr);
    // (A part by itself stands in the middle of its tile; on the pet it hangs a little to the front.)
    const off = only === "tag" ? -w * 0.22 : only === "charm" ? w * 0.44 : 0;
    ctx.setTransform(k, 0, 0, k, (width / 2) * dpr + off * k, lift * dpr);
    const collar = collarOf(wear);
    drawCollar(ctx, { x: 0, y: 0, w, deg: 0, k: 1, swing: 0, pen: 0.9 }, { collar: only === "charm" ? { ...collar, tag: "heart" } : only === "tag" ? { ...collar, style: "plain" } : collar, tag, only, font: getComputedStyle(document.body).fontFamily });
  }, [wear, tag, only, width, tall, scale, lift]);
  return <canvas ref={canvas} className="pt-pic" style={{ width, height: tall }} aria-hidden="true" />;
}

const Tiles = ({ label, all, value, onPick, picture }) => (
  <div className="pt-tiles" role="radiogroup" aria-label={label} data-sheet-no-drag="">
    {all.map(([key, words, short]) => (
      <button key={key} type="button" role="radio" aria-checked={value === key} aria-label={words} className="pt-tile" onClick={() => (haptic("selection"), onPick(key))}>
        {picture(key)}
        {short && <span>{short}</span>}
      </button>
    ))}
  </div>
);
const Dots = ({ label, all, value, onPick, look, small }) => (
  <div className={`pt-dots${small ? " pt-dots--few" : ""}`} role="radiogroup" aria-label={label}>
    {Object.entries(all).map(([key, one]) => (
      <button key={key} type="button" role="radio" aria-checked={value === key} aria-label={one.name} onClick={() => (haptic("selection"), onPick(key))}>
        <i style={look(one)} />
        {small && <span>{one.name}</span>}
      </button>
    ))}
  </div>
);
const THREADS = (one) => ({ background: `radial-gradient(circle at 34% 28%, ${one.light} 0 16%, transparent 17%), linear-gradient(150deg, ${one.band} 55%, ${one.deep} 56%)` });
const SHINE = (one) => ({ background: `linear-gradient(135deg, ${one.face} 0 34%, ${one.light} 35% 48%, ${one.face} 49% 72%, ${one.deep} 73%)` });
const PARTS = [["looks", "looks"], ["band", "band"], ["tag", "tag"], ["charm", "extra"]];
const SHORT = { plain: "simple", hearts: "hearts", braid: "braid", gingham: "gingham", bow: "bow", scarf: "scarf", knit: "knitted", pearls: "pearls", daisies: "daisies", studs: "studs", plate: "plate", bone: "bone", fish: "fish", cloud: "cloud", heart: "heart", star: "star", paw: "paw", flower: "flower", none: "nothing", bell: "bell", key: "key", moon: "moon" };
const listOf = (all) => Object.entries(all).map(([key, words]) => [key, words, SHORT[key]]);

/** `value`: what it wears (petWear.js), `onPick` with the next one. `species` puts a bone or a fish first among the tags. */
export default function Wardrobe({ value, name, species, onPick }) {
  const [part, setPart] = useState("looks");
  const wear = wearOf(value), words = tagText(name) || "hello";
  const pick = (more) => onPick(wearText({ ...wear, ...more }));
  const tags = listOf(TAGS).filter(([key]) => key !== (species === "dog" ? "fish" : "bone"));
  return (
    <div className="pt-wear">
      <Dots label="its colour" all={COLOURS} value={wear.colour} look={THREADS} onPick={(colour) => pick({ colour })} />
      <div className="pt-two pt-two--wide pt-two--four" role="group" aria-label="its collar">
        {PARTS.map(([key, says]) => (
          <button key={key} type="button" aria-pressed={part === key} onClick={() => (haptic("selection"), setPart(key))}>
            {says}
          </button>
        ))}
      </div>
      {part === "looks" && <Tiles label="whole looks" all={LOOKS.map(([text, says]) => [text, says, says])} value={wearText(wear)} onPick={onPick} picture={(text) => <WearPicture wear={text} tag={words} tall={56} scale={1.7} lift={14} />} />}
      {part === "band" && <Tiles label="its band" all={listOf(BANDS)} value={wear.band} onPick={(band) => pick({ band })} picture={(band) => <WearPicture wear={wearText({ ...wear, band })} only="band" tall={48} scale={1.8} lift={19} />} />}
      {part === "tag" && (
        <>
          <Tiles label="its tag" all={tags} value={wear.tag} onPick={(tag) => pick({ tag })} picture={(tag) => <WearPicture wear={wearText({ ...wear, tag })} tag={words} only="tag" tall={48} scale={2.2} lift={3} />} />
          <Dots small label="its metal" all={METALS} value={wear.metal} look={SHINE} onPick={(metal) => pick({ metal })} />
        </>
      )}
      {part === "charm" && <Tiles label="a little extra" all={listOf(CHARMS)} value={wear.charm} onPick={(charm) => pick({ charm })} picture={(charm) => (charm === "none" ? <i className="pt-tile__none" /> : <WearPicture wear={wearText({ ...wear, charm })} only="charm" tall={48} scale={3} lift={8} />)} />}
    </div>
  );
}
