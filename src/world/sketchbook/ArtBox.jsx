// What's under "more" on the canvas (round 3): on a page of our book the other brushes, the shapes, the papers, every
// paint and the mixer; on a love note its papers; on their phone which screen. One drawer, above the pencils.
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { haptic } from "../../lib/native.js";
import { INKS, PAPERS as NOTE_PAPERS } from "../draw/ink.js";
import { BRUSHES, PALETTE, PAPERS, SHAPES, isShape } from "../studio/drawingTools.js";
import ToolMark from "../studio/ToolMark.jsx";
import { PENS } from "./strokes.js";
import { GO, LEAVE, glide, place } from "./glide.js";
import "./artBox.css";

const PaintMixer = lazy(() => import("../studio/PaintMixer.jsx"));
const lower = (text) => String(text).toLowerCase();

function Choice({ on, label, onClick, children, ...more }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="artbox__choice" onClick={onClick} {...more}>
      {children}
      <span>{label}</span>
    </button>
  );
}
const PaperMark = ({ fill, kind, mark = "#dcc4cf" }) => <i className="artbox__paper" data-kind={kind} style={{ "--paper": fill, "--mark": mark }} aria-hidden="true" />;

export default function ArtBox({ open, rich, onPhone, note, kit, on, paper, canClear, onKit, onPaint, onOn, onPaper, onFresh, onTell, onClose }) {
  const node = useRef(null);
  const veil = useRef(null);
  const [page, setPage] = useState(null); // what the drawer shows; it stays while the drawer shuts
  const [mixing, setMixing] = useState(false);
  const shut = useRef(true);
  useEffect(() => {
    if (open) {
      setPage(open);
      setMixing(false);
    }
  }, [open]);
  useEffect(() => {
    if (!page) return;
    if (open && shut.current) place(node.current, { transform: "translateY(24px)", opacity: "0" });
    shut.current = !open;
    glide(node.current, open ? {} : { transform: "translateY(18px)", opacity: "0" }, open ? { ms: 320, ease: GO } : { ms: 160, ease: LEAVE }).then((there) => there && !open && setPage(null));
    glide(veil.current, { opacity: open ? "1" : "0" }, { ms: 180, ease: "linear" });
  }, [open, page]);
  const ideas = useQuery({ queryKey: ["me", "discoveries", "art"], queryFn: () => api("/me/discoveries?kind=art"), enabled: page === "all" && rich, staleTime: Infinity });
  if (!page) return null;
  const list = ideas.data?.items ?? [];
  const paints = [...new Set([...INKS, ...PALETTE, ...kit.custom])];
  const set = (change) => {
    onKit(change);
    onClose();
  };
  return (
    <>
      <button ref={veil} type="button" className="artbox__veil" style={{ opacity: 0 }} aria-label="close" tabIndex={-1} data-open={open ? "" : undefined} onClick={onClose} />
      <section ref={node} className="artbox" aria-label="more to draw with" inert={!open}>
        {page === "paints" && rich ? (
          mixing ? (
            <Suspense fallback={<p className="artbox__wait">opening the paint box…</p>}>
              <PaintMixer
                palette={paints}
                onUse={(mixed) => {
                  onKit({ custom: [mixed, ...kit.custom.filter((each) => each !== mixed)].slice(0, 18) });
                  onPaint(mixed);
                  onClose();
                  onTell("your new paint is on the brush ♡");
                }}
              />
            </Suspense>
          ) : (
            <>
              <div className="artbox__paints" role="radiogroup" aria-label="paints">
                {paints.map((each) => (
                  <button key={each} type="button" role="radio" aria-checked={kit.color === each && kit.tool !== "eraser"} aria-label={`paint ${each}`} style={{ "--paint": each }} onClick={() => (onPaint(each), onClose())} />
                ))}
                <label className="artbox__any" aria-label="any colour">
                  <input type="color" value={kit.color} onChange={(event) => onPaint(event.target.value)} />
                </label>
              </div>
              <button type="button" className="artbox__wide" onClick={() => (setMixing(true), haptic("light"))}>
                mix two into a new one
              </button>
            </>
          )
        ) : (
          <>
            {rich && (
              <>
                <div className="artbox__row" role="radiogroup" aria-label="brushes" style={{ "--n": 5 }}>
                  {[{ id: "ink", label: "love pen" }, ...BRUSHES].map((each) => (
                    <Choice key={each.id} on={kit.tool === each.id} label={lower(each.label)} onClick={() => set({ tool: each.id, brush: each.id, ...(each.id === "ink" ? { opacity: 1, size: PENS[kit.size > 13 ? 1 : 0] } : {}) })}>
                      <ToolMark tool={each.id} />
                    </Choice>
                  ))}
                </div>
                <div className="artbox__row" role="radiogroup" aria-label="shapes" style={{ "--n": 6 }}>
                  {SHAPES.map((each) => (
                    <Choice key={each.id} on={kit.tool === each.id} label={lower(each.label)} onClick={() => set({ tool: each.id })}>
                      <ToolMark tool={each.id} />
                    </Choice>
                  ))}
                </div>
                <div className="artbox__slides">
                  <label>
                    <span>how thick</span>
                    <input type="range" min="2" max="48" value={Math.round(kit.size)} onChange={(event) => onKit({ size: Number(event.target.value), ...(kit.tool === "ink" ? { tool: "pen", brush: "pen" } : {}) })} />
                  </label>
                  <label>
                    <span>how strong</span>
                    <input type="range" min="20" max="100" value={Math.round(kit.opacity * 100)} onChange={(event) => onKit({ opacity: Number(event.target.value) / 100, ...(kit.tool === "ink" ? { tool: "pen", brush: "pen" } : {}) })} />
                  </label>
                </div>
              </>
            )}
            {onPhone ? (
              <div className="artbox__two" role="radiogroup" aria-label="which screen">
                {[["lock", "lock screen"], ["home", "home screen"]].map(([key, label]) => (
                  <button key={key} type="button" role="radio" aria-checked={on === key} onClick={() => onOn(key)}>
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="artbox__row" role="radiogroup" aria-label="paper" style={{ "--n": note ? 5 : 6 }}>
                {Object.entries(note ? NOTE_PAPERS : PAPERS).map(([key, value]) => (
                  <Choice key={key} on={paper === key} label={lower(value.label)} onClick={() => onPaper(key)}>
                    <PaperMark fill={value.fill} mark={value.mark} kind={value.pattern ?? { lined: "lines", ruled: "lines", dots: "dots", night: note ? "dots" : "" }[key]} />
                  </Choice>
                ))}
              </div>
            )}
            <div className="artbox__acts">
              {rich && isShape(kit.tool) && (
                <button type="button" aria-pressed={kit.fill} onClick={() => onKit({ fill: !kit.fill })}>
                  {kit.fill ? "filled in" : "outlines"}
                </button>
              )}
              {rich && (
                <button type="button" aria-pressed={kit.mirror} onClick={() => onKit({ mirror: !kit.mirror })}>
                  mirror
                </button>
              )}
              {rich && (
                <button type="button" disabled={!list.length} onClick={() => (onTell(list[Math.floor(Math.random() * list.length)].body), onClose())}>
                  an idea
                </button>
              )}
              <button type="button" disabled={!canClear} onClick={onFresh}>
                fresh page
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}
