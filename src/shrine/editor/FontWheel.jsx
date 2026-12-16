// The name's font (request 445 B1), like an alarm clock's wheel: each row is what they typed, in that font;
// the middle row is the chosen one, and turning the wheel changes the preview above as it turns (the
// row nearest the middle while it moves). A tap on a row turns it there. Arrow keys work too.
import { useLayoutEffect, useRef } from "react";
import { haptic } from "../../lib/native.js";

const ROW = 46;

export default function FontWheel({ fonts, value, text, onChange, label = "font" }) {
  const wheel = useRef(null);
  const index = Math.max(0, fonts.findIndex((f) => f.key === value));
  // Opened (or changed elsewhere): the chosen row in the middle, without a turn. (While it turns under a
  // finger the row nearest the middle is the chosen one already, so this leaves it alone; css snaps it home.)
  useLayoutEffect(() => {
    const node = wheel.current;
    if (node && Math.abs(node.scrollTop - index * ROW) > ROW / 2 + 1) node.scrollTop = index * ROW;
  }, [index]);
  const nearest = () => Math.max(0, Math.min(fonts.length - 1, Math.round((wheel.current?.scrollTop ?? 0) / ROW)));
  const onScroll = () => {
    const at = nearest();
    if (!fonts[at] || fonts[at].key === value) return;
    haptic("selection");
    onChange(fonts[at].key);
  };
  const turnTo = (i) => wheel.current?.scrollTo({ top: i * ROW, behavior: "smooth" });
  return (
    <div className="font-wheel" data-sheet-no-drag style={{ "--row": `${ROW}px` }}>
      <div className="font-wheel__window" aria-hidden="true" />
      <div
        ref={wheel}
        className="font-wheel__rows"
        role="listbox"
        aria-label={label}
        aria-activedescendant={`font-wheel-${fonts[index]?.key}`}
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const next = Math.max(0, Math.min(fonts.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)));
            onChange(fonts[next].key);
          }
        }}
      >
        <div className="font-wheel__pad" />
        {fonts.map((font, i) => (
          <div
            key={font.key}
            id={`font-wheel-${font.key}`}
            role="option"
            aria-selected={i === index}
            aria-label={font.label}
            className="font-wheel__row shrine-editor__font"
            data-font={font.key}
            data-near={Math.abs(i - index) === 1 || undefined}
            onClick={() => turnTo(i)}
          >
            <span>{text}</span>
          </div>
        ))}
        <div className="font-wheel__pad" />
      </div>
    </div>
  );
}
