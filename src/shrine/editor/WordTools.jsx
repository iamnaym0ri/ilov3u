// The name and the caption (shrine v3, round 2; the pins have PinsTools.jsx). The live shrine above shows every letter as it's typed,
// the name large; here is only what's needed for it. (A field stands up with the keyboard: Decorate.jsx.)
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import * as shrineLists from "../../../shared/shrine.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { NameArt } from "../stage/NameArt.jsx";
import { NameLine } from "../stage/NameLine.jsx";
import ColourPicker from "./ColourPicker.jsx";
import { Lines } from "./LineComposer.jsx";
import { Done, Switch } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { grouped } from "./groups.js";
import { useGate } from "./gate.jsx";

const { BIO_LINE_MAX, BIO_LINES_MAX, FONTS, EFFECTS = [], NAME_LINES, STORIES, STORY_DAYS, STORY_TEXT_MAX, storyOf, storyShown, storyTyped } = shrineLists;
const NAME_MAX = 40;
const FONT_GROUPS = grouped("font", FONTS);
const EFFECT_GROUPS = [{ key: "all", label: "effects", items: EFFECTS }];
const SIDES = [
  { key: "font", label: "font" },
  { key: "effect", label: "effect" },
  { key: "colour", label: "colour" },
  { key: "line", label: "line" },
  { key: "words", label: "words" },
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

const LINE_GROUPS = grouped("line", NAME_LINES);
const STORY_GROUPS = grouped("story", STORIES.map((story) => ({ ...story, label: { own: "your own words", days: "just the days", none: "no words" }[story.key] ?? story.bare })));
const lineLook = (item) => (item.key === "none" ? <span className="nl-say nl-say--quiet">no line</span> : <NameLine line={item.key} sample />);

/**
 * The words under the name, in one field: whichever were chosen stand in it, and a change makes them their own. The
 * days are read as they'll be read there ("412 days"): typed that way or put in with the button, they keep counting.
 */
function StoryField({ draft, set, days, typing, field }) {
  const caret = useRef(null);
  const count = Number.isFinite(days) && days > 0 ? days : null;
  const chosen = STORIES.find((story) => story.key === draft.story) ?? STORIES[0];
  const text = draft.story === "own" ? draft.storyText : count ? chosen.text : chosen.bare;
  const shown = storyShown(text, count);
  const counts = text.includes(STORY_DAYS);
  const dayWords = storyShown(STORY_DAYS, count);
  const write = (raw) => {
    const fancy = hadFancyLetters(raw);
    set({ story: "own", storyText: storyTyped((fancy ? plainLetters(raw) : raw).slice(0, STORY_TEXT_MAX), count), ...(fancy ? { hint: true } : {}) });
  };
  // (The caret goes after the days that were just put in.)
  useLayoutEffect(() => {
    if (caret.current === null) return;
    if (document.activeElement === field.current) field.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });
  const putDays = () => {
    haptic("light");
    if (counts) return write(storyShown(text, null));
    const at = document.activeElement === field.current ? field.current.selectionStart : shown.length;
    const [before, after] = [shown.slice(0, at), shown.slice(at)];
    const put = `${before && !/\s$/.test(before) ? " " : ""}${dayWords}${after && !/^[\s,.!?]/.test(after) ? " " : ""}`;
    caret.current = at + put.length;
    return write(before + put + after);
  };
  return (
    <div className="tool-field nl-field" data-typed data-days={dayWords ? true : undefined} data-typing={typing || undefined}>
      <input ref={field} className="tool-input" value={shown} placeholder="your own words" maxLength={STORY_TEXT_MAX} enterKeyHint="done" autoComplete="off" aria-label="The words under the name" onChange={(event) => write(event.target.value)} onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.currentTarget.blur()} />
      {dayWords && (
        <button type="button" className="nl-days" aria-pressed={counts} aria-label={counts ? `Take ${dayWords} out` : `Put ${dayWords} in`} disabled={!counts && shown.length + dayWords.length + 1 > STORY_TEXT_MAX} onPointerDown={(event) => event.preventDefault()} onClick={putDays}>
          {dayWords}
        </button>
      )}
      <Done show={typing} />
    </div>
  );
}

export function NameTools({ shrine, partner, draft, set, typing, side, setSide, days }) {
  const [all, setAll] = useState(false);
  const gateFont = useGate(shrine, "font");
  const gateEffect = useGate(shrine, "effect");
  const gateInk = useGate(shrine, "colour");
  const { font, effect = "plain", colour } = draft;
  const sample = sampleOf(draft.name.trim() || partner);
  const fontLook = useCallback((item) => <NameArt sample text={sample} font={item.key} effect="plain" colour={colour} size={27} width={96} />, [sample, colour]);
  const effectLook = useCallback((item) => <NameArt sample text={sample} font={font} effect={item.key} colour={colour} size={27} width={96} />, [sample, font, colour]);
  const storyLook = useCallback((item) => {
    if (item.key === "own") return <span className="nl-say nl-say--own">{item.label}</span>;
    const story = storyOf({ story: item.key }, days);
    return story ? <span className="nl-say">{story.lead}{story.count && <><b>{story.count.toLocaleString("en-GB")}</b>{story.tail}</>}</span> : <span className="nl-say nl-say--quiet">{item.label}</span>;
  }, [days]);
  const story = useRef(null); // the field of the words
  /** Their own begin as the words that were there, all of them picked up: the first letter typed takes their place. */
  const pickStory = (key) => {
    if (key !== "own") return set({ story: key });
    const now = STORIES.find((one) => one.key === draft.story);
    set({ story: "own", storyText: draft.storyText || (days > 0 ? now?.text : now?.bare) || "" });
    story.current?.focus({ preventScroll: true });
    return requestAnimationFrame(() => story.current?.select());
  };
  return (
    <>
      {side === "words" ? <StoryField draft={draft} set={set} days={days} typing={typing} field={story} /> : <div className="tool-field" data-typed>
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
      </div>}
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
      {side === "line" && <Picker key="line" groups={LINE_GROUPS} value={draft.nameLine} onPick={(key) => set({ nameLine: key })} render={lineLook} width={150} height={60} label="the line under the name" open={all} setOpen={setAll} className="name-choices nl-choices" />}
      {side === "words" && <Picker key="words" groups={STORY_GROUPS} value={draft.story} onPick={pickStory} render={storyLook} width={150} height={60} label="the words under the name" open={all} setOpen={setAll} className="name-choices nl-choices" />}
      {{ font: gateFont, effect: gateEffect, colour: gateInk }[side]?.note}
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
