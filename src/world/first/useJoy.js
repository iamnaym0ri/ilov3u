// The little victories, told by the button where they are when it happens: one after the other, several at once as one.
import { useEffect, useRef, useState } from "react";
import { gliding } from "../../shared/glide.js";
import { askPet } from "../pet/usePet.js";

/** How long one is read, and the one at the very end. */
const MOMENT = 3900;
const FINALE = 6200;
const SETTLE = 650; // so long it has to be seen first

/** "one more thing unpacked", and how many there are still. */
export const sentence = (many, left, second = false) =>
  left === 0 ? "that was the last one. come and see" : second ? (many > 1 ? `${many} little adventures more` : "one more little adventure") : left === 1 ? "only one thing left now" : many > 1 ? `${many} more things unpacked` : "one more thing unpacked";

/**
 * `{ joy }`: what's being told right now: { id, key, title, text, many, big }, or null. `news`: the keys waiting; `lists`: the first things and the adventures (steps.js, more.js); `theirs`: steps.js; `more`: what else there's to tell (the road's little victories: [{ key, title, text, go }]); `clear`: it can
 * be seen; `told(keys)`; `place()`: where the button is.
 */
export function useJoy({ news, lists, theirs, more = [], clear, told, place }) {
  const [joy, setJoy] = useState(null);
  const waiting = news.join();
  const count = useRef(0);
  useEffect(() => {
    if (!clear || !waiting || joy) return undefined;
    let timer = setTimeout(function tell() {
      if (gliding() || document.hidden) return void (timer = setTimeout(tell, 300));
      const all = waiting.split(",");
      // (The road's own little victories come after the others, all of them as one.)
      const steps = all.filter((key) => !more.some((one) => one.key === key));
      if (!steps.length) {
        const [first] = more.filter((one) => all.includes(one.key));
        if (!first) return void told(all);
        count.current += 1;
        setJoy({ id: `joy${count.current}`, key: "flag", title: all.length > 1 ? `${first.title}, and more` : first.title, text: first.text, many: 0, big: false, keys: all, go: "/world/me?open=thread" });
        setTimeout(() => askPet("cheer", { x: place?.()?.x }), 380);
        return;
      }
      const keys = steps;
      const own = keys.filter((key) => !key.startsWith("them:"));
      const list = lists.find((one) => one.some((step) => own.includes(step.key))) ?? [];
      const second = list.length > 0 && list === lists[1];
      const at = keys.map((key) => lists.flat().find((step) => step.key === key) ?? theirs.find((one) => one.key === key)).filter(Boolean);
      if (!at.length) return void told(keys);
      const left = list.filter((step) => !step.done).length;
      const big = own.length > 0 && left === 0;
      const last = at.at(-1);
      // What the other one did for them is a present, nothing that's unpacked.
      const text = own.length ? sentence(own.length, left, second) : "come and look";
      count.current += 1;
      setJoy({ id: `joy${count.current}`, key: last.step ?? last.key, title: keys.length > 1 && !big ? `${last.win}, and more` : last.win, text, many: own.length, big, keys });
      setTimeout(() => askPet("cheer", { x: place?.()?.x }), 380);
    }, SETTLE);
    return () => clearTimeout(timer);
  }, [clear, waiting, joy]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!joy) return undefined;
    const timer = setTimeout(() => (told(joy.keys), setJoy(null)), joy.big ? FINALE : MOMENT);
    return () => clearTimeout(timer);
  }, [joy]); // eslint-disable-line react-hooks/exhaustive-deps
  return joy;
}
