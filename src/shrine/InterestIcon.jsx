// Small duotone icons for partner A's interests. Strokes follow `currentColor`; fills use --icon-fill.
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const fill = { fill: "var(--icon-fill, currentColor)" };

const ICONS = {
  artist: (
    <>
      <path {...fill} d="M14.3 5.7l4 4-8.6 8.6-4.5.5.5-4.5z" />
      <path {...stroke} d="M14.3 5.7l4 4-8.6 8.6-4.5.5.5-4.5zM16.3 3.7a2.8 2.8 0 0 1 4 4l-2 2-4-4z" />
      <path {...stroke} d="M4 21h5" />
    </>
  ),
  ballet: (
    <>
      <path {...fill} d="M4 17.2c0-3.8 2.6-8.4 6.6-8.4 3.2 0 5.3 2.6 6.2 5.3l1.7 4.3c.5 1.3-.4 2.6-1.8 2.6H6.4C5 21 4 19.8 4 17.2z" />
      <path {...stroke} d="M4 17.2c0-3.8 2.6-8.4 6.6-8.4 3.2 0 5.3 2.6 6.2 5.3l1.7 4.3c.5 1.3-.4 2.6-1.8 2.6H6.4C5 21 4 19.8 4 17.2z" />
      <path {...stroke} d="M9 9.2L6.5 3M12.4 9.3l3.8-5.8M7 3.4c3 1.4 6 1.4 9.2.1" />
    </>
  ),
  fashion: (
    <>
      <path {...fill} d="M12 11.5C9.2 8.4 3.8 6.4 3.8 10.4s5.4 4.1 8.2 1.1zM12 11.5c2.8-3.1 8.2-5.1 8.2-1.1s-5.4 4.1-8.2 1.1z" />
      <path {...stroke} d="M12 11.5C9.2 8.4 3.8 6.4 3.8 10.4s5.4 4.1 8.2 1.1zm0 0c2.8-3.1 8.2-5.1 8.2-1.1s-5.4 4.1-8.2 1.1z" />
      <path {...stroke} d="M11 12.6L8.6 20l2-1.2 1.4 1.8M13 12.6l2.4 7.4-2-1.2-1.4 1.8" />
    </>
  ),
};

export const INTEREST_LABELS = {
  artist: "Artist",
  ballet: "Ballet dancer",
  fashion: "Fashion",
  art: "Artist",
};

export default function InterestIcon({ name, size = 24, className = "" }) {
  const key = name === "art" ? "artist" : name;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[key] ?? ICONS.fashion}
    </svg>
  );
}
