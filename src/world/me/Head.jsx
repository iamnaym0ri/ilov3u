// The head of a settings page (round 10): a wall, the page's own drawn thing standing or hanging there, and the shelf along the top
// of the chest whose drawers are the page's rows. The thing is a finished picture (paint.jsx); only its parts move, once as the page
// opens and then seldom.
import { useRef } from "react";
import { useResting } from "../../shared/resting.js";
import { useTogether } from "./together.js";
import { Painted } from "../play/games/_solo/paint.jsx";
import { PIECES } from "./drawn/pieces.jsx";

/** `name`: the page's address; `data`: what its thing shows (a lit lamp, a dark window); `children` lie on top of it (a clock's hands). */
export function Piece({ name, width = 128, data, children }) {
  const box = useRef(null);
  useResting(box);
  useTogether(box);
  const piece = PIECES[name];
  if (!piece) return null;
  const parts = typeof piece.parts === "function" ? piece.parts(data) : piece.parts;
  const wide = width * (piece.scale ?? 1);
  return (
    <span ref={box} className="set-piece" style={{ width: wide, height: (wide * piece.box[3]) / piece.box[2] }} aria-hidden="true">
      {parts.map(({ key, art: Art, move, at, wide: own, ...rest }) => {
        const [x, y, w] = own ?? piece.box; // (a glow reaches further than the thing it comes from)
        const k = wide / piece.box[2];
        return (
          <span key={key} className={`set-piece__part${move ? ` set-go set-go--${move}` : ""}`} style={{ transformOrigin: at, left: (x - piece.box[0]) * k, top: (y - piece.box[1]) * k }}>
            <Painted id={`set:${name}:${key}:${JSON.stringify(rest)}`} box={own ?? piece.box} width={w * k}>
              <Art {...rest} />
            </Painted>
          </span>
        );
      })}
      {children}
    </span>
  );
}
