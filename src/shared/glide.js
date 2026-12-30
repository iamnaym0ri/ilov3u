// From one section to the next: the page glides over, the tab bar and the pet that stands on it stay where they are
// (styles/app-shell.css, "glide"). The browser holds a picture of the old page while the new one is put together; where it can't
// (iOS 17), or without motion, the new page simply comes in as before.
import { still } from "./edit/motion.js";

let there = null; // the new page stands: go
let running = null;

/** On its way right now. */
export const gliding = () => Boolean(running);

/** The frame says so once the new page is in its place (AppFrame.jsx). */
export function arrived() {
  there?.();
  there = null;
}

/** `go` changes the section. */
export function glide(go) {
  arrived();
  if (typeof document.startViewTransition !== "function" || still() || document.hidden) return go();
  const root = document.documentElement;
  let one;
  try {
    root.dataset.glide = "";
    running = one = document.startViewTransition(
      () =>
        new Promise((done) => {
          there = done;
          setTimeout(done, 400); // (whatever happens, nobody waits longer)
          go();
        }),
    );
  } catch {
    running = null;
    delete root.dataset.glide;
    return go();
  }
  const over = () => {
    if (running !== one) return;
    running = null;
    delete root.dataset.glide;
  };
  one.ready?.catch(() => {}); // (another tap came first, or the app went to the background: the page is there all the same)
  one.finished.then(over, over);
  return undefined;
}
