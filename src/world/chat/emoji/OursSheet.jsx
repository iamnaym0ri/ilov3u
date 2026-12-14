// The "ours" tab (request 409), first in the chat's picker: the couple's own emoji, a "+ make one"
// tile, and, held, a little bar to rename or delete one (either of them may). A tap puts `:name:`
// in the message. Empty, it says something sweet and offers to make the first one.
import { useRef, useState } from "react";
import { emojiAllowed, emojiLimit, emojiName, nameProblem } from "../../../../shared/emoji.js";
import { LIMITS_ON } from "../../../../shared/limits.js";
import { useEmojiActions } from "../../../lib/emoji.js";
import { haptic } from "../../../lib/native.js";
import { openPaywall } from "../../plus/open.js";
import { usePaid } from "../../plus/usePlus.js";
import { ChatIcon } from "../parts.jsx";
import { useOurs } from "./EmojiText.jsx";
import MakeEmoji from "./MakeEmoji.jsx";

const HOLD_MS = 450;

function Tile({ emoji, onPick, onHold }) {
  const timer = useRef(0);
  const held = useRef(false);
  const start = () => {
    held.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      held.current = true;
      haptic("medium");
      onHold(emoji);
    }, HOLD_MS);
  };
  const stop = () => clearTimeout(timer.current);
  return (
    <button
      type="button"
      className="ours-tile"
      aria-label={`:${emoji.name}:`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => {
        event.preventDefault();
        stop();
        held.current = true;
        onHold(emoji);
      }}
      onClick={() => {
        if (held.current) return void (held.current = false);
        onPick(emoji);
      }}
    >
      <img src={emoji.url} alt="" draggable="false" />
      <span>:{emoji.name}:</span>
    </button>
  );
}

function HeldBar({ emoji, taken, onDone }) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState(emoji.name);
  const [error, setError] = useState("");
  const { rename, remove } = useEmojiActions();
  const problem = naming ? nameProblem(name, taken.filter((n) => n !== emoji.name)) : null;
  if (naming)
    return (
      <div className="ours-menu">
        <img src={emoji.url} alt="" />
        <label className="make-emoji__name" style={{ flex: 1 }}>
          :
          <input value={name} onChange={(event) => setName(emojiName(event.target.value))} aria-label="its new name" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20} autoFocus />
          :
        </label>
        <button
          type="button"
          className="make-emoji__quiet"
          disabled={Boolean(problem) || rename.isPending}
          onClick={() =>
            rename.mutate({ emoji, name, taken }, { onSuccess: () => (haptic("success"), onDone()), onError: (e) => setError(e?.message ?? "that couldn’t be saved just now") })
          }
        >
          save
        </button>
        {(problem || error) && <p className="make-emoji__error" style={{ flexBasis: "100%" }}>{problem || error}</p>}
      </div>
    );
  return (
    <div className="ours-menu">
      <img src={emoji.url} alt="" />
      <strong>:{emoji.name}:</strong>
      <button type="button" className="make-emoji__quiet" onClick={() => setNaming(true)}>
        rename
      </button>
      <button type="button" className="make-emoji__quiet" disabled={remove.isPending} onClick={() => remove.mutate(emoji, { onSuccess: () => (haptic("light"), onDone()) })}>
        delete
      </button>
      <button type="button" className="make-emoji__quiet" aria-label="done" onClick={onDone}>
        <ChatIcon name="close" size={14} />
      </button>
    </div>
  );
}

export default function OursSheet({ onPick, onClose }) {
  const ours = useOurs();
  const paid = usePaid();
  const [making, setMaking] = useState(false);
  const [held, setHeld] = useState(null);
  const [hint, setHint] = useState("");
  const taken = ours.list.map((e) => e.name);
  const limit = emojiLimit({ on: LIMITS_ON, paid });
  function startMaking() {
    if (!emojiAllowed(ours.list.length, { on: LIMITS_ON, paid })) {
      if (!openPaywall("emoji")) setHint(`you two have ${limit}, the most there’s room for ♡`);
      return;
    }
    setHint("");
    setMaking(true);
  }
  if (making) return <MakeEmoji taken={taken} onClose={() => setMaking(false)} onMade={() => setMaking(false)} />;
  return (
    <div className="sheet sheet--ours" role="dialog" aria-label="our emoji">
      <div className="sheet__bar">
        <h2 className="sheet__title">our emoji ♡</h2>
        <button type="button" className="sheet__close" aria-label="Close" onClick={onClose}>
          <ChatIcon name="close" size={18} />
        </button>
      </div>
      {held && <HeldBar key={held.id} emoji={held} taken={taken} onDone={() => setHeld(null)} />}
      {hint && <p className="ours-count">{hint}</p>}
      <div className="ours-grid">
        {ours.list.length === 0 && !ours.loading && (
          <p className="ours-empty">
            no emoji of your own yet ♡
            <small>make one from a photo or a doodle. only you two will ever see it.</small>
          </p>
        )}
        <button type="button" className="ours-tile ours-tile--make" onClick={startMaking}>
          <b>+</b>
          {ours.list.length ? "make one" : "make your first one"}
        </button>
        {ours.list.map((emoji) => (
          <Tile key={emoji.id} emoji={emoji} onPick={onPick} onHold={setHeld} />
        ))}
      </div>
    </div>
  );
}
