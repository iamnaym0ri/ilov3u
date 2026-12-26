// Writing lines (shrine v3, round 2): the caption's and a pin's. The lines are where they're written: each is its
// own field, as tall as its words, and what's typed is in the draft (and on the live shrine) as it's typed, so
// there is no "add" to forget. Return goes to the next line; a pasted list becomes its lines.
import { useEffect, useLayoutEffect, useRef } from "react";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { Done, Icon } from "./parts.jsx";

let made = 0;
/** A name for each line that stays with it while others come and go (they're only words, with no id of their own). */
function useNames(lines) {
  const names = useRef([]);
  const list = names.current;
  while (list.length < lines.length) list.push(`line-${(made += 1)}`);
  list.length = lines.length;
  return names;
}

/**
 * `lines` and `at` (the one being written) live in the draft: `onChange({ lines, at, hint })`. `most`: how many
 * lines; `max`: how long one may be; `ask`: what stands in the first, `next` in another; `of`: whose lines these
 * are (another one's: its first line is in front, and nothing takes the focus).
 */
export function Lines({ lines: given, at, most, max, hint, onChange, ask, next = "another line", what = "line", typing, of = "" }) {
  const lines = given.length ? given : [""];
  const list = useRef(null);
  const names = useNames(lines);
  const wants = useRef(null); // the line that takes the keyboard once it's there
  const now = Math.min(at, lines.length - 1);
  const written = lines.filter((l) => l.trim()).length;
  const full = lines.length >= most;
  const fieldAt = (i) => list.current?.querySelectorAll("textarea")[i];

  useLayoutEffect(() => {
    if (wants.current === null) return;
    const node = fieldAt(wants.current);
    wants.current = null;
    node?.focus({ preventScroll: true });
    node?.setSelectionRange(node.value.length, node.value.length);
  });
  // The one being written stays in sight in a long list.
  useEffect(() => {
    const node = fieldAt(now)?.closest("li");
    const box = list.current;
    if (!node || !box || box.scrollHeight <= box.clientHeight) return;
    if (node.offsetTop < box.scrollTop) box.scrollTop = node.offsetTop - 4;
    else if (node.offsetTop + node.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = node.offsetTop + node.offsetHeight - box.clientHeight + 4;
  }, [now, lines.length, of]);

  const write = (i, raw) => {
    const fancy = hadFancyLetters(raw);
    const parts = (fancy ? plainLetters(raw) : raw).split(/\r?\n/);
    // A pasted list: each of its lines in turn, as many as there's room for.
    const fresh = parts.slice(0, Math.max(1, most - lines.length + 1)).map((l) => l.slice(0, max));
    const all = lines.slice();
    all.splice(i, 1, ...fresh);
    if (fresh.length > 1) {
      names.current.splice(i + 1, 0, ...fresh.slice(1).map(() => `line-${(made += 1)}`));
      wants.current = i + fresh.length - 1;
    }
    onChange({ lines: all, at: i + fresh.length - 1, hint: hint || fancy });
  };
  /** A new line after `i`. (An empty one is there already: that one.) */
  const add = (i) => {
    const empty = lines.findIndex((l) => !l.trim());
    if (empty >= 0) {
      onChange({ lines, at: empty });
      wants.current = empty;
      if (empty === now) fieldAt(empty)?.focus({ preventScroll: true });
      return;
    }
    if (full) return void document.activeElement?.blur?.();
    haptic("selection");
    const all = lines.slice();
    all.splice(i + 1, 0, "");
    names.current.splice(i + 1, 0, `line-${(made += 1)}`);
    wants.current = i + 1;
    onChange({ lines: all, at: i + 1 });
  };
  const cut = (i, back = false) => {
    if (!back) haptic("light");
    const kept = lines.filter((_, j) => j !== i);
    names.current.splice(i, 1);
    const to = Math.max(0, Math.min(back ? i - 1 : now > i ? now - 1 : now, kept.length - 1));
    if (typing) wants.current = to;
    onChange({ lines: kept.length ? kept : [""], at: to });
  };
  const onKeyDown = (event, i) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (lines[i].trim()) add(i);
      else event.currentTarget.blur();
    }
    if (event.key === "Backspace" && !lines[i] && lines.length > 1) {
      event.preventDefault();
      cut(i, true);
    }
  };
  /** Left for good: an empty line goes with it. (Not while it only moves on to the next one.) */
  const onBlur = () =>
    setTimeout(() => {
      if (list.current?.contains(document.activeElement)) return;
      const kept = lines.filter((l) => l.trim());
      if (kept.length && kept.length < lines.length) {
        names.current = names.current.filter((_, i) => lines[i]?.trim());
        onChange({ lines: kept, at: Math.min(now, kept.length - 1) });
      }
    }, 60);
  return (
    <>
      <ul ref={list} className="lines" data-scrolls aria-label={what}>
        {lines.map((line, i) => (
          <li key={`${of}:${names.current[i]}`} data-on={i === now || undefined} data-typed>
            <label className="lines__field" data-words={`${line || (written || i ? next : ask)} `}>
              <textarea
                rows={1}
                value={line}
                placeholder={written || i ? next : ask}
                maxLength={max * most}
                enterKeyHint={full ? "done" : "next"}
                autoCapitalize="sentences"
                aria-label={`${what} ${i + 1}`}
                onFocus={() => i !== at && onChange({ lines, at: i })}
                onBlur={onBlur}
                onChange={(event) => write(i, event.target.value)}
                onKeyDown={(event) => onKeyDown(event, i)}
              />
            </label>
            {max - line.length <= 20 && <small className="lines__left">{max - line.length}</small>}
            {typing && i === now ? (
              <Done show />
            ) : (
              (lines.length > 1 || line.trim()) && (
                <button type="button" className="lines__cut" onClick={() => cut(i)} aria-label={`Take out: ${line || "the empty line"}`}>
                  <Icon name="cross" />
                </button>
              )
            )}
          </li>
        ))}
        {!full && lines.every((l) => l.trim()) && (
          <li key={`${of}:more`} className="lines__more">
            <button type="button" onPointerDown={(event) => typing && event.preventDefault()} onClick={() => add(lines.length - 1)}>
              <Icon name="plus" />
              {next}
            </button>
          </li>
        )}
      </ul>
      {hint && (
        <p className="tool-note" role="status">
          {FANCY_HINT}
        </p>
      )}
    </>
  );
}
