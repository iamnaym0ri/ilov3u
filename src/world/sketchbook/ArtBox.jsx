// The little sheets of the pencil case (round 11): each stands right above what was tapped, with a small tail to it, and goes as
// soon as one draws: how thick and how strong a tool is, the shapes, the stamps, the papers with the mirror, an idea and a
// fresh page, and every paint with the mixer. Fetched after the canvas is there (Easel.jsx).
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { haptic } from "../../lib/native.js";
import { INKS, PAPERS as NOTE_PAPERS, paintPaper } from "../draw/ink.js";
import { PALETTE, PAPERS, renderPaper } from "../studio/drawingTools.js";
import { SHAPES, STAMPS, formPaths, naturalOf } from "../studio/forms.js";
import { PENS } from "./strokes.js";
import { paintPlane } from "./plane.js";
import { GO, LEAVE, glide, place } from "./glide.js";
import "./artBox.css";

const PaintMixer = lazy(() => import("../studio/PaintMixer.jsx"));
const WIDTH = { tool: 288, shapes: 352, stamps: 304, papers: 344, paints: 344 };
const NAMES = { tool: "how it draws", shapes: "shapes", stamps: "stamps", papers: "the page", paints: "every paint" };

const words = (path) => path.map(([letter, ...at]) => letter + at.map((n) => Math.round(n * 10) / 10).join(" ")).join("");
/** A shape or a stamp, small, as it comes onto the paper. */
function FormArt({ id, fill }) {
  const high = naturalOf(id);
  const [w, h] = high > 1 ? [34 / high, 34] : [34, 34 * high];
  const { filled, lines, wide } = formPaths({ tool: id, points: [[22 - w / 2, 22 - h / 2], [22 + w / 2, 22 + h / 2]], size: 2.600, fill });
  return (
    <svg viewBox="0 0 44 44" className="ez-form" aria-hidden="true">
      {filled.map((some, i) => <path key={i} d={some.map(words).join("")} fillRule="evenodd" className="ez-form__in" />)}
      {lines.length > 0 && <path d={lines.map(words).join("")} className="ez-form__line" strokeWidth={wide} />}
    </svg>
  );
}

/** A canvas that paints itself: `paint(ctx, width, height)`. */
function Little({ paint, on, className }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const sharp = Math.min(window.devicePixelRatio || 1, 2.5);
    Object.assign(node, { width: Math.round(node.clientWidth * sharp), height: Math.round(node.clientHeight * sharp) });
    if (node.width) paint(node.getContext("2d"), node.width, node.height);
  }, on); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

/** One line of it, from the pen itself. */
const wave = Array.from({ length: 34 }, (_, i) => [24 + i * 7.700, 40 - Math.sin(i / 5.200) * 15, 0.35 + 0.3 * Math.sin((i / 33) * Math.PI)]);
function Sample({ kit }) {
  const rubber = kit.tool === "eraser";
  const line = { tool: rubber ? "eraser" : kit.brush, color: kit.color, size: kit.size, opacity: kit.opacity, points: wave, done: true, ...(rubber ? { even: true } : {}) };
  const under = [22, 40, 58].map((y, i) => ({ tool: "crayon", color: "#f0649a", size: 26, opacity: 1, points: wave.map(([x], n) => [x, y + ((n * 7 + i) % 3)]), done: true }));
  return <Little className="ez-sample" on={[kit.brush, rubber, kit.color, kit.size, kit.opacity]} paint={(ctx, w) => paintPlane(ctx, rubber ? [...under, line] : [line], { x: 0, y: 0, w: 300, h: 80 }, w / 300)} />;
}

function Slide({ label, kind, value, least, most, onChange }) {
  // Finer where it's thin.
  const at = Math.sqrt((value - least) / (most - least));
  return (
    <label className="ez-slide" data-kind={kind}>
      <span>{label}</span>
      <input type="range" min="0" max="100" value={Math.round(at * 100)} style={{ "--at": at }} onChange={(event) => onChange(least + (Number(event.target.value) / 100) ** 2 * (most - least))} />
    </label>
  );
}
const RANGE = { pen: [2, 56], pencil: [4, 44], marker: [6, 64], crayon: [6, 72], eraser: [6, 110] };

const Pair = ({ label, value, options, onPick }) => (
  <div className="ez-pair" role="radiogroup" aria-label={label}>
    {options.map(([id, words, art]) => (
      <button key={String(id)} type="button" role="radio" aria-checked={value === id} onClick={() => (onPick(id), haptic("selection"))}>
        {art}
        <span>{words}</span>
      </button>
    ))}
  </div>
);

export default function ArtBox({ open, dock, rich, kit, note, paper, canClear, onKit, onForm, onPaint, onPaper, onFresh, onTell, onClose }) {
  const node = useRef(null);
  const [page, setPage] = useState(null); // what it shows; it stays while it goes
  const [mixing, setMixing] = useState(false);
  const [spot, setSpot] = useState(null);
  const shut = useRef(true);
  useLayoutEffect(() => {
    if (!open) return;
    // Right above what was tapped, inside the screen, its tail to it.
    const from = dock.current?.querySelector(open === "tool" ? '.ez-tool[aria-checked="true"]' : `[data-thing="${open}"]`)?.getBoundingClientRect();
    if (!from) return;
    const width = Math.min(WIDTH[open], innerWidth - 16), middle = from.left + from.width / 2;
    const left = Math.min(innerWidth - 8 - width, Math.max(8, middle - width / 2));
    setSpot({ width, left, bottom: innerHeight - from.top + 5, "--tail": `${Math.round(middle - left)}px`, maxHeight: from.top - 74 });
    setPage(open);
    setMixing(false);
  }, [open, dock]);
  useLayoutEffect(() => {
    if (!page) return;
    const far = { transform: "translateY(10px) scale(.94)", opacity: "0" };
    if (open && shut.current) place(node.current, far);
    shut.current = !open;
    glide(node.current, open ? {} : far, open ? { ms: 260, ease: GO, fade: [90, 0] } : { ms: 130, ease: LEAVE }).then((there) => there && !open && setPage(null));
  }, [open, page]);
  const anyRef = useRef(null);
  const own = (colour) => onKit({ custom: [colour, ...kit.custom.filter((each) => each !== colour)].slice(0, 18) });
  const ownRef = useRef(own);
  ownRef.current = own;
  // A colour from the wheel is one's own once it's chosen, not on the way there.
  useEffect(() => {
    const input = anyRef.current;
    const chosen = () => ![...INKS, ...PALETTE].includes(input.value) && ownRef.current(input.value);
    input?.addEventListener("change", chosen);
    return () => input?.removeEventListener("change", chosen);
  }, [page, mixing]);
  const ideas = useQuery({ queryKey: ["me", "discoveries", "art"], queryFn: () => api("/me/discoveries?kind=art"), enabled: page === "papers" && rich, staleTime: Infinity });
  if (!page || !spot) return null;
  const list = ideas.data?.items ?? [];
  const mine = kit.custom.filter((each) => !INKS.includes(each) && !PALETTE.includes(each));
  const outline = kit.fill === false;
  const filled = <Pair label="outline or filled" value={!outline} options={[[false, "outline"], [true, "filled"]]} onPick={(fill) => onKit({ fill })} />;
  const tool = kit.tool === "eraser" ? "eraser" : kit.brush;
  const nibs = <Pair label="how thick" value={kit.size > 13} options={[[false, "fine", <i key="i" data-nib="0" />], [true, "soft", <i key="i" data-nib="1" />]]} onPick={(soft) => onKit({ size: PENS[soft ? 1 : 0] })} />;
  const thick = tool === "ink" ? nibs : <Slide label="how thick" kind="thick" value={Math.min(RANGE[tool][1], Math.max(RANGE[tool][0], kit.size))} least={RANGE[tool][0]} most={RANGE[tool][1]} onChange={(size) => onKit({ size })} />;
  const blank = (
    <button type="button" className="ez-act" disabled={!canClear} onClick={onFresh}>
      a fresh page
    </button>
  );
  const grid = (forms, label) => (
    <div className="ez-forms" role="radiogroup" aria-label={label} data-of={label}>
      {forms.map((each) => (
        <button key={each.id} type="button" role="radio" aria-checked={kit.tool === each.id} aria-label={each.label} onClick={() => onForm(each.id)}>
          <FormArt id={each.id} fill={!outline} />
        </button>
      ))}
    </div>
  );
  return (
    <section ref={node} className="ez-box" data-page={page} aria-label={NAMES[page]} inert={!open} style={{ ...spot, "--ink": kit.color }}>
      <div className="ez-box__in">
        {page === "tool" && (
          <>
            <Sample kit={kit} />
            {thick}
            {!["ink", "eraser"].includes(tool) && <Slide label="how strong" kind="strong" value={Math.max(0.15, kit.opacity)} least={0.15} most={1} onChange={(opacity) => onKit({ opacity: Math.round(opacity * 100) / 100 })} />}
            {tool === "eraser" && blank}
          </>
        )}
        {page === "shapes" && (
          <>
            {grid(SHAPES, "shapes")}
            <div className="ez-box__row">
              {filled}
              {outline && thick}
            </div>
            <p className="ez-box__word">or draw one, and hold still at the end</p>
          </>
        )}
        {page === "stamps" && (
          <>
            {grid(STAMPS, "stamps")}
            {rich && filled}
          </>
        )}
        {page === "papers" && (
          <>
            {(rich || note) && (
              <div className="ez-papers" role="radiogroup" aria-label="paper" style={{ "--n": rich ? 4 : 5 }}>
                {Object.entries(note ? NOTE_PAPERS : PAPERS).map(([key, { label }]) => (
                  <button key={key} type="button" role="radio" aria-checked={paper === key} onClick={() => onPaper(key)}>
                    <Little on={[key]} paint={(ctx, w, h) => (note ? paintPaper(ctx, key, w * 3, h * 3) : renderPaper(ctx, key, w, h, { x: 0, y: 0, w: 250, h: (250 * h) / w }, 1000))} />
                    <span>{label.toLowerCase()}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="ez-box__row">
              {rich && (
                <button type="button" className="ez-act" aria-pressed={kit.mirror} onClick={() => (onKit({ mirror: !kit.mirror }), haptic("selection"))}>
                  mirror
                </button>
              )}
              {rich && (
                <button type="button" className="ez-act" disabled={!list.length} onClick={() => (onTell(String(list[Math.floor(Math.random() * list.length)].body).toLowerCase(), 5200), onClose())}>
                  an idea
                </button>
              )}
              {blank}
            </div>
          </>
        )}
        {page === "paints" &&
          (mixing ? (
            <Suspense fallback={<p className="ez-box__word">the brush is wet in a moment…</p>}>
              <PaintMixer
                palette={[...INKS, ...PALETTE, ...mine]}
                first={kit.color}
                onUse={(mixed) => {
                  own(mixed);
                  onPaint(mixed);
                  onClose();
                  onTell("your new paint is on the brush ♡");
                }}
              />
            </Suspense>
          ) : (
            <>
              <div className="ez-paints" role="radiogroup" aria-label="paints">
                {[...PALETTE, ...mine].map((each) => (
                  <button key={each} type="button" role="radio" aria-checked={kit.color === each && kit.tool !== "eraser"} aria-label={`paint ${each}`} style={{ "--paint": each }} onClick={() => (onPaint(each), onClose())} />
                ))}
              </div>
              <div className="ez-box__row">
                <label className="ez-act ez-act--any">
                  <i aria-hidden="true" />
                  any colour
                  <input ref={anyRef} type="color" value={kit.color} aria-label="any colour" onChange={(event) => onPaint(event.target.value)} />
                </label>
                <button type="button" className="ez-act" onClick={() => (setMixing(true), haptic("light"))}>
                  mix two
                </button>
              </div>
            </>
          ))}
      </div>
    </section>
  );
}
