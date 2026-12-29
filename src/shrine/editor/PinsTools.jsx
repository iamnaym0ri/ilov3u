// The pins (shrine v3; round 2; round 3: fifteen kinds in five small groups). A strip with every kind in its place,
// pinned or not yet (faint, with a plus), and under it whatever that kind is written with. A new one is on the board
// behind from the tap that chose it, faintly, as an example; the first letter makes it real.
import { useEffect, useMemo, useRef, useState } from "react";
import { ABOUT_ITEM_MAX, linesOfKind } from "../../../shared/shrine.js";
import { plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { LETTER_MAX, WHEN_MAX } from "../stage/pins/words.js";
import { Lines } from "./LineComposer.jsx";
import { DayField, InkField, OneField, StripField } from "./PinFields.jsx";
import { PIN_GROUPS, PIN_KINDS, blankPin, heldBy, kindOf, minePins, untouched } from "./draft.js";
import { Done, Icon } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { PinArt } from "./pinArt.jsx";
import { useRoomForPin } from "./gate.jsx";

const pinLook = (item) => <PinArt kind={item.kind} />;

export function PinsTools({ shrine, draft, set, typing }) {
  const picker = useRef(null);
  const [all, setAll] = useState(false);
  const theirs = minePins(shrine).filter((pin) => !draft.removes.includes(pin.id));
  const here = [
    ...theirs.map((pin) => ({ id: pin.id, kind: kindOf(pin), pin })),
    ...draft.adds.map((add) => ({ id: add.id, kind: add.kind, add })),
  ].sort((a, b) => PIN_KINDS.findIndex((k) => k.key === a.kind) - PIN_KINDS.findIndex((k) => k.key === b.kind));
  const on = here.find((one) => one.id === draft.on) ?? null;
  const kind = on && PIN_KINDS.find((k) => k.key === on.kind);
  // Every kind has its place in the row, pinned or not yet: nothing moves when one is added.
  const row = here.map((one) => `${one.kind}=${one.id}`).join("|");
  const groups = useMemo(
    () =>
      PIN_GROUPS.map((group) => ({
        ...group,
        items: PIN_KINDS.filter((k) => k.group === group.key).flatMap((k) => {
          const pinned = here.filter((one) => one.kind === k.key);
          const tiles = pinned.map((one, i) => ({ key: one.id, kind: k.key, label: k.name, say: pinned.length > 1 ? `${k.label} ${i + 1}` : k.label }));
          return k.many || !pinned.length ? [...tiles, { key: `add:${k.key}`, kind: k.key, label: k.name, say: `Pin: ${k.label}`, fresh: true }] : tiles;
        }),
      })),
    [row], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /** To another pin: a new one nobody wrote on is let go. */
  const choose = (id, add = null) => set((d) => ({ on: id, at: 0, hint: false, adds: [...d.adds.filter((a) => a.id === id || !untouched(a)), ...(add ? [add] : [])] }), true);
  const room = useRoomForPin();
  const count = theirs.length + draft.adds.filter((add) => !untouched(add)).length;
  const start = (key) => {
    const go = () => {
      const add = blankPin(key);
      choose(add.id, add);
    };
    if (room.ok(count, <span className="pl-pin"><PinArt kind={key} /></span>, go)) go();
  };
  // The first time in: the first pin (or the first that could be), so there's something to see at once.
  useEffect(() => {
    if (on) return;
    if (here.length) set({ on: here[0].id, at: 0 }, true);
    else start("reasons");
  }, [draft.on, here.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /** What the chosen one holds now: as it was, with what's been changed laid over it. */
  const held = on?.add ?? { ...heldBy(on?.pin), ...(draft.edits[draft.on] ?? {}) };
  /** Writes on the chosen pin, new or not. */
  const write = (change, more = {}) =>
    set((d) => (d.adds.some((a) => a.id === d.on) ? { ...more, adds: d.adds.map((a) => (a.id === d.on ? { ...a, ...change } : a)) } : { ...more, edits: { ...d.edits, [d.on]: { ...(d.edits[d.on] ?? {}), ...change } } }));
  const unpin = () => {
    haptic("light");
    const i = here.findIndex((one) => one.id === on.id);
    const after = here[i + 1] ?? here[i - 1] ?? null;
    set((d) => (on.add ? { on: after?.id ?? null, at: 0, adds: d.adds.filter((a) => a.id !== on.id) } : { on: after?.id ?? null, at: 0, removes: [...d.removes, on.id] }));
  };
  const one = held.lines[0] ?? "";
  const writeOne = (line) => write({ lines: [line] });
  const form = kind?.form ?? "lines";
  const { most, max } = linesOfKind(on?.kind);
  // What would help right now: what's still missing, else what this kind does.
  const used = on?.kind === "coupons" && Object.keys(on.pin?.used ?? {}).length > 0;
  const missing =
    form === "photo" && on.add && !held.file ? "choose a photo and it’s on the board"
    : form === "day" && !held.date ? "choose the day and it’s on the board"
    : form === "strip" && !held.shots.length ? "choose two to four, all at once if you like"
    : form === "strip" && held.shots.length < 2 ? "one more makes a strip"
    : null;
  const help = missing ?? (used ? "write over a used one, and it’s a new one" : form === "strip" ? "drag one to put it elsewhere" : kind?.help);
  return (
    <>
      <Picker groups={groups} value={draft.on} onPick={(key) => (key.startsWith("add:") ? (start(key.slice(4)), false) : key !== draft.on ? choose(key) : undefined)} render={pinLook} marks={room.marks(count) ? (item) => item.fresh : null} width={64} height={60} label="pin" className="pin-choices" open={all} setOpen={setAll} shutOnPick />
      {/* (With all of them in sight there's one thing to do: choose.) */}
      {all ? null : form === "photo" ? (
        <div className="tool-field tool-field--photo" data-typed>
          {on.add && (
            <button type="button" className="tool-photo" data-empty={!held.src || undefined} onClick={() => picker.current?.click()} aria-label={held.file ? "Choose another photo" : "Choose the photo"}>
              {held.src ? <img src={held.src} alt="" /> : <Icon name="photo" />}
            </button>
          )}
          <span className="tool-field">
            <input
              className="tool-input"
              value={held.text}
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
      ) : form === "day" ? (
        <DayField key={draft.on} date={held.date} onDate={(date) => write({ date })} value={one} onWrite={writeOne} ask={kind.ask} typing={typing} />
      ) : form === "one" ? (
        <OneField key={draft.on} value={one} onWrite={writeOne} ask={kind.ask} max={max} label={kind.label} typing={typing} />
      ) : form === "strip" ? (
        <>
          <StripField key={draft.on} shots={held.shots} onShots={(shots) => write({ shots })} />
          <OneField key={`${draft.on}:words`} value={one} onWrite={writeOne} ask={kind.ask} max={max} label="a few words under the photos" typing={typing} />
        </>
      ) : form === "ink" ? (
        <InkField key={draft.on} ink={held.ink} onInk={(ink) => write({ ink })} />
      ) : (
        <Lines
          of={draft.on ?? ""}
          lines={held.lines}
          at={draft.at}
          most={most}
          max={form === "letters" ? WHEN_MAX : max}
          inside={form === "letters" ? { ask: kind.inside, next: "what’s inside", max: LETTER_MAX, label: "what’s inside letter" } : null}
          hint={draft.hint}
          typing={typing}
          onChange={({ lines: next, at, hint }) => write({ lines: next }, { at, ...(hint === undefined ? {} : { hint }) })}
          ask={kind?.ask ?? ""}
          next={kind?.next ?? "another"}
          what={kind?.label ?? "line"}
        />
      )}
      {!all && <div className="tool-help tool-help--row">
        <span>{help}</span>
        {on && (on.pin || !untouched(on.add)) && (
          <button type="button" className="tool-quiet" onClick={unpin}>
            unpin it
          </button>
        )}
      </div>}
    </>
  );
}
