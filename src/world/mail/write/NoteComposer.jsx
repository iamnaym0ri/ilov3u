import { useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { useSendNote } from "../useMail.js";
import { NotePage } from "../papers/Page.jsx";
import { useMailPeople } from "../people.js";
import { Seg } from "../soft.jsx";
import { NOTE_FONTS, NOTE_PAPERS, NOTE_STICKERS, STICKERS_MAX } from "../../../../shared/letters.js";
import { fromLocalInput, localInput } from "../format.js";
import Desk, { StickerTray, TrayGrid, useStickers, withoutIds } from "./Desk.jsx";
import StickerLayer from "./StickerLayer.jsx";
import { Count } from "./LetterEditor.jsx";
import { useMailGate } from "../../plus/mailGate.jsx";
import { CutThumb, Hand, HandIcon, PaperIcon, StickersIcon, WhenIcon } from "./tools.jsx";
import { beforeItGoes } from "../../../shared/ask/hearBack.js";

// Writing a little note: the same desk as a letter's, with everything louder on it. A note is a sealed item through the
// core (useMail.js); the partner's phone gets a content push and words it itself.

const KINDS = [
  ["note", "little note"],
  ["surprise", "surprise"],
  ["update", "update"],
];
const WAYS = [
  ["now", "now"],
  ["at", "at a time"],
  ["surprise", "surprise me"],
];
const TITLE_MAX = 60;
const NOTE_MAX = 1000;
const fresh = () => ({ kind: "note", title: "", body: "", paper: "butter", font: "tidy", stickers: [], mode: "now", at: localInput(new Date(Math.ceil((Date.now() + 60 * 60_000) / 900_000) * 900_000)) });

export default function NoteComposer({ open, onClose, onSent }) {
  const send = useSendNote();
  const people = useMailPeople();
  const gate = useMailGate();
  const [draft, setDraft] = useState(fresh);
  const [tool, setTool] = useState("paper");
  const begun = useRef(false);
  if (open !== begun.current) {
    begun.current = open;
    if (open) {
      setDraft(fresh());
      setTool("paper");
    }
  }
  const put = (patch) => setDraft((current) => ({ ...current, ...patch }));
  const stage = useRef(null);
  const body = useRef(null);
  const time = useRef(null);
  const sticking = useStickers({ list: draft.stickers, setList: (stickers) => put({ stickers }), stage });
  const { mode, at } = draft;
  const hour = mode === "at" && at ? Number(at.slice(11, 13)) : null;
  const late = hour !== null && (hour < 8 || hour >= 22);
  const papers = useMemo(() => NOTE_PAPERS.map(({ key, label, free }) => ({ key, label, mark: gate.marks(free), art: <CutThumb paper={key} /> })), [gate.marks(false)]); // eslint-disable-line react-hooks/exhaustive-deps

  const trays = {
    paper: <TrayGrid key="paper" kind="cut" label="paper" value={draft.paper} onChange={(paper) => put({ paper })} options={papers} />,
    font: <TrayGrid key="font" kind="font" rows={3} label="handwriting" value={draft.font} onChange={(font) => put({ font })} options={NOTE_FONTS.map(({ key, label, free }) => ({ key, label, mark: gate.marks(free), art: <Hand note font={key}>hey, you!</Hand> }))} />,
    stickers: <StickerTray key="stickers" groups={NOTE_STICKERS.map((group) => ({ ...group, mark: gate.marks(group.free) }))} full={sticking.full} count={STICKERS_MAX} onAdd={sticking.add} />,
    when: (
      <div className="mail-when" key="when">
        <Seg className="mail-tabs--tall" label="When" value={mode} onChange={(next) => { haptic("selection"); put({ mode: next }); }} options={WAYS} />
        {mode === "at" ? (
          <label className="mail-when__date">
            <span>it lands at</span>
            <input ref={time} type="datetime-local" value={at} min={localInput(new Date())} onChange={(event) => put({ at: event.target.value })} />
          </label>
        ) : (
          <p className="mail-when__says">{mode === "now" ? "the title and the first line or two show on their lock screen. all of it waits in their notes." : "a random moment inside their notification hours, later today or tomorrow. even you won’t know."}</p>
        )}
        {late && mode === "at" && <p className="mail-when__hint">that’s outside their notification hours. it still arrives then, quietly.</p>}
        <div className="mail-when__kind">
          <span>it says it’s</span>
          <Seg label="Kind of note" value={draft.kind} onChange={(kind) => { haptic("selection"); put({ kind }); }} options={KINDS} />
        </div>
      </div>
    ),
  };
  const tools = [
    ["paper", "paper", <PaperIcon key="i" note paper={draft.paper} />],
    ["font", "hand", <HandIcon key="i" note font={draft.font} />],
    ["stickers", "stickers", <StickersIcon key="i" count={draft.stickers.length} />],
    ["when", "when", <WhenIcon key="i" on={mode !== "now"} />],
  ];
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title="a little note"
      saveLabel={mode === "now" ? "send ♡" : "schedule"}
      needs={[
        !draft.title.trim() && { at: () => stage.current?.querySelector('[aria-label="title"]'), say: "a few big words on top" },
        !draft.body.trim() && { at: body, say: "your note under it" },
        mode === "at" && !at && { at: time, say: "when it lands" },
      ]}
      so={mode === "now" ? "it can go" : "it’s on its way"}
      dirty={Boolean(draft.title.trim() || draft.body.trim() || draft.stickers.length)}
      fill
      onSave={async () => {
        const goes = await gate.look("note", draft); // (what isn't theirs yet asks here, once)
        if (!goes) return false;
        await beforeItGoes();
        const note = { kind: draft.kind, title: draft.title.trim(), body: draft.body.trimEnd(), paper: goes.paper, font: goes.font, stickers: withoutIds(goes.stickers), look: 2 };
        const result = await send.mutateAsync({ ...note, when: mode === "at" ? { mode: "at", at: fromLocalInput(at).toISOString() } : { mode } });
        onSent?.(result, { to: "partner", mode, draft: note });
      }}
    >
      <Desk kind="note" stage={stage} tools={tools} tool={tool} onTool={setTool} tray={trays[tool]} flying={sticking.flying} onBlank={() => sticking.setChosen(null)}>
        <NotePage
          note={{ ...draft, at: null }}
          signature={people.me.name}
          edit={{
            title: {
              value: draft.title,
              maxLength: TITLE_MAX,
              placeholder: "thinking of u",
              "aria-label": "title",
              enterKeyHint: "next",
              onChange: (event) => put({ title: event.target.value.replace(/\n/g, " ") }),
              onKeyDown: (event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                body.current?.focus();
              },
            },
            body: { refer: body, value: draft.body, maxLength: NOTE_MAX, placeholder: "hope your day is soft ♡", "aria-label": "the note", onChange: (event) => put({ body: event.target.value }) },
            layer: <StickerLayer stickers={draft.stickers} chosen={sticking.chosen} onLift={sticking.lift} onChange={sticking.change} onRemove={sticking.remove} />,
          }}
        />
        {draft.body.length > 700 && <Count value={draft.body.length} max={NOTE_MAX} />}
      </Desk>
    </EditSheet>
  );
}
