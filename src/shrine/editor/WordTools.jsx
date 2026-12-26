// The name and the caption (shrine v3, round 2; the pins have PinsTools.jsx). The live shrine above shows every letter as it's typed,
// the name large; here is only what's needed for it. (A field stands up with the keyboard: Decorate.jsx.)
import { useCallback, useState } from "react";
import * as shrineLists from "../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { NameArt } from "../stage/NameArt.jsx";
import ColourPicker from "./ColourPicker.jsx";
import { Lines } from "./LineComposer.jsx";
import { Done, Switch } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { grouped } from "./groups.js";
import { useGate } from "./gate.jsx";

const { BIO_LINE_MAX, BIO_LINES_MAX, FONTS, EFFECTS = [] } = shrineLists;
const NAME_MAX = 40;
const FONT_GROUPS = grouped("font", FONTS);
const EFFECT_GROUPS = [{ key: "all", label: "effects", items: EFFECTS }];
const SIDES = [
  { key: "font", label: "font" },
  { key: "effect", label: "effect" },
  { key: "colour", label: "colour" },
].filter((side) => side.key !== "effect" || EFFECTS.length);

/** As much of the name as a small sample can show: the words of it that fit, or the start of a long one. */
const sampleOf = (name) => {
  const words = name.trim().split(/\s+/);
  let some = words[0] ?? "";
  for (const word of words.slice(1)) {
    if ([...some, ...word].length > 8) break;
    some += ` ${word}`;
  }
  return [...some].length > 9 ? [...some].slice(0, 8).join("") : some;
};

export function NameTools({ shrine, partner, draft, set, typing }) {
  const [side, setSide] = useState("font");
  const [all, setAll] = useState(false);
  const gateFont = useGate(shrine, "font");
  const gateEffect = useGate(shrine, "effect");
  const gateInk = useGate(shrine, "colour");
  const { font, effect = "plain", colour } = draft;
  const sample = sampleOf(draft.name.trim() || partner);
  const fontLook = useCallback((item) => <NameArt sample text={sample} font={item.key} effect="plain" colour={colour} size={27} width={96} />, [sample, colour]);
  const effectLook = useCallback((item) => <NameArt sample text={sample} font={font} effect={item.key} colour={colour} size={27} width={96} />, [sample, font, colour]);
  return (
    <>
      <div className="tool-field" data-typed>
        <input
          className="tool-input"
          value={draft.name}
          placeholder={partner}
          maxLength={NAME_MAX}
          enterKeyHint="done"
          autoComplete="off"
          aria-label={`The name on the shrine, a nickname if you like. Empty: ${partner}`}
          onChange={(event) => {
            const raw = event.target.value;
            set(hadFancyLetters(raw) ? { name: plainLetters(raw).slice(0, NAME_MAX), hint: true } : { name: raw });
          }}
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.currentTarget.blur()}
        />
        <Done show={typing} />
      </div>
      {draft.hint ? (
        <p className="tool-note" role="status">
          {FANCY_HINT}
        </p>
      ) : null}
      <Switch
        tabs
        label="the name’s look"
        items={SIDES}
        value={side}
        onPick={(key) => {
          haptic("selection");
          setSide(key);
        }}
      />
      {side === "font" && (
        <Picker key="font" groups={FONT_GROUPS} value={font} onPick={(key) => gateFont.pick(FONTS.find((f) => f.key === key), () => set({ font: key }))} render={fontLook} width={108} height={60} label="font" open={all} setOpen={setAll} className="name-choices" />
      )}
      {side === "effect" && <Picker key="effect" groups={EFFECT_GROUPS} value={effect} onPick={(key) => gateEffect.pick(EFFECTS.find((f) => f.key === key), () => set({ effect: key }))} render={effectLook} width={108} height={60} label="effect" className="name-choices" />}
      {side === "colour" && <ColourPicker key="colour" value={colour} onChange={(next) => gateInk.pick(null, () => set({ colour: next }))} onNamed={(one) => gateInk.pick(one, () => set({ colour: one.key }))} />}
      {{ font: gateFont, effect: gateEffect, colour: gateInk }[side].note}
    </>
  );
}

export function CaptionTools({ name, draft, set, typing }) {
  const written = draft.lines.filter((l) => l.trim()).length;
  return (
    <>
      <Lines lines={draft.lines} at={draft.at} most={BIO_LINES_MAX} max={BIO_LINE_MAX} hint={draft.hint} typing={typing} onChange={set} ask={`what you’d write under a photo of ${name}`} next="another line" what="caption line" />
      <p className="tool-help">{written > 1 ? "one a day, and a tap shows the next" : "write a few, and there’s a new one each day"}</p>
    </>
  );
}

export { PinsTools } from "./PinsTools.jsx";
