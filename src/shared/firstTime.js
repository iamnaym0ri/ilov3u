// Entrances that count or walk in are for the first look only: coming back to a page a minute later, everything
// is where it was. Remembered while the app is open, never saved.
import { useEffect, useState } from "react";

const met = new Set();

/** Is this the first time `key` is on screen since the app was opened? (No key: never.) */
export function useFirstTime(key) {
  const [first] = useState(() => Boolean(key) && !met.has(key));
  useEffect(() => {
    if (key) met.add(key);
  }, [key]);
  return first;
}
