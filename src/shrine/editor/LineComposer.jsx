// Writing lines (shrine v3): the caption's and a pin's. One line at a time in a field that stands right above
// the keyboard, the rest listed under it; what's typed is in the draft (and on the live shrine) as it's typed,
// so there is no "add" to forget. Return goes to the next line; a pasted list becomes its lines.
import { useLayoutEffect, useRef } from "react";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { Done, Icon } from "./parts.jsx";

/**
 * `lines` and `at` (the one being written) live in the draft: `onChange({ lines, at, hint })`. `most`: how many
 * lines; `max`: how long one may be. Returns the field and the list, so a tool can put each where it belongs.
 */
export function useLines({ lines, at, most, max, hint, onChange, ask, next = "another line", what = "line", typing }) {
  const field = useRef(null);
  const list = useRef(null);
  const now = Math.min(at, Math.max(0, lines.length - 1));
  const value = lines[now] ?? "";
  const full = lines.length >= most;

  const write = (raw) => {
    const fancy = hadFancyLetters(raw);
    const parts = (fancy ? plainLetters(raw) : raw).split(/\r?\n/);
    const rest = lines.slice();
    // A pasted list: each of its lines in turn, as many as there's room for.
    const room = most - rest.length + (rest.length ? 1 : 0);
    const fresh = parts.slice(0, Math.max(1, room)).map((l) => l.slice(0, max));
    rest.splice(now, rest.length ? 1 : 0, ...fresh);
    onChange({ lines: rest, at: now + fresh.length - 1, hint: hint || fancy });
  };
  const goTo = (i, focus = typing) => {
    // An empty line left behind goes with it.
    const kept = lines.filter((l, j) => j === i || l.trim());
    onChange({ lines: kept.length ? kept : [""], at: lines.slice(0, i).filter((l) => l.trim()).length });
    if (focus) field.current?.focus({ preventScroll: true });
  };
  /** A new line: after the one being written (return), or at the end (the "another" under the list). */
  const add = (after = lines.length - 1) => {
    const kept = lines.slice(0, after + 1).filter((l) => l.trim());
    const rest = lines.slice(after + 1).filter((l) => l.trim());
    if (kept.length + rest.length >= most) return;
    onChange({ lines: [...kept, "", ...rest], at: kept.length });
    field.current?.focus({ preventScroll: true });
  };
  const remove = (i) => {
    const kept = lines.filter((_, j) => j !== i);
    haptic("light");
    onChange({ lines: kept, at: Math.max(0, Math.min(now > i ? now - 1 : now, kept.length - 1)) });
  };
  const onKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (!value.trim()) return;
      // Full: the keyboard goes and the list says so (on to the next line, their words would land behind its own).
      if (!full) add(now);
      else field.current?.blur();
    }
    if (event.key === "Backspace" && !value && lines.length > 1) {
      event.preventDefault();
      const kept = lines.filter((_, j) => j !== now);
      onChange({ lines: kept, at: Math.max(0, now - 1) });
    }
  };
  // On to another line: the field shows its end.
  useLayoutEffect(() => {
    const node = field.current;
    if (node) node.scrollTop = node.scrollHeight;
    list.current?.querySelector("[data-on]")?.scrollIntoView?.({ block: "nearest" });
  }, [now, lines.length]);

  const left = max - value.length;
  return {
    field: (
      <div className="tool-field">
        <textarea
          ref={field}
          className="tool-input tool-input--lines"
          rows={2}
          value={value}
          placeholder={lines.some((l) => l.trim()) && !value ? next : ask}
          onChange={(event) => write(event.target.value)}
          onKeyDown={onKeyDown}
          enterKeyHint="next"
          autoCapitalize="sentences"
          aria-label={`${what} ${now + 1}`}
        />
        {left <= 20 && <small className="tool-left">{left}</small>}
        <Done show={typing} />
      </div>
    ),
    list: (
      <ul ref={list} className="tool-lines" data-sheet-no-drag>
        {hint && (
          <li className="tool-note" role="status">
            {FANCY_HINT}
          </li>
        )}
        {lines.map((line, i) =>
          line.trim() || (i === now && lines.length > 1) ? (
            <li key={i} data-on={i === now || undefined}>
              <button type="button" className="tool-lines__line" aria-pressed={i === now} onClick={() => goTo(i, true)}>
                {line.trim() || <i>{next}</i>}
              </button>
              {(lines.length > 1 || line.trim()) && (
                <button type="button" className="tool-lines__cut" onClick={() => remove(i)} aria-label={`Take out: ${line || "the empty line"}`}>
                  <Icon name="cross" />
                </button>
              )}
            </li>
          ) : null,
        )}
        {!full && lines.some((l) => l.trim()) && value.trim() && (
          <li>
            <button type="button" className="tool-lines__more" onClick={() => add()}>
              <Icon name="plus" /> {next}
            </button>
          </li>
        )}
        {full && <li className="tool-help">{`${most} are as many as fit`}</li>}
      </ul>
    ),
  };
}
