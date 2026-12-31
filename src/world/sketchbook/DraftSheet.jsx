import { useEffect, useRef } from "react";
import { PAPERS, renderPaper } from "../studio/drawingTools.js";
import { PAGE } from "../draw/ink.js";
import { WIDE, pageWindow, phoneWindow, visible } from "./strokes.js";
import { paintPlane } from "./plane.js";
import Phone from "./Phone.jsx";

/** A page painted from the canvas's own strokes, as it was left: one that isn't finished yet, on its paper or on their phone, or one just kept (`tape`). */
export default function DraftSheet({ draft, tape = false, screen = null, tz }) {
  const ref = useRef(null);
  const onPhone = draft.place === "phone";
  const aspect = draft.aspect ?? 1.25;
  const tall = draft.tall ?? undefined;
  const win = onPhone ? phoneWindow(aspect, tall) : pageWindow(aspect);
  useEffect(() => {
    const canvas = ref.current;
    const width = Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1));
    if (!width) return;
    Object.assign(canvas, { width, height: Math.round((width * win.h) / win.w) });
    const ctx = canvas.getContext("2d");
    if (!onPhone) paintUnder(ctx, draft.paper, canvas);
    // The ink on a layer of its own: the rubber takes no paper, and a colour poured in lies under its lines, not under the paper.
    const over = Object.assign(document.createElement("canvas"), { width: canvas.width, height: canvas.height });
    paintPlane(over.getContext("2d"), visible(draft.drawing.strokes), win, canvas.width / win.w, onPhone);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(over, 0, 0);
    over.width = 0;
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  if (onPhone)
    return (
      <span className="piece piece--phone" data-by="me">
        <Phone which={draft.on ?? "lock"} screen={screen} tz={tz} tall={(win.h * PAGE) / WIDE}>
          <canvas ref={ref} className="ink-canvas" aria-hidden="true" />
        </Phone>
      </span>
    );
  return (
    <span className="piece" data-by="me" style={{ aspectRatio: 1 / aspect, background: PAPERS[draft.paper]?.fill }}>
      <canvas ref={ref} className="ink-canvas" aria-hidden="true" />
      {tape && <i className="piece__tape" aria-hidden="true" />}
    </span>
  );
}
const paintUnder = (ctx, paper, canvas) => renderPaper(ctx, PAPERS[paper] ? paper : "dots", canvas.width, canvas.height);
