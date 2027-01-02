// What it wears, put together: whole looks hang on a rail to begin with, or its band, its tag and a little extra each by itself, in
// the colour and the metal chosen so far. Whatever is taken from the rail it wears at once (PetStage.jsx shows it).
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { tagText } from "../../lib/pet.js";
import { BANDS, CHARMS, COLOURS, LOOKS, METALS, TAGS, collarOf, wearOf, wearText } from "../../lib/petWear.js";
import { drawCollar } from "./body/collar.js";
import Rail from "./home/Rail.jsx";
import "./home/home.css";

/** Its collar by itself, lying on a row. */
export function WearPicture({ wear, tag = "", only, width = 72, tall = 50, scale = 1.75, lift = 12, close = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), ctx = el.getContext("2d"), k = scale * dpr, w = 15;
    el.width = Math.round(width * dpr);
    el.height = Math.round(tall * dpr);
    // (A part by itself stands in the middle of its tile; on the pet it hangs a little to the front.)
    const off = only === "tag" ? -w * 0.22 : only === "charm" ? w * 0.46 : 0;
    ctx.setTransform(k, 0, 0, k, (width / 2) * dpr + off * k, lift * dpr);
    const collar = collarOf(wear);
    drawCollar(ctx, { x: 0, y: 0, w, deg: 0, k: 1, swing: 0, pen: 0.9 }, { collar: only === "charm" ? { ...collar, tag: "heart" } : only === "tag" ? { ...collar, style: "plain" } : collar, tag, only, close, font: getComputedStyle(document.body).fontFamily });
  }, [wear, tag, only, width, tall, scale, lift, close]);
  return <canvas ref={canvas} className="pt-pic" style={{ width, height: tall }} aria-hidden="true" />;
}

/** A reel of it: thread, ribbon, leather, whatever its band is made of. */
const Reel = ({ one }) => (
  <svg viewBox="0 0 34 38" width="34" height="38" aria-hidden="true" focusable="false">
    <path d="M7 9.500h20v19H7Z" fill={one.band} stroke="#46152a" strokeWidth="2" />
    <path d="M8 22.500h18v5H8Z" fill={one.deep} opacity=".55" />
    <path d="M8 13.200c5 1.300 13 1.300 18 0M8 16.800c5 1.300 13 1.300 18 0M8 20.400c5 1.300 13 1.300 18 0M8 24c5 1.300 13 1.300 18 0" fill="none" stroke={one.deep} strokeWidth="1" opacity=".75" />
    <path d="M10 11.700v14" stroke={one.light} strokeWidth="2.400" strokeLinecap="round" opacity=".8" />
    <path d="M6 4h22c1.400 0 2.300.9 2.300 2.200v1.600c0 1.300-.9 2.200-2.300 2.200H6c-1.400 0-2.300-.9-2.300-2.200V6.200C3.700 4.900 4.600 4 6 4ZM6 28h22c1.400 0 2.300.9 2.300 2.200v1.600c0 1.300-.9 2.200-2.300 2.200H6c-1.400 0-2.300-.9-2.300-2.200v-1.600C3.700 28.900 4.600 28 6 28Z" fill="var(--pt-wood, #d9a173)" stroke="#46152a" strokeWidth="2" />
    <path d="M7 5.800h12M7 29.800h12" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity=".55" />
  </svg>
);
const ROWS = [Object.entries(COLOURS).slice(0, 6), Object.entries(COLOURS).slice(6)];
const Reels = ({ value, onPick }) => (
  <div className="ph-reels" role="radiogroup" aria-label="its colour">
    {ROWS.map((row) => (
      <div key={row[0][0]} className="ph-reels__row">
        {row.map(([key, one]) => (
          <button key={key} type="button" role="radio" aria-checked={value === key} aria-label={one.name} onClick={() => (haptic("selection"), onPick(key))}>
            <Reel one={one} />
          </button>
        ))}
      </div>
    ))}
  </div>
);

const PARTS = [["looks", "looks"], ["band", "band"], ["tag", "tag"], ["charm", "extra"]];
const SHORT = { plain: "leather", hearts: "hearts", braid: "braid", gingham: "gingham", bow: "bow", scarf: "scarf", knit: "knitted", pearls: "pearls", daisies: "daisies", studs: "studs", plate: "plate", bone: "bone", fish: "fish", cloud: "cloud", heart: "heart", star: "star", paw: "paw", flower: "flower", none: "nothing", bell: "bell", key: "key", moon: "moon" };

/** `value`: what it wears (petWear.js), `onPick` with the next one. `species` puts a bone or a fish first among the tags. */
export default function Wardrobe({ value, name, species, onPick }) {
  const [part, setPart] = useState("looks");
  const wear = wearOf(value), words = tagText(name) || "hello", now = wearText(wear);
  const pick = (more) => onPick(wearText({ ...wear, ...more }));
  const all = (key, list, not) => Object.entries(list).filter(([one]) => one !== not).map(([one, says]) => [one, says, SHORT[one], wearText({ ...wear, [key]: one })]);
  const rails = {
    looks: () => ({ label: "whole looks", what: "collar", value: now, all: LOOKS.map(([text, says]) => [text, says, says, text]), onPick }),
    band: () => ({ label: "its band", what: "band", value: wear.band, all: all("band", BANDS), onPick: (band) => pick({ band }) }),
    tag: () => ({ label: "its tag", what: "tag", value: wear.tag, all: all("tag", TAGS, species === "dog" ? "fish" : "bone"), onPick: (tag) => pick({ tag }) }),
    charm: () => ({ label: "a little extra", what: "charm", value: wear.charm, all: all("charm", CHARMS), onPick: (charm) => pick({ charm }) }),
  };
  return (
    <div className="ph-wear">
      <Rail key={part} {...rails[part]()} tag={words} name={tagText(name)} />
      <div className="pt-two pt-two--wide pt-two--four" role="group" aria-label="its collar">
        {PARTS.map(([key, says]) => (
          <button key={key} type="button" aria-pressed={part === key} onClick={() => (haptic("selection"), setPart(key))}>
            {says}
          </button>
        ))}
      </div>
      {part === "tag" ? (
        <div className="ph-metals" role="radiogroup" aria-label="its metal">
          {Object.entries(METALS).map(([key, one]) => (
            <button key={key} type="button" role="radio" aria-checked={wear.metal === key} onClick={() => (haptic("selection"), pick({ metal: key }))}>
              <WearPicture wear={wearText({ ...wear, metal: key })} tag={words} only="tag" width={78} tall={50} scale={2.300} lift={10} close />
              <span>{one.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <Reels value={wear.colour} onPick={(colour) => pick({ colour })} />
      )}
    </div>
  );
}
