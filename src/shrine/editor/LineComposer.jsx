// Writing lines (shrine v3, round 2): the caption's and a pin's. The lines are where they're written: each is its
// own field, as tall as its words, and what's typed is in the draft (and on the live shrine) as it's typed, so
// there is no "add" to forget. Return goes to the next line; a pasted list becomes its lines. A line may have two
// halves (round 3, "open when": when, and what's inside), one under the other; Return goes through both.
import { useEffect, useLayoutEffect, useRef } from "react";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { haptic } from "../../lib/native.js";
import { Done, Icon } from "./parts.jsx";

/** The two halves of a line as it's being written: nothing is tidied, so no space is lost under the finger. */
const pairOf = (line) => {
  const at = line.indexOf(":");
  return at < 0 ? [line, ""] : [line.slice(0, at), line.slice(at + 1).replace(/^ /, "")];
};
const pairLine = (when, words) => (when || words ? `${when.replace(/:/g, "")}: ${words}` : "");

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
 * are (another one's: its first line is in front, and nothing takes the focus). `inside`: `{ ask, max, label }`, each
 * line has a second half.
 */
export function Lines({ lines: given, at, most, max, hint, onChange, ask, next = "another line", what = "line", typing, of = "", inside = null }) {
  const lines = given.length ? given : [""];
  const list = useRef(null);
  const names = useNames(lines);
  const wants = useRef(null); // the line that takes the keyboard once it's there
  const now = Math.min(at, lines.length - 1);
  const said = (line) => (inside ? pairOf(line).join("").trim() : line.trim());
  const written = lines.filter(said).length;
  const full = lines.length >= most;
  const fieldAt = (i) => list.current?.querySelectorAll("textarea[data-first]")[i];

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

  /** `half`: 0 the first (all there is, mostly), 1 what's inside. */
  const write = (i, raw, half = 0) => {
    const fancy = hadFancyLetters(raw);
    const parts = (fancy ? plainLetters(raw) : raw).split(/\r?\n/);
    if (inside) {
      const words = parts.join(" ");
      const [when, rest] = pairOf(lines[i]);
      const all = lines.slice();
      all[i] = half ? pairLine(when, words.slice(0, inside.max)) : pairLine(words.slice(0, max), rest);
      return onChange({ lines: all, at: i, hint: hint || fancy });
    }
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
    const empty = lines.findIndex((l) => !said(l));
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
  const onKeyDown = (event, i, half = 0) => {
    if (event.nativeEvent.isComposing) return;
    const other = inside && event.currentTarget.closest("li").querySelectorAll("textarea")[half ? 0 : 1];
    if (event.key === "Enter") {
      event.preventDefault();
      if (other && !half && said(lines[i])) other.focus({ preventScroll: true });
      else if (said(lines[i])) add(i);
      else event.currentTarget.blur();
    }
    if (event.key === "Backspace" && half && !event.currentTarget.value) {
      event.preventDefault();
      return void other.focus({ preventScroll: true });
    }
    if (event.key === "Backspace" && !said(lines[i]) && lines.length > 1) {
      event.preventDefault();
      cut(i, true);
    }
  };
  /** Left for good: an empty line goes with it. (Not while it only moves on to the next one.) */
  const onBlur = () =>
    setTimeout(() => {
      if (list.current?.contains(document.activeElement)) return;
      const kept = lines.filter(said);
      if (kept.length && kept.length < lines.length) {
        names.current = names.current.filter((_, i) => lines[i] !== undefined && said(lines[i]));
        onChange({ lines: kept, at: Math.min(now, kept.length - 1) });
      }
    }, 60);
  return (
    <>
      <ul ref={list} className="lines" data-pairs={Boolean(inside) || undefined} data-scrolls aria-label={what}>
        {lines.map((line, i) => (
          <li key={`${of}:${names.current[i]}`} data-on={i === now || undefined} data-typed>
            {inside ? (
              <div className="lines__pair">
                <Half first lead="open when" value={pairOf(line)[0]} ask={i ? "…" : ask} label={`${what} ${i + 1}`} max={max} onFocus={() => i !== at && onChange({ lines, at: i })} onBlur={onBlur} onWrite={(raw) => write(i, raw)} onKeyDown={(event) => onKeyDown(event, i)} />
                <Half value={pairOf(line)[1]} ask={i ? inside.next : inside.ask} label={`${inside.label} ${i + 1}`} max={inside.max} done={full} onFocus={() => i !== at && onChange({ lines, at: i })} onBlur={onBlur} onWrite={(raw) => write(i, raw, 1)} onKeyDown={(event) => onKeyDown(event, i, 1)} />
              </div>
            ) : (
              <label className="lines__field" data-words={`${line || (written || i ? next : ask)} `}>
                <textarea
                  data-first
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
            )}
            {!inside && max - line.length <= 20 && <small className="lines__left">{max - line.length}</small>}
            {typing && i === now ? (
              <Done show />
            ) : (
              (lines.length > 1 || said(line)) && (
                <button type="button" className="lines__cut" onClick={() => cut(i)} aria-label={`Take out: ${line || "the empty line"}`}>
                  <Icon name="cross" />
                </button>
              )
            )}
          </li>
        ))}
        {!full && lines.every(said) && (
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

/** One half of a line with two: `lead` stands before it, as on the envelope. */
function Half({ first = false, lead = null, value, ask, label, max, done = false, onWrite, ...rest }) {
  return (
    <label className={first ? "lines__when" : "lines__inside"}>
      {lead && <span>{lead}</span>}
      <span className="lines__grow" data-words={`${value || ask} `}>
        <textarea data-first={first || undefined} rows={1} value={value} placeholder={ask} maxLength={max} enterKeyHint={done ? "done" : "next"} autoCapitalize={first ? "none" : "sentences"} aria-label={label} onChange={(event) => onWrite(event.target.value)} {...rest} />
      </span>
      {max - value.length <= 20 && <small className="lines__left">{max - value.length}</small>}
    </label>
  );
}
