import { useEffect, useState } from "react";

/**
 * Types each line, pauses, deletes it and moves to the next, like the `typewriter-effect` package
 * the source app used (same option names, only the ones the profile card sets). Kept local so the
 * shrine needs no extra dependency.
 */
export default function Typewriter({ options }) {
  const {
    strings = [],
    loop = true,
    delay = 42,
    deleteSpeed = 18,
    pauseFor = 2200,
    cursor = "▍",
    wrapperClassName,
    cursorClassName,
  } = options;
  const [state, setState] = useState({ line: 0, length: 0, deleting: false });
  const text = strings[state.line] ?? "";

  useEffect(() => {
    if (!strings.length) return undefined;
    const { line, length, deleting } = state;
    const lastLine = line === strings.length - 1;
    if (!deleting && length === text.length && lastLine && !loop) return undefined;
    let wait = deleting ? deleteSpeed : delay;
    let next;
    if (!deleting && length < text.length) next = { line, length: length + 1, deleting };
    else if (!deleting) {
      wait = pauseFor;
      next = { line, length, deleting: true };
    } else if (length > 0) next = { line, length: length - 1, deleting };
    else next = { line: (line + 1) % strings.length, length: 0, deleting: false };
    const timer = setTimeout(() => setState(next), wait);
    return () => clearTimeout(timer);
  }, [state, strings.length, text.length, loop, delay, deleteSpeed, pauseFor]);

  return (
    <span aria-hidden="true">
      <span className={wrapperClassName}>{text.slice(0, state.length)}</span>
      <span className={cursorClassName}>{cursor}</span>
    </span>
  );
}
