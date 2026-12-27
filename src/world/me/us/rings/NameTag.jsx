// Someone's name the way they write it themselves (`nameLook` in their card: shared/nameLook.js), in the shrine's lettering
// (NameArt). A name nobody dressed up is left to the page's own text: `NameTag` then simply shows the words.
//
//   <NameTag name look size={30} width={156} lines={2} />   under a face: its font, ink and effect
//   <NameTag name look size={24} width={90} quiet />        small: the font alone, in the page's own ink, standing still
// Too long for its place, a name goes on two lines (`lines`), or shows only its first word (`short`), before it gets tiny.
import { useLayoutEffect, useRef, useState } from "react";
import { PLAIN_NAME } from "../../../../../shared/nameLook.js";
import { NameArt } from "../../../../shrine/stage/NameArt.jsx";
import "./nameTag.css";

/** A long name in two lines: broken at the space nearest its middle. */
const halves = (name) => {
  const spaces = [...name.matchAll(/\s+/g)].map((m) => m.index);
  if (!spaces.length) return null;
  const at = spaces.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a));
  return [name.slice(0, at), name.slice(at).trim()];
};

/** Below this much of its size a name goes on two lines, if it may and has two words. */
const TIGHT = 0.74;

export default function NameTag({ name, look, size = 30, width = 156, lines = 1, quiet = false, short = false, className = "" }) {
  const root = useRef(null);
  const [two, setTwo] = useState(false);
  const font = look?.font ?? PLAIN_NAME.font;
  const split = short ? [name.trim().split(/\s+/)[0]].filter((word) => word !== name.trim()) : lines > 1 ? halves(name) : null;
  // Tried on one line first (NameArt has measured itself by now), and again when its font arrives.
  useLayoutEffect(() => {
    if (!split?.length || !root.current) return undefined;
    const look1 = () => {
      const probe = root.current?.querySelector(".name-tag__probe .name-art");
      if (probe) setTwo(Number(probe.style.getPropertyValue("--fit") || 1) < TIGHT);
    };
    look1();
    document.fonts?.addEventListener?.("loadingdone", look1);
    return () => document.fonts?.removeEventListener?.("loadingdone", look1);
  }, [name, font, size, width, Boolean(split?.length)]); // eslint-disable-line react-hooks/exhaustive-deps
  const art = (text, key) => (
    <span key={key} className="name-tag__line">
      <NameArt text={text} font={font} colour={quiet ? PLAIN_NAME.colour : (look?.colour ?? PLAIN_NAME.colour)} effect={quiet ? PLAIN_NAME.effect : (look?.effect ?? PLAIN_NAME.effect)} size={size} width={width} sample={quiet} />
    </span>
  );
  return (
    <span ref={root} className={`name-tag ${className}`.trim()} data-quiet={quiet || undefined} style={{ "--tag": `${size}px` }}>
      <span className="sr-only">{name}</span>
      <span className="name-tag__art" aria-hidden="true">
        {two && split?.length ? split.map((part, i) => art(part, i)) : art(name, "one")}
      </span>
      {split?.length > 0 && (
        <span className="name-tag__probe" aria-hidden="true">
          <NameArt sample text={name} font={font} size={size} width={width} />
        </span>
      )}
    </span>
  );
}
