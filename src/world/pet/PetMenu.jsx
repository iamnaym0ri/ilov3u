// The small round choice over the pet: feed, water, play, sit, its card. Five real buttons in a soft arch, always whole on the screen.
import { useEffect, useRef } from "react";
import { still } from "../../shared/edit/motion.js";

const i = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
const ICONS = {
  fed: <path d="M3.5 12.500h17l-1.700 5.600a2 2 0 0 1-1.900 1.400H7.100a2 2 0 0 1-1.900-1.400Zm2-.2C6 8.600 8.700 6.500 12 6.500s6 2.100 6.500 5.800M9.700 9.700h.01M12.900 8.900h.01M15 10.400h.01" />,
  water: <path d="M12 3.800c3.600 4.200 5.600 7.200 5.600 10a5.600 5.600 0 0 1-11.200 0c0-2.800 2-5.800 5.600-10ZM9.400 14.300c.2 1.300 1 2.100 2.200 2.400" />,
  ball: <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM5 8.300c3.500.9 6.300-1 6.800-4.200M19 15.700c-3.500-.9-6.300 1-6.800 4.200" />,
  laser: <path d="M4.500 19.500l7-7M9.700 10.700l3.600 3.600M17 4v2.400M17 9.600V12M13 8h2.400M18.600 8H21" />,
  sit: <path d="M6 19.500h11.500M8 19.500c-.4-4.200.6-7.300 3-9.300V6.600l2 1.300h2.200l2-1.300v4.200c0 1.700-1 2.700-2.400 3v5.700" />,
  come: <path d="M12 19.700S4.500 15 4.500 9.800A4.100 4.100 0 0 1 12 7.600a4.100 4.100 0 0 1 7.500 2.200c0 5.200-7.500 9.900-7.500 9.900Z" />,
  card: <path d="M5 11.500C5 8 8 6 12 6s7 2 7 5.500M3.500 11.500h17l-1.300 6a2 2 0 0 1-2 1.500H6.800a2 2 0 0 1-2-1.500ZM9 12v6.500M15 12v6.500" />,
};

export default function PetMenu({ at, pet, onPick, onClose }) {
  const box = useRef(null);
  const list = [
    ["fed", "feed"],
    ["water", "water"],
    ["play", "play", pet.species === "dog" ? "ball" : "laser"],
    at.stays ? ["come", "come"] : ["sit", "sit"],
    ["card", "card"],
  ];
  useEffect(() => {
    const away = (event) => !box.current?.contains(event.target) && !event.target.closest?.(".pt-hit") && onClose();
    const key = (event) => event.key === "Escape" && onClose();
    const timer = setTimeout(onClose, 9000);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key);
    if (!still())
      [...box.current.children].forEach((node, n) =>
        node.animate([{ transform: `translate3d(${(2 - n) * 34}px, 46px, 0) scale(.3)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, delay: Math.abs(2 - n) * 22, easing: "cubic-bezier(.22, 1.3, .36, 1)", fill: "backwards" }),
      );
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const left = Math.max(148, Math.min(innerWidth - 148, at.x));
  return (
    <div ref={box} className="pt-menu" role="menu" aria-label={`what would you like to do?`} style={{ left, top: Math.max(170, at.y - 142) }}>
      {list.map(([what, words, icon], n) => (
        <button key={what} type="button" role="menuitem" className="pt-menu__one" style={{ marginTop: [20, 5, 0, 5, 20][n] }} onClick={() => onPick(what)}>
          <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true" {...i}>
            {ICONS[icon ?? what]}
          </svg>
          <span>{words}</span>
        </button>
      ))}
    </div>
  );
}
