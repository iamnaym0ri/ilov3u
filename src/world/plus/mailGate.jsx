// The gate for what they write: a little note, a letter, the jar. Everything on the desk can be tried on and written on;
// only sending asks, once, about everything plus on the page at the same time. The free way sends the very same words.
// `look` gives the draft as it may go (or null: they closed the page and are still writing), `room` the same for how many
// letters may wait and how full the jar may get. With the limits off both hand back what they got.
import { useCoreItems } from "../../lib/coreItems.js";
import { FREE_LIMITS, LIMITS_ON, PLUS_ON, countLimits, newPlus } from "../../../shared/limits.js";
import { LETTER_FONTS, LETTER_STICKERS, NOTE_FONTS, NOTE_PAPERS, NOTE_STICKERS, PAPERS, SEALS, fontOf, noteFontOf } from "../../../shared/letters.js";
import { JarMini } from "../mail/Jar.jsx";
import { WaxSeal } from "../mail/stationery.jsx";
import { Sticker } from "../mail/stickers/Sticker.jsx";
import { CutThumb, Hand, SheetThumb } from "../mail/write/tools.jsx";
import { usePlusGate } from "./gate.jsx";

const labelIn = (list, key) => list.find((one) => one.key === key)?.label ?? "";
const freeOnes = (groups) => new Set(groups.filter((group) => group.free).flatMap((group) => group.items));
/** The one after so many. */
const NTH = ["first", "second", "third", "fourth", "fifth", "sixth"];
const PASS = Object.freeze({ marks: () => false, look: async (what, draft) => draft, room: async (what, draft) => draft });

/** The way it goes without plus: what isn't theirs turns into what it was before, or the first free one. */
function plain(what, draft, before, extra) {
  const note = what === "note";
  const mine = new Set((before?.stickers ?? []).map((s) => s.key));
  const free = freeOnes(note ? NOTE_STICKERS : LETTER_STICKERS);
  return {
    ...draft,
    ...(extra.includes("paper") ? { paper: before?.paper ?? (note ? "butter" : "cream") } : {}),
    ...(extra.includes("seal") ? { seal: before?.seal ?? "heart" } : {}),
    ...(extra.includes("font") ? { font: before?.font ?? (note ? "tidy" : "hand") } : {}),
    ...(extra.includes("stickers") ? { stickers: draft.stickers.filter((s) => free.has(s.key) || mine.has(s.key)) } : {}),
  };
}

function wordsFor(what, draft, extra, { initial, pair, saving }) {
  const note = what === "note";
  const go = saving ? "save it" : note ? "send it" : "seal it";
  const art = {
    paper: () => <span className={note ? "pl-cut" : "pl-sheet"}>{note ? <CutThumb paper={draft.paper} /> : <SheetThumb paper={draft.paper} pair={pair} />}</span>,
    seal: () => <WaxSeal seal={draft.seal} initial={initial} pair={pair} size={74} />,
    font: () => <span className="pl-hand"><Hand note={note} font={draft.font}>{note ? "hey, you!" : "dear you"}</Hand></span>,
    stickers: () => <span className="pl-stick"><Sticker name={draft.stickers.find((s) => !freeOnes(note ? NOTE_STICKERS : LETTER_STICKERS).has(s.key))?.key} /></span>,
  }[extra[0]]();
  if (extra.length > 1) return { name: `the way this ${what} looks`, art, instead: `${go} on ${note ? "a plain note" : "plain paper"}` };
  const said = {
    paper: () => ({ name: note ? `the ${labelIn(NOTE_PAPERS, draft.paper)} note` : `the ${labelIn(PAPERS, draft.paper)} paper`, instead: `${go} on ${note ? "the butter note" : "cream paper"}` }),
    seal: () => ({ name: `the ${labelIn(SEALS, draft.seal)} seal`, instead: `${go} with the heart` }),
    font: () => ({ name: `the ${labelIn(note ? NOTE_FONTS : LETTER_FONTS, note ? noteFontOf(draft.font) : fontOf(draft.font))} handwriting`, instead: `${go} in ${note ? "tidy" : "the first"} handwriting` }),
    stickers: () => ({ name: "this sticker", instead: `${go} without it` }),
  }[extra[0]]();
  return { ...said, art };
}

function useGated() {
  const plus = usePlusGate();
  const items = useCoreItems();
  return {
    marks: plus.marks,
    /** `what`: "note" | "letter"; `before`: the letter as it was saved, when it's being changed. */
    async look(what, draft, before = null, people = {}) {
      const extra = plus.on ? newPlus(what, draft, before) : [];
      if (!extra.length) return draft;
      const how = await plus.ask({ reason: what, ...wordsFor(what, draft, extra, { ...people, saving: Boolean(before) }) });
      return how === "plus" ? draft : how === "free" ? plain(what, draft, before, extra) : null;
    },
    /** `what`: "letter" (a new one, or one that starts to wait) | "jar". */
    async room(what, draft, before = null) {
      if (!plus.on) return draft;
      const { counts } = countLimits(items.data ?? [], { on: false });
      if (what === "jar") {
        if (counts.jarNotes < FREE_LIMITS.jarNotes) return draft;
        const how = await plus.ask({ reason: "jar", name: `note ${FREE_LIMITS.jarNotes + 1} in the jar`, art: <JarMini size={70} />, instead: "keep it for later" });
        return how === "plus" ? draft : null;
      }
      if (draft.kind === "open_when" && before?.kind !== "open_when" && counts.openWhen >= FREE_LIMITS.openWhen) {
        const how = await plus.ask({ reason: "letter:open", name: `a ${NTH[FREE_LIMITS.openWhen]} “open when”`, art: <WaxSeal seal="heart" size={74} />, instead: "send it as a letter" });
        if (how !== "plus") return how === "free" ? { ...draft, kind: "note", whenKey: "", openWhen: "" } : null;
      }
      if (draft.unlockAt && !before?.unlockAt && counts.lockedLetters >= FREE_LIMITS.lockedLetters) {
        const how = await plus.ask({ reason: "letter:wait", name: `a ${NTH[FREE_LIMITS.lockedLetters]} letter that waits`, art: <WaxSeal seal="heart" size={74} />, instead: "send it without a date" });
        if (how !== "plus") return how === "free" ? { ...draft, unlockAt: "" } : null;
      }
      return draft;
    },
  };
}
/** (Which of the two is a constant per build.) */
export const useMailGate = LIMITS_ON && PLUS_ON ? useGated : () => PASS;
