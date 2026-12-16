// The name, the caption and the pins (shrine v3): each has its field right above where the keyboard comes, and
// everything else in the keyboard's own place under it. The live shrine above shows every letter as it's typed.
import { useEffect, useRef, useState } from "react";
import { ABOUT_ITEM_MAX, ABOUT_ITEMS_MAX, BIO_LINE_MAX, BIO_LINES_MAX, COLOURS, COLOUR_HEX, FONTS, isHexColour } from "../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import ColourPicker from "./ColourPicker.jsx";
import FontWheel from "./FontWheel.jsx";
import { useLines } from "./LineComposer.jsx";
import { PIN_KINDS, kindOf, minePins } from "./draft.js";
import { Done, Icon } from "./parts.jsx";
import { useGate } from "./gate.jsx";

const NAME_MAX = 40;

export function NameTools({ shrine, partner, draft, set, typing }) {
  const [side, setSide] = useState("style");
  const gateFont = useGate(shrine, "font");
  const gateInk = useGate(shrine, "colour");
  const hex = isHexColour(draft.colour) ? draft.colour : COLOUR_HEX[draft.colour] ?? COLOUR_HEX.plum;
  return (
    <>
      <div className="tool-field">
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
      <div className="tool-foot">
        <div className="tool-switch" role="tablist" aria-label="the name’s look">
          {[["style", "lettering"], ["ink", "colour"]].map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={side === key} onClick={() => setSide(key)}>
              {label}
            </button>
          ))}
        </div>
        {draft.hint ? <p className="tool-note" role="status">{FANCY_HINT}</p> : null}
        {side === "style" ? (
          <FontWheel fonts={FONTS} value={draft.font} text={draft.name.trim() || partner} onChange={(key) => gateFont.pick(FONTS.find((f) => f.key === key), () => set({ font: key }))} />
        ) : (
          <ColourPicker
            value={hex}
            onChange={(colour) => gateInk.pick(null, () => set({ colour }))}
            quick={COLOURS.map((c) => ({ ...c, hex: COLOUR_HEX[c.key], on: draft.colour === c.key, pick: () => gateInk.pick(c, () => set({ colour: c.key })) }))}
          />
        )}
        {side === "style" ? gateFont.note : gateInk.note}
      </div>
    </>
  );
}

export function CaptionTools({ name, draft, set, typing }) {
  const lines = useLines({
    lines: draft.lines.length ? draft.lines : [""],
    at: draft.at,
    most: BIO_LINES_MAX,
    max: BIO_LINE_MAX,
    hint: draft.hint,
    typing,
    onChange: set,
    ask: `what you’d write under a photo of ${name}`,
    next: "another line",
    what: "caption line",
  });
  const written = draft.lines.filter((l) => l.trim()).length;
  return (
    <>
      {lines.field}
      <div className="tool-foot">
        <p className="tool-help">{written > 1 ? `${written} lines. the shrine shows one a day, a tap shows the next` : "write a few and the shrine shows a new one each day"}</p>
        {lines.list}
      </div>
    </>
  );
}

let fresh = 0;
const blank = (kind) => ({ id: `new-${kind}-${(fresh += 1)}`, kind, lines: [""], text: "", file: null, src: null });
const empty = (add) => (add.kind === "photo" ? !add.file && !add.text.trim() : !add.lines.some((l) => l.trim()));

export function PinsTools({ shrine, draft, set, typing }) {
  const row = useRef(null);
  const picker = useRef(null);
  const theirs = minePins(shrine).filter((pin) => !draft.removes.includes(pin.id));
  const here = [
    ...theirs.map((pin) => ({ id: pin.id, kind: kindOf(pin), pin })),
    ...draft.adds.map((add) => ({ id: add.id, kind: add.kind, add })),
  ].sort((a, b) => PIN_KINDS.findIndex((k) => k.key === a.kind) - PIN_KINDS.findIndex((k) => k.key === b.kind));
  const used = new Set(here.map((one) => one.kind));
  const still = PIN_KINDS.filter((k) => k.key === "photo" || !used.has(k.key));
  const on = here.find((one) => one.id === draft.on) ?? null;
  const kind = on && PIN_KINDS.find((k) => k.key === on.kind);

  /** To another pin: a new one nobody wrote on is let go. */
  const choose = (id, add = null) => {
    haptic("selection");
    set((d) => ({ on: id, at: 0, hint: false, adds: [...d.adds.filter((a) => a.id === id || !empty(a)), ...(add ? [add] : [])] }));
  };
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
  useEffect(() => {
    const chip = row.current?.querySelector("[aria-checked=true]");
    if (chip) row.current.scrollTo({ left: chip.offsetLeft - (row.current.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [draft.on]);

  const was = on?.pin ? (on.pin.items.length ? on.pin.items : on.pin.text ? [on.pin.text] : []) : [];
  const lines = on?.add ? on.add.lines : draft.edits[draft.on]?.lines ?? was;
  const text = on?.add ? on.add.text : draft.edits[draft.on]?.text ?? on?.pin?.text ?? "";
  /** Writes on the chosen pin, new or not. */
  const write = (change, more = {}) =>
    set((d) => (d.adds.some((a) => a.id === d.on) ? { ...more, adds: d.adds.map((a) => (a.id === d.on ? { ...a, ...change } : a)) } : { ...more, edits: { ...d.edits, [d.on]: { ...(d.edits[d.on] ?? {}), ...change } } }));
  const unpin = () => {
    haptic("light");
    const i = here.findIndex((one) => one.id === on.id);
    const after = here[i + 1] ?? here[i - 1] ?? null;
    set((d) => (on.add ? { on: after?.id ?? null, at: 0, adds: d.adds.filter((a) => a.id !== on.id) } : { on: after?.id ?? null, at: 0, removes: [...d.removes, on.id] }));
  };
  const composer = useLines({
    lines: lines.length ? lines : [""],
    at: draft.at,
    most: ABOUT_ITEMS_MAX,
    max: ABOUT_ITEM_MAX,
    hint: draft.hint,
    typing,
    onChange: ({ lines: next, at, hint }) => write({ lines: next }, { at, ...(hint === undefined ? {} : { hint }) }),
    ask: kind?.ask ?? "",
    next: kind?.next ?? "another",
    what: kind?.label ?? "line",
  });
  const photo = on?.kind === "photo";
  return (
    <>
      <div ref={row} className="pin-chips" role="radiogroup" aria-label="what’s pinned, and what you could pin" data-sheet-no-drag>
        {here.map((one) => (
          <button key={one.id} type="button" role="radio" aria-checked={one.id === draft.on} onClick={() => one.id !== draft.on && choose(one.id)}>
            {PIN_KINDS.find((k) => k.key === one.kind)?.label}
          </button>
        ))}
        {still.map((k) => (
          <button key={k.key} type="button" role="radio" aria-checked="false" className="is-new" aria-label={`Pin: ${k.label}`} onClick={() => start(k.key)}>
            <Icon name="plus" />
            {k.label}
          </button>
        ))}
      </div>
      {photo ? (
        <div className="tool-field">
          {on.add && (
            <button type="button" className="tool-photo" onClick={() => picker.current?.click()} aria-label={on.add.file ? "Choose another photo" : "Choose the photo"}>
              {on.add.src ? <img src={on.add.src} alt="" /> : <Icon name="photo" />}
            </button>
          )}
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
        composer.field
      )}
      <div className="tool-foot">
        <p className="tool-help">
          <span>{photo && on.add && !on.add.file ? "choose a photo and it’s on the board" : kind?.help}</span>
          {on && (on.pin || !empty(on.add)) && (
            <button type="button" className="tool-quiet" onClick={unpin}>
              unpin it
            </button>
          )}
        </p>
        {photo ? (
          on.add ? (
            <button type="button" className="tool-button" onClick={() => picker.current?.click()}>
              <Icon name="photo" /> {on.add.file ? "another photo" : "choose a photo"}
            </button>
          ) : null
        ) : (
          composer.list
        )}
      </div>
    </>
  );
}
