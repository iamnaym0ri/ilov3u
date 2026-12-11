import { useLayoutEffect, useState } from "react";

/** The size of an element (its content box, in px), kept current as it resizes (the keyboard, a rotation). */
export function useBox(ref) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const read = () => {
      const { width, height } = element.getBoundingClientRect();
      setBox((now) => (Math.abs(now.width - width) < 0.5 && Math.abs(now.height - height) < 0.5 ? now : { width, height }));
    };
    read();
    if (typeof ResizeObserver !== "function") return undefined;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return box;
}
