// The name, the caption and the pins (shrine v3, round 2). The live shrine above shows every letter as it's typed,
// the name large; here is only what's needed for it. (A field stands up with the keyboard: Decorate.jsx.)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as shrineLists from "../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { NameArt } from "../stage/NameArt.jsx";
import ColourPicker from "./ColourPicker.jsx";
import { Lines } from "./LineComposer.jsx";
import { PIN_KINDS, kindOf, minePins } from "./draft.js";
import { Done, Icon, Switch } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { PinArt } from "./pinArt.jsx";
import { grouped } from "./groups.js";
import { useGate } from "./gate.jsx";

const { ABOUT_ITEM_MAX, ABOUT_ITEMS_MAX, BIO_LINE_MAX, BIO_LINES_MAX, FONTS, EFFECTS = [] } = shrineLists;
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

let fresh = 0;
const blank = (kind) => ({ id: `new-${kind}-${(fresh += 1)}`, kind, lines: [""], text: "", file: null, src: null });
const empty = (add) => (add.kind === "photo" ? !add.file && !add.text.trim() : !add.lines.some((l) => l.trim()));
/** Each kind's name under its small picture. */
const SHORT = { reasons: "reasons", favourites: "favourites", amazing: "amazing at", says: "they say", cheer: "cheer up", wishlist: "wishlist", firsts: "our firsts", photo: "polaroid" };
const pinLook = (item) => <PinArt kind={item.kind} />;

export function PinsTools({ shrine, draft, set, typing }) {
  const picker = useRef(null);
  const theirs = minePins(shrine).filter((pin) => !draft.removes.includes(pin.id));
  const here = [
    ...theirs.map((pin) => ({ id: pin.id, kind: kindOf(pin), pin })),
    ...draft.adds.map((add) => ({ id: add.id, kind: add.kind, add })),
  ].sort((a, b) => PIN_KINDS.findIndex((k) => k.key === a.kind) - PIN_KINDS.findIndex((k) => k.key === b.kind));
  const on = here.find((one) => one.id === draft.on) ?? null;
  const kind = on && PIN_KINDS.find((k) => k.key === on.kind);
  // Every kind has its place in the row, pinned or not yet (faint, with a plus): nothing moves when one is added.
  const row = here.map((one) => `${one.kind}=${one.id}`).join("|");
  const groups = useMemo(() => {
    const items = PIN_KINDS.flatMap((k) => {
      const pinned = here.filter((one) => one.kind === k.key);
      const tiles = pinned.map((one, i) => ({ key: one.id, kind: k.key, label: SHORT[k.key], say: pinned.length > 1 ? `${k.label} ${i + 1}` : k.label }));
      return k.key === "photo" || !pinned.length ? [...tiles, { key: `add:${k.key}`, kind: k.key, label: SHORT[k.key], say: `Pin: ${k.label}`, fresh: true }] : tiles;
    });
    return [{ key: "pins", label: "pins", items }];
  }, [row]); // eslint-disable-line react-hooks/exhaustive-deps

  /** To another pin: a new one nobody wrote on is let go. */
  const choose = (id, add = null) => set((d) => ({ on: id, at: 0, hint: false, adds: [...d.adds.filter((a) => a.id === id || !empty(a)), ...(add ? [add] : [])] }));
  const start = (key) => {
    const add = blank(key);
    choose(add.id, add);
  };
  // The first time in: the first pin (or the first that could be), so there's something to see at once.
  useEffect(() => {
    if (on) return;
    if (here.length) set({ on: here[0].id, at: 0 });
    else start("reasons");
  }, [draft.on, here.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const was = on?.pin ? (on.pin.items.length ? on.pin.items : on.pin.text ? [on.pin.text] : []) : [];
  const lines = on?.add ? on.add.lines : (draft.edits[draft.on]?.lines ?? was);
  const text = on?.add ? on.add.text : (draft.edits[draft.on]?.text ?? on?.pin?.text ?? "");
  /** Writes on the chosen pin, new or not. */
  const write = (change, more = {}) =>
    set((d) => (d.adds.some((a) => a.id === d.on) ? { ...more, adds: d.adds.map((a) => (a.id === d.on ? { ...a, ...change } : a)) } : { ...more, edits: { ...d.edits, [d.on]: { ...(d.edits[d.on] ?? {}), ...change } } }));
  const unpin = () => {
    haptic("light");
    const i = here.findIndex((one) => one.id === on.id);
    const after = here[i + 1] ?? here[i - 1] ?? null;
    set((d) => (on.add ? { on: after?.id ?? null, at: 0, adds: d.adds.filter((a) => a.id !== on.id) } : { on: after?.id ?? null, at: 0, removes: [...d.removes, on.id] }));
  };
  const photo = on?.kind === "photo";
  return (
    <>
      <Picker groups={groups} value={draft.on} onPick={(key) => (key.startsWith("add:") ? (start(key.slice(4)), false) : key !== draft.on ? choose(key) : undefined)} render={pinLook} width={64} height={60} label="pin" className="pin-choices" />
      {photo ? (
        <div className="tool-field tool-field--photo" data-typed>
          {on.add && (
            <button type="button" className="tool-photo" data-empty={!on.add.src || undefined} onClick={() => picker.current?.click()} aria-label={on.add.file ? "Choose another photo" : "Choose the photo"}>
              {on.add.src ? <img src={on.add.src} alt="" /> : <Icon name="photo" />}
            </button>
          )}
          <span className="tool-field">
            <input
              className="tool-input"
              value={text}
              placeholder={kind.ask}
              maxLength={ABOUT_ITEM_MAX}
              enterKeyHint="done"
              aria-label="a few words under the polaroid"
              onChange={(event) => write({ text: plainLetters(event.target.value) })}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            />
            <Done show={typing} />
          </span>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            aria-label="Choose the polaroid’s photo"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) write({ file, src: URL.createObjectURL(file) });
            }}
          />
        </div>
      ) : (
        <Lines
          of={draft.on ?? ""}
          lines={lines}
          at={draft.at}
          most={ABOUT_ITEMS_MAX}
          max={ABOUT_ITEM_MAX}
          hint={draft.hint}
          typing={typing}
          onChange={({ lines: next, at, hint }) => write({ lines: next }, { at, ...(hint === undefined ? {} : { hint }) })}
          ask={kind?.ask ?? ""}
          next={kind?.next ?? "another"}
          what={kind?.label ?? "line"}
        />
      )}
      <div className="tool-help tool-help--row">
        <span>{photo && on.add && !on.add.file ? "choose a photo and it’s on the board" : kind?.help}</span>
        {on && (on.pin || !empty(on.add)) && (
          <button type="button" className="tool-quiet" onClick={unpin}>
            unpin it
          </button>
        )}
      </div>
    </>
  );
}
