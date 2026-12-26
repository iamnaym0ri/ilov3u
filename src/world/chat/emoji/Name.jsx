// Its name, typed where it's read: `:nap:`. What fits in one is said as they type, kindly and one thing at a time, never
// after; a space becomes a _ under their finger, a capital a small letter.
import { useCallback, useState } from "react";
import { EMOJI_NAME, emojiName } from "../../../../shared/emoji.js";

const LONGEST = 20;
/** What was typed as a name could be, while it's being typed (a space at the end counts). */
const asTyped = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

/** @returns { name, type(value), ready, tone, says }: `name` as it'll be saved, `says` the line under it. */
export function useName(first, taken, { own = null, good = "" } = {}) {
  const [typed, setTyped] = useState(() => asTyped(first ?? ""));
  const [lost, setLost] = useState(false); // something they typed can't be in a name
  const type = useCallback((value) => {
    const next = asTyped(value);
    const plain = String(value).normalize("NFKD").replace(/[̀-ͯ]/g, "");
    setLost(/[^a-zA-Z0-9_\s-]/.test(plain));
    setTyped(next.slice(0, LONGEST));
  }, []);
  // `nap_` with a space still to go on from is saved as `nap`.
  const name = typed.length > 2 ? emojiName(typed.replace(/_+$/, "")) || typed : typed;
  const there = name !== own && taken.includes(name);
  const ready = EMOJI_NAME.test(name) && !there;
  const says = lost
    ? "only letters, numbers and _"
    : !typed
      ? "what do you two call it?"
      : typed.length < 2
        ? "one more letter ♡"
        : there
          ? "you two have one called that"
          : typed.length >= LONGEST
            ? "that’s as long as a name gets"
            : good;
  return { typed, name, type, ready, says, tone: there ? "no" : lost ? "hint" : ready ? "good" : "hint" };
}

/** The field itself, between its two colons, as wide as the name. */
export function NameField({ ref, value, onType, label = "its name", ...rest }) {
  return (
    <span className="ename">
      <i aria-hidden="true">:</i>
      <span className="ename__in" data-words={value || "name"}>
        <input
          ref={ref}
          size={1}
          value={value}
          placeholder="name"
          onChange={(event) => onType(event.target.value)}
          aria-label={label}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          {...rest}
        />
      </span>
      <i aria-hidden="true">:</i>
    </span>
  );
}
/** The line under it: always there, so nothing moves as it speaks. */
export const NameSays = ({ name, error, children }) => (
  <p className="ename__says" data-tone={error ? "no" : name.tone} role="status">
    <span key={error || name.says}>{error || name.says}</span>
    {!error && name.tone === "good" && children}
  </p>
);
