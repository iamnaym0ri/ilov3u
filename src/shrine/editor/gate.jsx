// What comes with plus while a shrine is being decorated (limits on only; off, everything passes and plus is mentioned
// nowhere). Everything can be put on the live shrine above and looked at; saving asks, once, about what's new and
// comes with plus. What was there when the editor opened never asks again.
import { BACKGROUNDS, EFFECTS, FONTS, FRAMES } from "../../../shared/shrine.js";
import { SHRINE_LIMITS, shrineFree } from "../../../shared/limits.js";
import { usePlusGate } from "../../world/plus/gate.jsx";
import { FrameThumb } from "../stage/frames.jsx";
import { NameArt } from "../stage/NameArt.jsx";
import { BackdropThumb } from "../stage/Scene.jsx";

/** Where each choice lives in the draft: `[part, field]`. */
const WHERE = { frame: ["photo", "frame"], font: ["name", "font"], effect: ["name", "effect"], colour: ["name", "colour"], background: ["backdrop", "key"], animation: ["backdrop", "air"] };
const LISTS = { frame: FRAMES, font: FONTS, effect: EFFECTS, background: BACKGROUNDS };
const plate = (inside) => <span className="pl-backdrop">{inside}</span>;

/** `start`: the draft as it was when the editor opened. `marks("frame")` says of each choice whether it wears the star. */
export function useMarks(start) {
  const gate = usePlusGate();
  return (what) => (gate.on ? ({ key }) => !shrineFree(what, key) && start[WHERE[what][0]][WHERE[what][1]] !== key : null);
}

/** Before saving: null while there's nothing to ask, else a function that says whether to go on. `state`: useDraft's. */
export function useSaveGate(state, words) {
  const gate = usePlusGate();
  if (!gate.on) return null;
  return async () => {
    const { draft, start, changed } = state;
    const { photo, name, backdrop } = draft;
    const art = {
      frame: () => <FrameThumb frame={photo.frame} photo={photo.down ? null : photo.src} crop={photo.crop} size={56} />,
      background: () => plate(backdrop.key === "custom" ? backdrop.kind === "photo" && <img src={backdrop.src} alt="" /> : <BackdropThumb bg={backdrop.key} size={92} ratio={0.85} />),
      animation: () => plate(backdrop.key !== "custom" && <BackdropThumb bg={backdrop.key} size={92} ratio={0.85} />),
    };
    const letters = () => <NameArt text={words} font={name.font} colour={name.colour} effect={name.effect} size={44} width={128} />;
    const list = Object.entries(WHERE)
      .filter(([, [part]]) => changed[part])
      .map(([what, [part, field]]) => {
        const now = draft[part][field];
        const label = LISTS[what]?.find((one) => one.key === now)?.label;
        return {
          part: what,
          ok: now === start[part][field] || shrineFree(what, now),
          back: what === "background" ? { key: start.backdrop.key, file: null, kind: start.backdrop.kind, src: start.backdrop.src } : { [field]: start[part][field] },
          name: what === "colour" ? "every colour" : what === "animation" ? "what drifts in it" : now === "custom" ? "your own backdrop" : `“${label}”`,
          art: (art[what] ?? letters)(),
          instead: "save it without",
        };
      });
    const more = await gate.parts("shrine", list, { whole: "this look", instead: "save it without those" });
    if (!more) return false;
    for (const [what, back] of Object.entries(more)) state.set(WHERE[what][0], back);
    // (Without those: once the shrine has them back, and only if there's something left to save.)
    if (Object.keys(more).length) await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return true;
  };
}

/** A thing more for the board: past the free ones it asks before anything is written on it. */
export function useRoomForPin() {
  const gate = usePlusGate();
  return {
    marks: (count) => gate.on && count >= SHRINE_LIMITS.pins,
    ok: (count, art, kept) => gate.may({ ok: count < SHRINE_LIMITS.pins, reason: "shrine:pin", name: "a fuller board", art, kept }),
  };
}
