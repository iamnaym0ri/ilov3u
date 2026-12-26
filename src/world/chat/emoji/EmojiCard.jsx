// One of theirs up close: its picture, what it's called, who made it. It grows out of the one that was touched and goes
// back into it. While a finger rests on one in the list it only shows (`look`); let go, or tapped in a message, it stays,
// with what can be done with it: love it, and in the list also rename, move or delete.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNames } from "../../../lib/account.js";
import { useEmojiActions } from "../../../lib/emoji.js";
import { haptic } from "../../../lib/native.js";
import { ChatIcon } from "../parts.jsx";
import { useOurs } from "./EmojiText.jsx";
import { love, useKept } from "./keep.js";
import { NameField, NameSays, useName } from "./Name.jsx";
import "./card.css";

const OUT_MS = 190;
const GO = "cubic-bezier(.22, 1, .36, 1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const Heart = ({ on }) => (
  <svg viewBox="0 0 24 24" width="21" height="21" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20S3.4 14.6 3.4 8.8A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.6 2.1C20.6 14.6 12 20 12 20Z" />
  </svg>
);
const Move = () => (
  <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4v16M4 12h16M9.4 6.4 12 3.8l2.6 2.6M9.4 17.6l2.6 2.6 2.6-2.6M6.4 9.4 3.8 12l2.6 2.6M17.6 9.4l2.6 2.6-2.6 2.6" />
  </svg>
);

/**
 * `from`: the element it grows out of. `above`: a line on the screen it stands on (the list's top edge); without it,
 * it's over or under `from`. `look`: only shown, the finger still down. `onMove`: the list's; with it rename and delete too.
 */
export default function EmojiCard({ emoji, from, above, look = false, onMove, onGone, onClose }) {
  const root = useRef(null);
  const field = useRef(null);
  const names = useNames();
  const kept = useKept();
  const ours = useOurs();
  const { rename, remove } = useEmojiActions();
  const [doing, setDoing] = useState(null); // "rename" | "delete"
  const [error, setError] = useState("");
  const leaving = useRef(false);
  // The finger that let go may still give a click: it's not a tap beside the card.
  const stays = useRef(0);
  useEffect(() => {
    if (!look) stays.current = performance.now();
  }, [look]);
  const taken = ours.list.map((e) => e.name);
  const name = useName(emoji.name, taken, { own: emoji.name });
  const loved = kept.loved.includes(emoji.id);
  const by = emoji.mine ? "you made this one" : `${names.partner} made this one`;

  // Its place, and the way it comes from the one touched.
  const way = useRef("");
  const grown = useRef(false);
  useLayoutEffect(() => {
    const node = root.current;
    const start = from?.getBoundingClientRect?.();
    if (!node || !start) return;
    const [w, h] = [node.offsetWidth, node.offsetHeight];
    const safe = parseFloat(getComputedStyle(node).getPropertyValue("--ecard-safe")) || 0;
    const middle = start.left + start.width / 2;
    let left = Math.max(10, Math.min(window.innerWidth - w - 10, middle - w / 2));
    let top;
    if (above) {
      left = (window.innerWidth - w) / 2;
      top = above - h - 10;
    } else {
      top = start.top - h - 10;
      if (top < safe + 6) top = Math.min(window.innerHeight - h - 40, start.bottom + 10);
    }
    node.style.left = `${Math.round(left)}px`;
    node.style.top = `${Math.round(top)}px`;
    const face = node.firstElementChild.getBoundingClientRect();
    way.current = `translate3d(${middle - (left + w / 2)}px, ${start.top + start.height / 2 - (top + face.height / 2)}px, 0) scale(${Math.min(0.4, start.width / 130)})`;
    if (grown.current || still()) return;
    grown.current = true;
    node.firstElementChild.animate([{ transform: way.current, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], { duration: 340, easing: GO });
  }, [from, above, emoji.id]);

  function close(then) {
    if (leaving.current) return;
    leaving.current = true;
    document.activeElement?.blur?.();
    root.current?.setAttribute("data-leaving", "");
    if (!still()) root.current?.firstElementChild.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.45 }, { transform: way.current, opacity: 0 }], { duration: OUT_MS, easing: "cubic-bezier(.5, 0, .75, .3)", fill: "forwards" });
    setTimeout(() => {
      onClose();
      then?.();
    }, still() ? 0 : OUT_MS - 10);
  }
  useEffect(() => {
    const key = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const start = (what) => {
    haptic("light");
    setError("");
    if (what === "rename") name.type(emoji.name);
    setDoing(what);
  };
  async function save(event) {
    event.preventDefault();
    if (!name.ready || rename.isPending) return;
    try {
      await rename.mutateAsync({ emoji, name: name.name, taken });
      haptic("success");
      field.current?.blur();
      setDoing(null);
    } catch (e) {
      setError(e?.message ?? "that couldn’t be saved just now");
    }
  }
  const drop = () =>
    remove.mutate(emoji, {
      onError: () => setError("that couldn’t be deleted just now"),
      onSuccess: () => haptic("light"),
      onSettled: (_data, failed) => !failed && onGone?.(emoji),
    });

  return (
    <>
      {!look && <div className="ecard-veil" onClick={() => performance.now() - stays.current > 320 && close()} aria-hidden="true" />}
      <div ref={root} className="ecard" role="dialog" aria-label={`:${emoji.name}:`} data-look={look || undefined} data-doing={doing ?? undefined}>
        <div className="ecard__face">
          <span className="ecard__stage" key={emoji.id}>
            <img src={emoji.url} alt="" draggable="false" decoding="sync" />
          </span>
          {doing === "rename" ? (
            <form id="ecard-name" onSubmit={save}>
              <NameField ref={field} value={name.typed} onType={name.type} label="its new name" autoFocus />
            </form>
          ) : (
            <strong className="ecard__name">:{emoji.name}:</strong>
          )}
          {doing === "rename" ? <NameSays name={name} error={error} /> : <p className="ecard__by">{error || (doing === "delete" ? "messages keep its name" : by)}</p>}
        </div>
        <div className="ecard__acts" role="group" aria-label="what to do with it" key={doing ?? "all"}>
          {doing === "rename" ? (
            <>
              <button type="button" className="ecard__word" onClick={() => (field.current?.blur(), name.type(emoji.name), setDoing(null))}>
                not now
              </button>
              <button type="submit" form="ecard-name" className="ecard__word" data-main disabled={!name.ready || rename.isPending}>
                {rename.isPending ? "saving…" : "save"}
              </button>
            </>
          ) : doing === "delete" ? (
            <>
              <button type="button" className="ecard__word" onClick={() => setDoing(null)}>
                keep it
              </button>
              <button type="button" className="ecard__word" data-danger disabled={remove.isPending} onClick={drop}>
                {remove.isPending ? "deleting…" : "delete for you both"}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="ecard__act" data-act="love" aria-pressed={loved} aria-label={loved ? "take it out of your favourites" : "add to your favourites"} onClick={() => (haptic("light"), love(emoji.id, !loved))}>
                <Heart on={loved} />
                <span>{onMove ? (loved ? "loved" : "love it") : loved ? "in your favourites" : "add to favourites"}</span>
              </button>
              {onMove && (
                <>
                  <button type="button" className="ecard__act" onClick={() => start("rename")}>
                    <ChatIcon name="edit" size={21} />
                    <span>rename</span>
                  </button>
                  <button type="button" className="ecard__act" onClick={() => (haptic("light"), close(onMove))}>
                    <Move />
                    <span>move</span>
                  </button>
                  <button type="button" className="ecard__act" data-danger onClick={() => start("delete")}>
                    <ChatIcon name="trash" size={21} />
                    <span>delete</span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
