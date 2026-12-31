import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { useMyLetters, useSaveLetter } from "../useMail.js";
import { LetterPage } from "../papers/Page.jsx";
import { useMailPeople } from "../people.js";
import { Picks, Seg } from "../soft.jsx";
import { TopicIcon, WaxSeal } from "../stationery.jsx";
import { LETTER_FONTS, LETTER_STICKERS, OPEN_WHEN, OPEN_WHEN_MAX, PAPERS, SEALS, STICKERS_MAX, fontOf, paperOf, sealOf, topicOf } from "../../../../shared/letters.js";
import { localDay } from "../../../../shared/time.js";
import { dayItOpens, opensAtMidnight } from "../../../../shared/surprise.js";
import { usePartnerClock } from "../../../lib/session.js";
import Desk, { StickerTray, TrayGrid, useStickers, withIds, withoutIds } from "./Desk.jsx";
import StickerLayer from "./StickerLayer.jsx";
import { Hand, HandIcon, PaperIcon, SealIcon, SheetThumb, StickersIcon, WhenIcon } from "./tools.jsx";
import { useKept } from "./useKept.js";
import { useMailGate } from "../../plus/mailGate.jsx";
import { beforeItGoes } from "../../../shared/ask/hearBack.js";

// Writing a letter, or changing one: on the real page (Page.jsx), so what they see is what their partner opens, word for
// word and sticker for sticker. A letter is a sealed item through the core (useMail.js).

const KINDS = [
  ["note", "a letter"],
  ["open_when", "open when…"],
  ["birthday", "birthday"],
];
// What a letter keeps (shared/letters.js letterBody cuts anything longer).
const TITLE_MAX = 80;
const LETTER_MAX = 8000;
const NEW = { kind: "note", title: "", body: "", whenKey: "", openWhen: "", paper: "cream", seal: "heart", font: "hand", unlockAt: "", stickers: [] };
const TOPICS = [...OPEN_WHEN.map((topic) => [topic.key, topic.words, <TopicIcon key={topic.key} topic={topic.key} size={32} />]), ["own", "your own words", <TopicIcon key="own" topic="any" size={32} />]];

export default function LetterEditor({ open, letterId: asked = null, onClose, onSaved }) {
  // (While the sheet goes down it still is the letter it was.)
  const letterId = useKept(open, asked);
  const letters = useMyLetters(open && Boolean(letterId));
  const save = useSaveLetter();
  const people = useMailPeople();
  const gate = useMailGate();
  // A dated letter opens at 00:00 on its day where the partner is (phase 4c, the QC's F5).
  const clock = usePartnerClock();
  const existing = letterId ? letters.data?.find((letter) => letter.id === letterId) : null;
  const read = () =>
    existing
      ? {
          kind: existing.kind,
          title: existing.title,
          body: existing.body,
          whenKey: topicOf(existing.whenKey) ? existing.whenKey : existing.openWhen ? "own" : "",
          openWhen: topicOf(existing.whenKey) ? "" : (existing.openWhen ?? ""),
          paper: paperOf(existing.paper),
          seal: sealOf(existing.seal),
          font: fontOf(existing.font),
          unlockAt: existing.unlockAt && Date.parse(existing.unlockAt) > Date.now() ? dayItOpens(existing.unlockAt, clock.tz) : "",
          stickers: withIds(existing.stickers),
        }
      : NEW;
  const ready = !letterId || Boolean(existing);
  const [start, setStart] = useState(NEW);
  const [draft, setDraft] = useState(NEW);
  const [tool, setTool] = useState("paper");
  // Once each time it opens (and once more when the letter to change is there): something arriving meanwhile must
  // never put back what they already wrote or chose.
  const opened = open && ready ? (letterId ?? "new") : null;
  const begun = useRef(null);
  if (opened && begun.current !== opened) {
    begun.current = opened;
    const first = read();
    setStart(first);
    setDraft(first);
    setTool("paper");
  }
  useEffect(() => {
    if (!open) begun.current = null;
  }, [open]);

  const put = (patch) => setDraft((current) => ({ ...current, ...patch }));
  const stage = useRef(null);
  const body = useRef(null);
  const when = useRef(null);
  const sticking = useStickers({ list: draft.stickers, setList: (stickers) => put({ stickers }), stage });
  const own = draft.kind === "open_when" && draft.whenKey === "own";
  const plain = ({ stickers, ...rest }) => JSON.stringify([rest, stickers.map(({ key, x, y, size, turn }) => [key, x, y, size, turn])]);
  const dirty = useMemo(() => plain(draft) !== plain(start), [draft, start]);
  const today = localDay(new Date(), clock.tz);
  const pair = [people.me.initial, people.partner.initial];
  const shown = { ...draft, look: 2, from: "me", whenKey: own ? null : draft.whenKey || null, createdAt: existing?.createdAt ?? null, unlockAt: null };

  const trays = {
    paper: <TrayGrid key="paper" kind="paper" label="paper" value={draft.paper} onChange={(paper) => put({ paper })} options={PAPERS.map(({ key, label, free }) => ({ key, label, mark: gate.marks(free), art: <SheetThumb paper={key} pair={pair} /> }))} />,
    seal: <TrayGrid key="seal" kind="seal" rows={3} label="wax seal" value={draft.seal} onChange={(seal) => put({ seal })} options={SEALS.map(({ key, label, free }) => ({ key, label, mark: gate.marks(free), art: <WaxSeal seal={key} initial={people.me.initial} pair={pair} size={50} /> }))} />,
    font: <TrayGrid key="font" kind="font" rows={3} label="handwriting" value={draft.font} onChange={(font) => put({ font })} options={LETTER_FONTS.map(({ key, label, free }) => ({ key, label, mark: gate.marks(free), art: <Hand font={key}>dear you</Hand> }))} />,
    stickers: <StickerTray key="stickers" groups={LETTER_STICKERS.map((group) => ({ ...group, mark: gate.marks(group.free) }))} full={sticking.full} count={STICKERS_MAX} onAdd={sticking.add} />,
    when: (
      <div className="mail-when" key="when">
        <Seg className="mail-tabs--tall" label="Kind of letter" value={draft.kind} onChange={(kind) => { haptic("selection"); put({ kind }); }} options={KINDS} />
        {draft.kind === "open_when" ? (
          <Picks
            wide
            label="open when"
            value={draft.whenKey}
            onChange={(whenKey) => {
              put({ whenKey });
              if (whenKey === "own") requestAnimationFrame(() => when.current?.focus());
            }}
            options={TOPICS}
          />
        ) : (
          <p className="mail-when__says">{draft.kind === "birthday" ? "it wears a little cake on its tag. give it their day, and it waits for it." : "they can open it as soon as it lands. or let it wait:"}</p>
        )}
        <label className="mail-when__date">
          <span>keep it sealed until</span>
          <input type="date" value={draft.unlockAt} min={letterId ? undefined : today} onChange={(event) => put({ unlockAt: event.target.value })} />
          {draft.unlockAt && (
            <button type="button" onClick={() => put({ unlockAt: "" })}>
              no date
            </button>
          )}
        </label>
        <p className="mail-when__hint">{draft.unlockAt ? "they see it waiting, sealed, with its day on it. it opens at midnight where they are." : "no date: it’s theirs right away."}</p>
      </div>
    ),
  };
  const tools = [
    ["paper", "paper", <PaperIcon key="i" paper={draft.paper} />],
    ["seal", "seal", <SealIcon key="i" seal={draft.seal} initial={people.me.initial} pair={pair} />],
    ["font", "hand", <HandIcon key="i" font={draft.font} />],
    ["stickers", "stickers", <StickersIcon key="i" count={draft.stickers.length} />],
    ["when", "opens", <WhenIcon key="i" day={draft.unlockAt ? String(Number(draft.unlockAt.slice(8, 10))) : null} on={draft.kind !== "note"} />],
  ];
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title={letterId ? "change this letter" : "a new letter"}
      saveLabel={letterId ? "save" : "seal it ♡"}
      saveDisabled={!ready}
      needs={[
        !draft.title.trim() && { at: () => stage.current?.querySelector('[aria-label="title"]'), say: "how it begins" },
        !draft.body.trim() && { at: body, say: "your words" },
      ]}
      so={letterId ? "it’s saved" : "it can be sealed"}
      dirty={dirty}
      fill
      onSave={async () => {
        // What isn't theirs yet asks here, once: how it looks, then how many may wait.
        const was = letterId ? start : null;
        const dressed = await gate.look("letter", draft, was, { initial: people.me.initial, pair });
        const goes = dressed && (await gate.room("letter", dressed, was));
        if (!goes) return false;
        if (!letterId) await beforeItGoes();
        const stickers = withoutIds(goes.stickers);
        const words = { title: draft.title.trim(), body: draft.body.trimEnd() };
        const saved = await save.mutateAsync({
          id: letterId ?? undefined,
          ...words,
          kind: goes.kind,
          whenKey: goes.kind === "open_when" && !own ? goes.whenKey : null,
          openWhen: own ? goes.openWhen.trim() || null : null,
          paper: goes.paper,
          seal: goes.seal,
          font: goes.font,
          stickers,
          look: 2,
          // What an earlier letter carried besides its words stays with it.
          addins: existing?.addins,
          unlockAt: goes.unlockAt ? opensAtMidnight(goes.unlockAt, clock.tz).toISOString() : null,
        });
        onSaved?.(saved, { created: !letterId, unlockAt: goes.unlockAt, draft: { ...goes, ...words, stickers, look: 2 } });
      }}
    >
      {!ready ? (
        <p className="mail-hint mail-desk__wait">{letters.isError ? "that letter couldn’t load. try again?" : "opening it…"}</p>
      ) : (
        <Desk kind="letter" stage={stage} tools={tools} tool={tool} onTool={setTool} tray={trays[tool]} flying={sticking.flying} onBlank={() => sticking.setChosen(null)}>
          <LetterPage
            letter={shown}
            signature={people.me.name}
            pair={pair}
            edit={{
              title: {
                value: draft.title,
                maxLength: TITLE_MAX,
                placeholder: "for you, on a quiet day",
                "aria-label": "title",
                enterKeyHint: "next",
                onChange: (event) => put({ title: event.target.value.replace(/\n/g, " ") }),
                onKeyDown: (event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  body.current?.focus();
                },
              },
              body: { refer: body, value: draft.body, maxLength: LETTER_MAX, placeholder: "dear you,", "aria-label": "the letter", onChange: (event) => put({ body: event.target.value }) },
              when: own ? { ref: when, value: draft.openWhen, maxLength: OPEN_WHEN_MAX, placeholder: "the bus is late again", "aria-label": "open when… (it shows on the envelope)", onChange: (event) => put({ openWhen: event.target.value }) } : null,
              layer: <StickerLayer stickers={draft.stickers} chosen={sticking.chosen} onLift={sticking.lift} onChange={sticking.change} onRemove={sticking.remove} />,
            }}
          />
          {draft.body.length > LETTER_MAX * 0.8 && <Count value={draft.body.length} max={LETTER_MAX} />}
        </Desk>
      )}
    </EditSheet>
  );
}

/** How much is left to write, once it matters. */
export const Count = ({ value, max }) => (
  <span className="mail-count" data-near={value > max * 0.9 || undefined}>
    {value}/{max}
  </span>
);
