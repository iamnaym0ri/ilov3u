// Where the emoji and GIFs live: in the keyboard's own place, as tall as the keyboard. From the keyboard to them and back
// nothing above moves (keyboard.js holds the composer on whichever is higher); without it they rise and sink as the
// keyboard does, in its curve and its time. Searching, the keyboard comes over the dock's lower part and what was found
// stands above it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { SHOW_MS } from "../keyboard.js";
import { Layer } from "./EmojiText.jsx";
import "./dock.css";

/** What stays above the keyboard while searching: some of the found ones (`big`: GIFs), and still some of the chat above. */
const found = (tall, big) => Math.round(Math.max(118, Math.min(big ? 300 : 232, window.innerHeight - tall - (big ? 188 : 260))));

/**
 * `open`; `big`: what's in it needs more room while searching; `toKeys()`: whether it's closing because the field took the keyboard; `keys` from keyboard.js.
 * `children(dock)`: { searching }.
 */
export default function Dock({ open, big = false, toKeys, keys, label, children }) {
  const [there, setThere] = useState(open);
  const [tall, setTall] = useState(() => keys.tall());
  const [searching, setSearching] = useState(false);
  const root = useRef(null);
  const timer = useRef(0);
  if (open && !there) setThere(true);

  const place = useCallback((y, glide) => {
    const node = root.current;
    if (!node) return;
    node.dataset.glide = glide ? "" : "off";
    node.style.setProperty("--dock-y", `${y}px`);
  }, []);

  useLayoutEffect(() => {
    if (!there) return undefined;
    clearTimeout(timer.current);
    if (open) {
      const height = keys.tall();
      setTall(height);
      root.current?.style.setProperty("--dock-h", `${height}px`);
      if (root.current.dataset.up === undefined) {
        // Under the keyboard, it's simply there as the keyboard goes; without one it comes up from below.
        place(keys.up() ? 0 : height, false);
        void root.current.offsetHeight;
      }
      root.current.dataset.up = "";
      place(0, true);
      keys.dock(height);
      return undefined;
    }
    setSearching(false);
    const leave = (glide) => {
      place(glide ? keys.tall() : 0, glide);
      keys.dock(0);
      timer.current = setTimeout(() => setThere(false), glide ? SHOW_MS + 40 : 0);
    };
    if (!toKeys()) return void leave(true);
    // The keyboard comes over it; if none does (a keyboard of its own on the table), or it turns back, it sinks after all.
    timer.current = setTimeout(() => leave(!keys.up()), SHOW_MS + 60);
    return keys.listen((height) => {
      if (height || !timer.current) return;
      clearTimeout(timer.current);
      leave(true);
    });
  }, [open, there]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    clearTimeout(timer.current);
    keys.dock(0);
  }, [keys]);

  // Searching: up by what's found, the keyboard under it.
  useLayoutEffect(() => {
    if (!open || !there) return undefined;
    const rise = () => {
      const height = keys.tall();
      setTall(height);
      root.current?.style.setProperty("--dock-h", `${height}px`);
      const by = searching ? found(height, big) : 0;
      place(-by, true);
      keys.dock(height + by);
    };
    rise();
    return keys.listen((height) => height && rise());
  }, [searching, big, open, there, keys, place]);

  if (!there) return null;
  const typing = (event) => event.target.matches?.("input[type=search]");
  return (
    <Layer className="dock-layer">
      <div
        ref={root}
        className="dock"
        role="dialog"
        aria-label={label}
        data-dock=""
        data-searching={searching || undefined}
        onFocus={(event) => typing(event) && setSearching(true)}
        onBlur={(event) => typing(event) && setSearching(false)}
      >
        {children({ searching, tall })}
      </div>
    </Layer>
  );
}
