// "Kept in our memories" (round 6): a small island at the top that says something is done. The pictures drop in first, a
// slip of paper unrolls from behind them with the words, the heart fills, and it folds up again by itself. A tap goes there.
// It lies over everything, the photo viewer too. What it says: src/lib/said.js.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { SHELF, unsaid, useSaid } from "../lib/said.js";
import { haptic } from "../lib/native.js";
import "./SaidIsland.css";

const STAYS_MS = 2600;
const OUT_MS = 300;
const MARKS = {
  heart: <path className="said__heart" d="M8 13S2.5 9.6 2.5 6.1A2.8 2.8 0 0 1 8 5a2.8 2.8 0 0 1 5.5 1.1C13.500 9.600 8 13 8 13Z" />,
  out: <path d="M4 8h8" />,
  photos: <path d="m3.800 8.400 2.900 2.900 5.500-6" />,
};

export default function SaidIsland() {
  const news = useSaid();
  const navigate = useNavigate();
  const [shown, setShown] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);
  const start = useRef(null);
  const leave = useCallback(() => {
    clearTimeout(timer.current);
    setLeaving(true);
  }, []);
  useEffect(() => {
    if (!news) return;
    setShown(news);
    setLeaving(false);
    haptic(news.mark === "out" ? "light" : "success");
    clearTimeout(timer.current);
    timer.current = setTimeout(leave, STAYS_MS);
  }, [news, leave]);
  useEffect(() => {
    if (!leaving) return undefined;
    const gone = setTimeout(() => {
      setShown((now) => (now && unsaid(now.id), null));
      setLeaving(false);
    }, OUT_MS);
    return () => clearTimeout(gone);
  }, [leaving]);
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!shown) return null;
  const go = async () => {
    if (leaving || !shown.to) return leave();
    haptic("light");
    leave();
    (await import("../world/chat/viewer.js")).closeViewer();
    navigate(shown.to);
    if (shown.to.startsWith("/world/me?shelf=")) window.dispatchEvent(new CustomEvent("ilov3u:shelf", { detail: new URL(shown.to, location.href).searchParams.get("shelf") }));
  };
  return createPortal(
    <div className="said" data-leaving={leaving || undefined} data-mark={shown.mark} role="status">
      <button
        type="button"
        className="said__pill"
        tabIndex={shown.to ? 0 : -1}
        aria-label={`${shown.title}. ${shown.text}${shown.to ? ". see it" : ""}`}
        onPointerDown={(event) => (start.current = event.clientY)}
        onPointerMove={(event) => start.current !== null && start.current - event.clientY > 18 && ((start.current = null), leave())}
        onPointerUp={() => (start.current = null)}
        onPointerCancel={() => (start.current = null)}
        onClick={go}
      >
        <span className="said__paper" aria-hidden="true" />
        <span className="said__front" aria-hidden="true" data-n={shown.thumbs.length} key={`f${shown.id}`}>
          {shown.thumbs.map((src, i) => (
            <img key={src} src={src} alt="" draggable="false" style={{ "--i": i }} />
          ))}
          <span className="said__mark">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {MARKS[shown.mark] ?? MARKS.heart}
            </svg>
          </span>
        </span>
        <span className="said__words" key={`w${shown.id}`}>
          <b>{shown.title}</b>
          {shown.text && <span>{shown.text}</span>}
        </span>
        {shown.to && (
          <svg className="said__go" width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m1.500 1.500 5 5-5 5" />
          </svg>
        )}
      </button>
    </div>,
    document.body,
  );
}
