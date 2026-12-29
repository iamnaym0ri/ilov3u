// The chat's look and plus (ChatLook.jsx). A plus theme, background, bubble or font goes on in the preview at the top of
// the sheet, only here and only for now; the line at the foot keeps it. A free choice is saved as it's tapped, as always.
//
//   const look = useLookGate(prefs, save);
//   look.worn             what the sheet shows: what's kept, with what's tried on over it
//   look.set(change)      a tap: saved, or tried on
//   look.marks("theme", key), look.bar
import { useState } from "react";
import { BACKGROUNDS, BUBBLES, CHAT_FONTS, HEADER_FONTS, SOUNDS, THEMES, TYPING } from "../chat/theme/index.js";
import { BackdropThumb, MiniBubbles } from "../chat/theme/Preview.jsx";
import { TryingOn, stays, usePlusGate, useStays } from "./gate.jsx";

const LISTS = { theme: THEMES, background: BACKGROUNDS, bubble: BUBBLES, font: CHAT_FONTS, header: HEADER_FONTS, typing: TYPING, sound: SOUNDS };
const FIRST = { theme: "lilac", background: "theme", bubble: "lilac", font: "default", header: "roundhand", typing: "hearts", sound: "default" };
const entry = (field, key) => LISTS[field]?.find((one) => one.key === key);
const choices = (change) => Object.keys(change).filter((field) => LISTS[field]);
/** What goes with a choice, and leaves with it. */
const WITH = { theme: ["custom"], background: ["photo", "backgroundUrl", "file"] };

export function useLookGate(prefs, save) {
  const gate = usePlusGate();
  const [trying, setTrying] = useState(null);
  const worn = trying ? { ...prefs, ...trying } : prefs;
  const theirs = (field, key) => !LISTS[field] || Boolean(entry(field, key)?.free) || (prefs[field] ?? FIRST[field]) === key;
  const keep = async () => {
    if (!trying) return;
    const { file, ...change } = trying;
    setTrying(null);
    // (A photo that was only tried on hasn't left the phone: it does now.)
    await save(change, file ? { file } : undefined);
  };
  useStays(gate.on, keep);
  const set = (change, options) => {
    const goesWith = trying && ((trying.background === "photo" && "photo" in change) || (trying.theme === "custom" && "custom" in change));
    if (gate.on && (goesWith || !choices(change).every((field) => theirs(field, change[field])))) return void setTrying({ ...trying, ...change });
    save(change, options);
    if (!trying) return;
    const gone = new Set(choices(change).flatMap((field) => [field, ...(WITH[field] ?? [])]));
    const rest = Object.fromEntries(Object.entries(trying).filter(([field]) => !gone.has(field)));
    setTrying(choices(rest).length ? rest : null);
  };

  const extra = trying ? choices(trying).filter((field) => !theirs(field, trying[field])) : [];
  const [field] = extra;
  const name = extra.length > 1 ? "this look" : worn[field] === "custom" ? "a theme of your own" : worn[field] === "photo" ? "your own photo" : `“${entry(field, worn[field])?.label}”`;
  const back = () => setTrying(null);
  const art = () => (
    <span className="pl-look">
      {field === "background" ? <BackdropThumb prefs={worn} background={worn.background} />
      : field === "font" ? <span className="pl-look__font chat-themed" data-font={worn.font}><span className="bubble">love u ♡</span></span>
      : field === "header" ? <span className="pl-look__font" data-header={worn.header}><span className="chat__name">you two</span></span>
      : <MiniBubbles theme={worn.theme ?? "lilac"} custom={worn.custom} bubble={worn.bubble ?? "lilac"} background="theme" words={["hi ♡", "hiii"]} />}
    </span>
  );
  return {
    worn,
    set,
    trying: Boolean(trying),
    /** A photo that's only tried on stays on this phone. */
    here: gate.on && prefs.background !== "photo",
    marks: (what, key) => gate.marks(theirs(what, key)),
    bar: trying && (
      <div className="pl-look-bar">
        <TryingOn name={extra.length > 1 ? "a new look" : name.replace(/[“”]/g, "")} onBack={back} onKeep={() => gate.may({ ok: false, reason: "look", name, art: art(), free: { words: "keep the look you have", act: back }, kept: stays })} />
      </div>
    ),
  };
}
