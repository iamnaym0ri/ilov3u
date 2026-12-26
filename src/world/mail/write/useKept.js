import { useRef } from "react";

/** `value` as it was when `open` was last true: what closes still shows what it was. */
export function useKept(open, value) {
  const kept = useRef(value);
  if (open) kept.current = value;
  return kept.current;
}
