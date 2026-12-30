// "tell a friend" (round 10): a card stands in the window. One can tilt it; "send it" folds it into a paper plane, which flies to the
// neighbours' house, and then the iPhone's own share sheet comes up. What is sent is the line and the link it always was, and nothing
// of the two of them: no name, no picture is on this card.
import { useEffect, useRef, useState } from "react";
import { BRAND } from "../../../shared/brand.js";
import { haptic } from "../../lib/native.js";
import { share } from "../../lib/tools.js";
import LogoWord from "../../shared/LogoWord.jsx";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { still } from "../../shared/edit/motion.js";
import { Painted } from "../play/games/_solo/paint.jsx";
import { Love, LOVE } from "./news/art.jsx";
import { useTogether } from "./together.js";
import * as art from "./friend/art.jsx";
import "./friend/friend.css";

const FLIGHT = 1750; // ms, from the tap to its arrival (friend.css)
const tell = () => share({ text: "ilov3u, a little world for two ♡", url: BRAND.appStoreUrl || BRAND.siteUrl });

const Front = () => (
  <span className="set-card__front">
    <Painted id="set:friend:card" box={art.CARD} width={180}>
      <art.CardFront />
    </Painted>
    <span className="set-card__words">
      <LogoWord />
      <i>a little world for two ♡</i>
    </span>
  </span>
);

/** Follows the finger that holds it, a little; let go, it stands straight again. Only tapped, it's sent. */
function useTilt(onTap) {
  const card = useRef(null);
  const from = useRef(null);
  const turn = (x, y) => {
    card.current?.style.setProperty("--set-turn", `${x}deg`);
    card.current?.style.setProperty("--set-lean", `${y}deg`);
    card.current?.style.setProperty("--set-shine", `${x * 5}px`);
  };
  const end = () => {
    const held = from.current;
    from.current = null;
    card.current?.removeAttribute("data-held");
    if (held) turn(0, 0);
    return held;
  };
  return {
    ref: card,
    onPointerDown: (event) => {
      from.current = { x: event.clientX, y: event.clientY, far: 0 };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      card.current?.setAttribute("data-held", "");
    },
    onPointerMove: (event) => {
      if (!from.current) return;
      const x = event.clientX - from.current.x, y = event.clientY - from.current.y;
      from.current.far = Math.max(from.current.far, Math.hypot(x, y));
      if (still()) return;
      const soft = (v) => 26 * Math.tanh(v / 90);
      turn(soft(x), -soft(y) * 0.7);
    },
    onPointerUp: () => {
      if ((end()?.far ?? 99) < 8) onTap();
    },
    onPointerCancel: end,
  };
}

function Window() {
  const [phase, setPhase] = useState("here"); // here | away | back
  const [told, setTold] = useState(false);
  const timer = useRef(null);
  const away = useRef(false); // (two quick taps are one)
  const view = useRef(null);
  useTogether(view);
  useEffect(() => () => clearTimeout(timer.current), []); // (closed on its way: then nothing is sent)

  const send = () => {
    if (away.current) return;
    away.current = true;
    clearTimeout(timer.current);
    if (still()) return void tell().finally(() => (away.current = false));
    haptic("light");
    setPhase("away");
    timer.current = setTimeout(() => {
      haptic("success");
      setTold(true);
      tell().finally(() => {
        away.current = false;
        timer.current = setTimeout(() => setPhase("back"), 350);
      });
    }, FLIGHT);
  };
  const tilt = useTilt(send);
  return (
    <div className="set-friend" data-phase={phase}>
      <div ref={view} className="set-friend__window" aria-hidden="true">
        <span className="set-friend__bit set-friend__sky">
          <Painted id="set:friend:outside" box={art.VIEW} width={340}>
            <art.Outside />
          </Painted>
        </span>
        {[false, true].map((open) => (
          <span key={String(open)} className={`set-friend__home${open ? " set-friend__home--lit" : ""}`} data-told={told || undefined}>
            <Painted id={`set:friend:home:${open}`} box={art.HOME} width={62}>
              <art.Neighbours open={open} />
            </Painted>
          </span>
        ))}
        <span className="set-friend__bit">
          <Painted id="set:friend:frame" box={art.VIEW} width={340}>
            <art.WindowFrame />
          </Painted>
        </span>
        <span className="set-friend__shade">
          <Painted id="set:friend:floored" box={art.FLOORED} width={190}>
            <art.Floored />
          </Painted>
        </span>
        <div className="set-card" data-sheet-no-drag="" {...tilt}>
          <div className="set-card__tilt">
            <span className="set-card__half">
              <Front />
            </span>
            <span className="set-card__half set-card__half--right">
              <span className="set-card__face">
                <Front />
              </span>
              <span className="set-card__back">
                <Painted id="set:friend:back" box={art.BACK} width={90}>
                  <art.CardBack />
                </Painted>
              </span>
            </span>
            <span className="set-card__shine">
              <i />
            </span>
          </div>
        </div>
        <span className="set-plane">
          <Painted id="set:friend:plane" box={art.PLANE} width={132}>
            <art.Plane />
          </Painted>
        </span>
        {[
          [256, 84, 18, 0],
          [280, 72, 13, 90],
        ].map(([x, y, w, late]) => (
          <span key={x} className="set-friend__love" style={{ left: x, top: y, animationDelay: `${1560 + late}ms` }}>
            <Painted id="set:new:love:{}" box={LOVE} width={w}>
              <Love />
            </Painted>
          </span>
        ))}
      </div>
      <p>it brings our page and one kind line, never anything of yours. you pick who it flies to.</p>
      <button type="button" className="button-plum set-friend__send" disabled={phase === "away"} onClick={send}>
        send it
      </button>
    </div>
  );
}

export default function FriendSheet({ open, onClose }) {
  return (
    <EditSheet open={open} doneOnly title="tell a friend" onClose={onClose}>
      <Window />
    </EditSheet>
  );
}
