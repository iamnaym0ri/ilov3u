// Settings > photos & videos: how full the two of them are, and what of theirs takes the most, to make some room without
// scrolling through a year of chat. Only one's own can go (the other one has the same page), only what's chosen, and only
// after a yes. Behind LIMITS_ON and PLUS_ON (MeSection.jsx); the row to it stands in settings from 80 % on.
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LIMITS_ON, PLUS_ON, STORAGE_LIMITS, sizeWords } from "../../../shared/limits.js";
import { useNames } from "../../lib/account.js";
import { deleteMessages } from "../../lib/chat.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { fromStore } from "../../lib/fromStore.js";
import { keptMap } from "../../lib/kept.js";
import { itemFileUrl } from "../../lib/media.js";
import { haptic } from "../../lib/native.js";
import { roomChanged } from "../../lib/room.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { Group, Note, Row, Screen } from "../me/parts.jsx";
import { everyItem, heaviest } from "./heaviest.js";
import { openPaywall } from "./open.js";
import { fullWords, useRoom } from "./room.jsx";
import RoomArt from "./RoomArt.jsx";
import "./room.css";

const SHOWN = 60;
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const many = (n, one, more) => (n === 1 ? one : more.replace("%", n));

function useHeaviest() {
  return useQuery({
    queryKey: ["core", "chat", "heaviest"],
    enabled: coreAvailable(),
    queryFn: async () => {
      const core = defaultCore();
      const kept = keptMap(await core.items({ kinds: ["memory"] }));
      return heaviest(await everyItem((page) => core.items(page)), new Set([...kept].filter(([, record]) => record.newest).map(([parent]) => parent)));
    },
    ...fromStore(["chat", "memory"]),
  });
}

export default function RoomPage() {
  if (!LIMITS_ON || !PLUS_ON) return null;
  return <Page />;
}

function Page() {
  const queryClient = useQueryClient();
  const { partner } = useNames();
  const { use, paid } = useRoom();
  const list = useHeaviest();
  const [chosen, setChosen] = useState(() => new Set());
  const [shown, setShown] = useState(SHOWN);
  const [sure, setSure] = useState(false);
  const [note, setNote] = useState("");
  const all = list.data ?? [];
  const picked = all.filter((one) => chosen.has(one.id));
  const size = picked.reduce((sum, one) => sum + one.size, 0);
  // What the sheet asks about (it keeps its words while it goes away).
  const asked = useRef(picked);
  if (picked.length) asked.current = picked;
  const n = asked.current.length;
  const kept = asked.current.filter((one) => one.kept).length;

  const tap = (id) => {
    haptic("selection");
    setNote("");
    setChosen((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  };
  const clear = async () => {
    const ids = picked.map((one) => one.id);
    const went = await deleteMessages(queryClient, ids);
    if (!went) throw new Error("that didn’t go through. try again?");
    haptic("success");
    setChosen(new Set());
    roomChanged(queryClient, size);
    await list.refetch();
    setNote(went < ids.length ? "some of them didn’t go. try those again?" : `${sizeWords(size)} of room again ♡`);
  };

  return (
    <Screen title="photos & videos" subtitle="what you sent in the chat, the biggest first" className="pl-room">
      <div className="app-card pl-room__card">
        <p className="pl-room__words">
          <b>{use ? sizeWords(use.bytes) : "…"}</b> of {sizeWords(use?.limit ?? STORAGE_LIMITS.free)}, for the two of you
        </p>
        <span className="pl-room__bar" aria-hidden="true">
          <i data-full={use?.over || undefined} style={{ transform: `scaleX(${use ? Math.min(1, Math.max(0.02, use.bytes / use.limit)) : 0})` }} />
        </span>
        {picked.length ? (
          <button type="button" className="btn btn--primary pl-room__go" onClick={() => setSure(true)}>
            delete {picked.length} · {sizeWords(size)}
          </button>
        ) : (
          <p className="pl-room__small">{note || (use?.over ? "new photos and videos wait until there’s room. everything here stays." : "tap what can go. everything else stays.")}</p>
        )}
      </div>
      {all.length > 0 && (
        <ul className="pl-room__grid" aria-label="what you sent">
          {all.slice(0, shown).map((one) => (
            <li key={one.id}>
              <button
                type="button"
                className="pl-room__one"
                aria-pressed={chosen.has(one.id)}
                aria-label={`${one.seconds ? `video, ${clock(one.seconds)}` : many(one.parts, "photo", "% photos")}, ${sizeWords(one.size)}${one.kept ? ", in our memories" : ""}`}
                onClick={() => tap(one.id)}
              >
                <img src={itemFileUrl(one.id, "thumb", one.part)} alt="" loading="lazy" decoding="async" draggable="false" />
                <span className="pl-room__size">{sizeWords(one.size)}</span>
                {(one.seconds > 0 || one.parts > 1) && <span className="pl-room__what">{one.seconds ? clock(one.seconds) : one.parts}</span>}
                <svg className="pl-room__tick" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="m7.6 12.3 3 3 5.8-6.2" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.isSuccess && !all.length && <Note>nothing of yours takes any room yet ♡</Note>}
      {all.length > 0 && <Note>{partner}’s are theirs to delete, on their own phone.</Note>}
      {all.length > shown && (
        <Group>
          <Row onClick={() => setShown((n) => n + SHOWN)} label="show more" more />
        </Group>
      )}
      {!paid && (
        <Group>
          <Row onClick={() => openPaywall("room", use?.over ? { ...fullWords(), art: <RoomArt size={84} /> } : {})} icon="sparkle" tone="butter" label={`${sizeWords(STORAGE_LIMITS.paid)} with ilov3u plus`} hint="one of you pays. you both get plus." more />
        </Group>
      )}
      <EditSheet open={sure} title={many(n, "delete this one?", "delete these %?")} onClose={() => setSure(false)} saveLabel="Delete" onSave={clear}>
        <p className="me-sheet-text">
          {many(n, "it goes", "they go")} from the chat for both of you, and can’t come back.
          {kept > 0 && ` ${many(kept, n === 1 ? "it’s" : "one of them is", "% of them are")} in our memories, and ${kept === 1 ? "goes" : "go"} from there too.`}
        </p>
      </EditSheet>
    </Screen>
  );
}
