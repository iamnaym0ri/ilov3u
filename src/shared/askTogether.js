// Many things that come up at once and each have to know how big they are (the letters in their list): first they're all asked, then
// they're all told, still before anything is seen. Asked and told one after the other, every single asking lays the whole page out
// again. And what's too far down to be drawn at all (`content-visibility: auto`) isn't asked: looking at it would make the phone work
// it out. Its ResizeObserver speaks up when it comes near, `firstLook`.
import { flushSync } from "react-dom";

const waiting = new Map(); // ask → its node
const far = (node) => node.checkVisibility?.({ contentVisibilityAuto: true }) === false;

/** `ask` looks at `node`, and answers with what is to be done then (or nothing). Gives back how to call it off. */
export function askTogether(node, ask) {
  if (!waiting.size)
    queueMicrotask(() => {
      const all = [...waiting];
      waiting.clear();
      const told = all.filter(([one]) => one).map(([one, at]) => (far(at) ? null : one()));
      flushSync(() => told.forEach((tell) => tell?.()));
    });
  waiting.set(ask, node);
  return () => void waiting.delete(ask);
}

/** What a ResizeObserver calls: the first time at once, so nobody sees the size that was only guessed; then as it comes. */
export function firstLook(ask) {
  let seen = false;
  return () => {
    const tell = ask();
    if (!tell) return;
    if (seen) return void tell();
    seen = true;
    flushSync(tell);
  };
}
