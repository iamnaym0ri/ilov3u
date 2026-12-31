import { Fragment, memo, useRef } from "react";
import { Marks, Tag, WaxHalf } from "../Envelope.jsx";
import { WaxMark, useArtId } from "../stationery.jsx";
import { BOX } from "./kit.jsx";
import { layersOf, marksOn, nameOf } from "./lying.jsx";
import { BOXES } from "./lyingBoxes.js";
import { coloursOf, envelopeOf, known, usePrepared, useScheme } from "./paint.js";
import { deep } from "./play.js";
import "./envelopes.css";

// An envelope as the app shows it, from the drawn parts (notes.jsx, letters.jsx): closed in the list, open in the list with its
// letter standing in it, and in layers of its own while it opens (EnvelopeScene.jsx). `look` (Envelope.jsx lookOf): what of the two
// of them is on it: "for you" in the writer's hand, the stamp, stickers, and on a letter the wax and its tag.

const views = new Map(); // (the same for every envelope of a paper)
const viewOf = (kind, paper, which) => {
  const key = `${kind}-${paper}-${which}`;
  if (!views.has(key)) views.set(key, layersOf(kind, paper, which));
  return views.get(key);
};
/** An envelope lying still (lying.jsx says how): finished pictures, and between them what the two of them wrote and stuck on it. */
function Still({ kind, paper, which, look, outside = false, reaction = null }) {
  const { env, marks, layers, lies } = viewOf(kind, paper, which);
  const id = useArtId();
  const night = useScheme() === "dark" ? "-dark" : "";
  return layers.map((layer, i) => {
    const last = layer.at(-1), name = nameOf(kind, paper, which, i), box = BOXES[name];
    return (
      <Fragment key={last.name}>
        {box && <image href={`/envelopes/${name}${night}.webp`} x={box[0]} y={box[1]} width={box[2]} height={box[3]} preserveAspectRatio="none" />}
        {marks[last.name] && (
          <g {...lies(last)}>
            <Marks env={env} look={look} id={`${id}-${last.name}`} what={marks[last.name]} outside={outside} reaction={reaction} />
          </g>
        )}
      </Fragment>
    );
  });
}

/** One closed envelope lying in the list, with its seal if it's a letter's. `open`: it can be opened, so its parts are made ready. */
export const EnvelopeShut = memo(function EnvelopeShut({ kind, paper, look, open = true, className = "" }) {
  const ref = useRef(null);
  const made = envelopeOf(kind, paper);
  usePrepared(kind, paper, ref, open);
  const seal = made.env.seal ?? [100, 97];
  const { className: colours, ...data } = coloursOf(kind, paper);
  return (
    <svg ref={ref} className={`nv-art ${colours} ${className}`.trim()} {...data} viewBox={BOX} aria-hidden="true" focusable="false">
      <Still kind={kind} paper={known(kind, paper)} which="shut" look={look} outside />
      {kind === "letter" && (
        <>
          {look.topic && <Tag topic={look.topic} seal={seal} />}
          <g transform={`translate(${seal[0]} ${seal[1]})`}>
            <WaxMark seal={look.seal} initial={look.initial} pair={look.pair?.split("|") ?? null} />
          </g>
        </>
      )}
    </svg>
  );
}, (a, b) => a.kind === b.kind && a.paper === b.paper && a.open === b.open && a.className === b.className && sameLook(a.look, b.look));
const sameLook = (a, b) => Object.keys({ ...a, ...b }).every((key) => a?.[key] === b?.[key] || (key === "stickers" && JSON.stringify(a?.[key]) === JSON.stringify(b?.[key])));

/** An opened envelope, what of it lies behind its letter (`front` false) or before it. It has opened, so everything is where its act left it. */
export const EnvelopeOpen = ({ kind, paper, look, front = false, reaction = null }) => <Still kind={kind} paper={known(kind, paper)} which={front ? "front" : "back"} look={look} reaction={reaction} />;

// ---------- in layers ----------

const pc = (n, of) => `${((n / of) * 100).toFixed(3)}%`;
/**
 * Every part a layer of its own, to be moved (EnvelopeScene.jsx finds them by `data-part`). `pictures` (paint.js): the parts painted;
 * without them the drawings themselves.
 */
export function EnvelopeLayers({ made, look, pictures, sealed, outside, reaction = null }) {
  const id = useArtId();
  const { env, parts } = made;
  const marks = marksOn(env);
  const seal = env.seal ?? [100, 97];
  const pair = look.pair?.split("|") ?? null;
  return (
    <>
      {parts.map(({ name, Part, z, pivot }) => {
        const marked = look.kind === "letter" && marks[name];
        const picture = pictures?.[name];
        const [x, y, w, h] = picture?.box ?? [];
        const lies = picture && { left: pc(x, 200), top: pc(y, 150), width: pc(w, 200), height: pc(h, 150) };
        if (picture && !marked) return <img key={name} className="nv-part" data-part={name} src={picture.url} alt="" draggable="false" style={{ zIndex: deep(z), ...lies, transformOrigin: `${pc(pivot[0] - x, w)} ${pc(pivot[1] - y, h)}` }} />;
        return (
          <div key={name} className="nv-part nv-part--whole" data-part={name} style={{ zIndex: deep(z), transformOrigin: `${pc(pivot[0], 200)} ${pc(pivot[1], 150)}` }}>
            {picture ? <img src={picture.url} alt="" draggable="false" style={lies} /> : <svg viewBox={BOX}><Part id={`${id}-${name}`} /></svg>}
            {marked && (
              <svg viewBox={BOX}>
                <Marks env={env} look={look} id={`${id}-${name}`} what={marked} outside={outside} reaction={reaction} />
              </svg>
            )}
          </div>
        );
      })}
      {sealed && look.topic && (
        <div className="nv-part nv-part--whole" data-part="tag" style={{ zIndex: deep(6), transformOrigin: `${pc(seal[0] + 14, 200)} ${pc(seal[1] + 6, 150)}` }}>
          <svg viewBox={BOX}>
            <Tag topic={look.topic} seal={seal} />
          </svg>
        </div>
      )}
      {sealed &&
        ["half-a", "half-b", "wax"].map((name) => (
          <svg key={name} className="nv-part nv-part--wax" data-part={name} viewBox="-30 -30 60 60" style={{ left: pc(seal[0] - 30, 200), top: pc(seal[1] - 30, 150), width: pc(60, 200), height: pc(60, 150) }}>
            <WaxHalf half={name} id={`${id}-${name}`}>
              <WaxMark seal={look.seal} initial={look.initial} pair={pair} />
            </WaxHalf>
          </svg>
        ))}
    </>
  );
}
