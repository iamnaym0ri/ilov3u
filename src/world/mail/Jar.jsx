import { memo } from "react";
import { useArtId } from "./stationery.jsx";
import "./jar.css";

// The note jar (JarIsland in MailHome.jsx): a tall round jar of rosy glass with our <3 stuck on it, a pink lid
// with a red heart to lift it by, and inside it exactly the notes that are there, up
// to ten. The new ones still have their red heart on. The lid sleeps; it wakes when something happens.
// Everything that moves is a group of its own (jar.css): the lid (it pops for a pull, lifts for a note dropping
// in), its heart and its eyes, the notes, the gleam on the glass. The island drives it with `data-act` ("pull",
// "back", "arrive", "no").

const GLASS = "M41 52C41 61 28 62 28 76V148a20 20 0 0 0 20 20h64a20 20 0 0 0 20-20V76C132 62 119 61 119 52Z";
const DOME = "M38.5 41C37.5 27 54 22 80 22S122.5 27 121.5 41Z";
/** Where each note comes to rest, from the bottom up: x, y, turn, how it's folded, its paper. */
const SIZE = 1.14;
const NOTES = [
  [80, 152, -4, "mail", "rose"],
  [50, 149, 9, "square", "butter"],
  [110, 149, -12, "roll", "kraft"],
  [59, 131, 11, "mail", "white"],
  [99, 132, -8, "square", "blush"],
  [119, 129, 20, "star", "gold"],
  [42, 116, -14, "mail", "cream"],
  [121, 109, -14, "mail", "rose"],
  [40, 97, 12, "roll", "lilac"],
  [80, 128, 6, "square", "butter"],
];

function Folded({ kind }) {
  if (kind === "square")
    return (
      <>
        <path d="M-13-10H13V10H-13Z" fill="var(--j)" />
        <path d="M-13-10H13L0 3Z" fill="var(--j2)" />
        <path d="M-13-10H13V10H-13ZM-13-10 0 3 13-10" fill="none" stroke="var(--jl)" strokeWidth="1.6" strokeLinejoin="round" />
      </>
    );
  if (kind === "roll")
    return (
      <>
        <rect x="-18" y="-7" width="36" height="14" rx="7" fill="var(--j)" stroke="var(--jl)" strokeWidth="1.6" />
        <path d="M13.5-5a4.5 5 0 0 0 0 10" fill="none" stroke="var(--jl)" strokeWidth="1.4" />
        <path d="M-2-7V7M2-7V7" stroke="var(--mat-gold-line)" strokeWidth="1.6" />
      </>
    );
  if (kind === "star") return <path d="M0-12 3.6-4.3 12-3.3 5.8 2.4 7.5 10.7 0 6.5-7.5 10.7-5.8 2.4-12-3.3-3.6-4.3Z" fill="var(--j)" stroke="var(--jl)" strokeWidth="1.6" strokeLinejoin="round" />;
  return (
    <>
      <rect x="-19" y="-12.5" width="38" height="25" rx="2.5" fill="var(--j)" />
      <path d="M-18-11 -2 2a3 3 0 0 0 4 0L18-11" fill="var(--j2)" stroke="var(--jl)" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="-19" y="-12.5" width="38" height="25" rx="2.5" fill="none" stroke="var(--jl)" strokeWidth="1.6" />
    </>
  );
}
/** Our <3 (brand/logo, the small drawing), cut out as a sticker: a white edge, and its shade on the glass. */
const LT = "M406.9 352 230.9 512 406.9 672";
const THREE = "M592.19 356.08A100 100 0 1 1 644.19 507.11L638.63 517.78A118 118 0 1 1 572.9 689";
function LogoSticker({ x, y, size = 44, turn = -8 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 690}) translate(-497 -516)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="var(--jar-sticker-shade)" transform="translate(14 30)">
        <path d={LT} strokeWidth="270" />
        <path d={THREE} strokeWidth="246" />
      </g>
      <path d={LT} stroke="var(--jar-sticker)" strokeWidth="262" />
      <path d={THREE} stroke="var(--jar-sticker)" strokeWidth="238" />
      <path d={LT} stroke="#9f78d8" strokeWidth="160" />
      <path d={LT} stroke="#fff" strokeWidth="112" />
      <path d={THREE} stroke="#e23b5f" strokeWidth="124" />
      <path d="M610 346A92 92 0 0 1 716 366M664 556A104 104 0 0 1 752 616" stroke="#fff" strokeWidth="26" opacity=".55" />
    </g>
  );
}
/** One sticker: `cut` is its outline, drawn first as the white paper it's cut from, with its shade on the glass. */
function Sticker({ x, y, turn = 0, size = 1, cut, children }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} strokeLinecap="round" strokeLinejoin="round">
      <path d={cut} transform="translate(.8 1.7)" fill="var(--jar-sticker-shade)" stroke="var(--jar-sticker-shade)" strokeWidth="5.6" />
      <path d={cut} fill="var(--jar-sticker)" stroke="var(--jar-sticker)" strokeWidth="5.2" />
      {children}
    </g>
  );
}
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const PETALS = [0, 1, 2, 3, 4].map((i) => [5 * Math.sin((i * 2 * Math.PI) / 5), -5 * Math.cos((i * 2 * Math.PI) / 5)].map((n) => Math.round(n * 10) / 10));
const CHERRIES = "M-4.6-.6C-3.4-5.4-.4-9 4.6-10.6M5 .6C5-4 4.8-7.4 4.6-10.6";
const BOW = "M0 0C-4-7.4-13-8.4-13-2.6S-5 4.4 0 1C5 4.4 13 3.2 13-2.6S4-7.4 0 0Z";
const HEART = "M0 7C-6.4 2.8-8-1.2-6.4-3.9-4.8-6.5-1.3-5.8 0-3.1 1.3-5.8 4.8-6.5 6.4-3.9 8-1.2 6.4 2.8 0 7Z";
const KITTY = "M-8.4-8.6-3.8-6.2Q0-7.2 3.8-6.2L8.4-8.6 8.9-1.8Q9.6 6.8 0 6.8T-8.9-1.8Z";
/** What the jar has been decorated with: the logo, and a handful of small ones round it, off the notes. */
function Stickers() {
  return (
    <g className="jar__stickers">
      <LogoSticker x={76} y={92} />
      <Sticker x={113} y={78} turn={9} size={0.92} cut={`${CHERRIES}${ring(-4.6, 4, 4.4)}${ring(5, 5.2, 4.4)}M4.6-10.6C7.6-14.4 12.4-13.4 13.6-9.6 10.2-7.6 6.6-8 4.6-10.6Z`}>
        <path d={CHERRIES} fill="none" stroke="#7c9a55" strokeWidth="1.6" />
        <path d="M4.6-10.6C7.6-14.4 12.4-13.4 13.6-9.6 10.2-7.6 6.6-8 4.6-10.6Z" fill="#a9c77d" stroke="#7c9a55" strokeWidth="1" />
        <circle cx="-4.6" cy="4" r="4.4" fill="#e0405c" stroke="#a81b39" strokeWidth="1" />
        <circle cx="5" cy="5.2" r="4.4" fill="#e0405c" stroke="#a81b39" strokeWidth="1" />
        <path d="M-6.8 2.6q.6-1.4 1.8-1.6M2.8 3.8q.6-1.4 1.8-1.6" fill="none" stroke="#fff" strokeWidth="1.3" opacity=".85" />
      </Sticker>
      <Sticker x={46} y={74} turn={-14} size={0.8} cut={BOW}>
        <path d={BOW} fill="#ff9dab" stroke="#c8405a" strokeWidth="1.3" />
        <path d="M-9-3q3-.8 6 1.6M9-3q-3-.8-6 1.6" fill="none" stroke="#c8405a" strokeWidth="1.1" />
        <circle cy=".4" r="3" fill="#ff9dab" stroke="#c8405a" strokeWidth="1.3" />
      </Sticker>
      <Sticker x={114} y={106} turn={-6} size={0.88} cut={PETALS.map(([a, b]) => ring(a, b, 4)).join("")}>
        {PETALS.map(([a, b]) => (
          <circle key={`${a}${b}`} cx={a} cy={b} r="4" fill="#fff1f0" stroke="#e59aa3" strokeWidth="1" />
        ))}
        <circle r="4" fill="#ffd36e" stroke="#d99a2b" strokeWidth="1" />
        <path d="M-1.6-.5v.1M1.6-.5v.1" stroke="#7a4a10" strokeWidth="1.2" />
        <path d="M-1.3 1.2q1.3 1.2 2.6 0" fill="none" stroke="#7a4a10" strokeWidth=".9" />
      </Sticker>
      <Sticker x={44} y={109} turn={7} size={0.9} cut={KITTY}>
        <path d={KITTY} fill="#fffaf4" stroke="#c98a92" strokeWidth="1.2" />
        <path d="M-7.2-6.7-5-5.5M7.2-6.7 5-5.5" stroke="#f3a5ae" strokeWidth="2" />
        <path d="M-4-.4v.1M4-.4v.1" stroke="#5a1f2e" strokeWidth="2" />
        <path d="M-1.5 1.8q.75.9 1.5 0 .75.9 1.5 0" fill="none" stroke="#5a1f2e" strokeWidth=".9" />
        <path d="M-6 2h.8M5.2 2H6" stroke="#f58b98" strokeWidth="2" />
      </Sticker>
      <Sticker x={86} y={116} turn={14} size={0.7} cut={HEART}>
        <path d={HEART} fill="#ff7c8e" stroke="#c8304c" strokeWidth="1.4" />
        <path d="M-4.6-2.2q.3-1.7 1.9-1.8" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".9" />
      </Sticker>
    </g>
  );
}
const Heart = () => <path className="jar__heart" d="M0 5.8C-5.3 2.3-6.7-1-5.4-3.2-4-5.4-1.1-4.8 0-2.6 1.1-4.8 4-5.4 5.4-3.2 6.7-1 5.3 2.3 0 5.8Z" fill="var(--mat-ruby)" />;

function Jar({ total = 0, fresh = 0, act = null, className = "", style }) {
  const id = useArtId();
  const inside = NOTES.slice(0, Math.min(NOTES.length, total));
  return (
    <svg className={`jar ${className}`.trim()} style={style} viewBox="14 3 132 174" data-act={act ?? undefined} data-fresh={fresh > 0 || undefined} data-empty={!total || undefined} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}-dome`}>
          <path d={DOME} />
        </clipPath>
        <clipPath id={`${id}-in`}>
          <path d={GLASS} />
        </clipPath>
      </defs>
      <ellipse className="jar__shadow" cx="80" cy="171.5" rx="48" ry="4" fill="var(--jar-shadow)" />
      <g className="jar__body">
        <path d={GLASS} fill="var(--jar-glass)" />
        {/* the thick bottom of real glass */}
        <path d="M28 140V148a20 20 0 0 0 20 20h64a20 20 0 0 0 20-20v-8a20 18 0 0 1-20 18H48a20 18 0 0 1-20-18Z" fill="var(--jar-thick)" />
        {!total && <path d="M62 141h36v18H62z" fill="none" stroke="var(--jar-line)" strokeWidth="1.8" strokeDasharray="3 4.5" strokeLinejoin="round" strokeLinecap="round" opacity=".6" transform="rotate(-4 80 150)" />}
        <g className="jar__notes" clipPath={`url(#${id}-in)`}>
          {inside.map(([x, y, turn, kind, paper], i) => (
            <g key={i} className="jar__spot" transform={`translate(${x} ${y})`}>
              <g className="jar__note" data-jar={paper} style={{ "--i": i }}>
                <g transform={`rotate(${turn}) scale(${SIZE})`}>
                  <Folded kind={kind} />
                  {i >= inside.length - fresh && <Heart />}
                </g>
              </g>
            </g>
          ))}
        </g>
        {/* the one that just came, on its way down: seen above the neck too */}
        {act === "arrive" && inside.length > 0 && (
          <g className="jar__falling" data-jar="white">
            <g transform={`translate(${Math.min(108, Math.max(52, inside.at(-1)[0]))} ${inside.at(-1)[1]}) scale(${SIZE})`}>
              <Folded kind="mail" />
              <Heart />
            </g>
          </g>
        )}
        <path d={GLASS} fill="none" stroke="var(--jar-line)" strokeWidth="2.6" strokeLinejoin="round" />
        {/* the light: a long soft curve on the left shoulder, a dot under it, a thin one on the right */}
        <path className="jar__light" d="M37 86C37 78 40 74 46 71.5" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="var(--jar-light)" />
        <path className="jar__light" d="M37 98v26" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="var(--jar-light)" />
        <path d="M124 92v46" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="var(--jar-light)" />
        <g clipPath={`url(#${id}-in)`}>
          <path className="jar__gleam" d="M-24 52h15L-29 172h-15Z" fill="#fff" fillOpacity="var(--jar-gleam)" opacity="0" />
        </g>
        {/* stuck on the outside, over the light */}
        <Stickers />
        {/* the lip, seen when the lid is off */}
        <path d="M38 51.5a3.2 3.2 0 0 1 3.2-3.2h77.6a3.2 3.2 0 0 1 0 6.4H41.2a3.2 3.2 0 0 1-3.2-3.2Z" fill="var(--jar-glass)" stroke="var(--jar-line)" strokeWidth="2.2" />
      </g>
      <g className="jar__lid">
        <path d="M42 47h76v6q-38 4-76 0Z" fill="var(--jar-thick)" stroke="var(--jar-line)" strokeWidth="2" />
        {/* the heart it's lifted by */}
        <g className="jar__knob">
          <path d="M80 28.5C68.5 21 65.5 14 68.4 9.3 71.3 4.6 77.7 5.8 80 10.5 82.3 5.8 88.7 4.6 91.6 9.3 94.5 14 91.5 21 80 28.5Z" fill="var(--mat-ruby)" stroke="var(--mat-ruby-line)" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M71.6 13.2C71.7 11 73.1 9.9 74.8 10" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".85" />
        </g>
        <path d={DOME} fill="var(--lid)" />
        <g clipPath={`url(#${id}-dome)`}>
          <path d="M38 42C38 35 56 33 80 33S122 35 122 42V46H38Z" fill="var(--lid-low)" />
        </g>
        <path d={DOME} fill="none" stroke="var(--lid-line)" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M46.5 32C49.5 28.4 55.5 26.6 62.5 26" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" opacity="var(--lid-light)" />
        {/* the rim, scalloped like the edge of a doily */}
        <path d="M31 43.5a4.5 4.5 0 0 1 4.5-4.5h89a4.5 4.5 0 0 1 4.5 4.5V48q-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0-6.125 8.4-12.25 0Z" fill="var(--rim)" stroke="var(--lid-line)" strokeWidth="2" strokeLinejoin="round" />
        <g className="jar__face" fill="none" stroke="var(--lid-ink)" strokeWidth="2.1" strokeLinecap="round">
          <path className="jar__asleep" d="M64.6 33.4q3.2 2.8 6.4 0M89 33.4q3.2 2.8 6.4 0" />
          <g className="jar__awake" fill="var(--lid-ink)" stroke="none">
            <circle cx="67.8" cy="33.4" r="2.5" />
            <circle cx="92.2" cy="33.4" r="2.5" />
            <circle cx="68.7" cy="32.5" r=".9" fill="#fff" />
            <circle cx="93.1" cy="32.5" r=".9" fill="#fff" />
          </g>
          <path d="M77.4 35.3q1.3 1.6 2.6 0 1.3 1.6 2.6 0" strokeWidth="1.7" />
        </g>
        <path d="M58.4 36.4h4.4M97.2 36.4h4.4" stroke="var(--lid-blush)" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}
export default memo(Jar);

/** The jar, tiny, for a button or a sheet's title: its round shape, its lid and a heart. */
export function JarMini({ size = 26, className = "" }) {
  return (
    <svg className={`jar-mini ${className}`.trim()} viewBox="0 0 32 36" width={(size * 32) / 36} height={size} aria-hidden="true" focusable="false">
      <path d="M7.4 12.8C7.4 14.8 5 14.9 5 18V29.2A4.8 4.8 0 0 0 9.8 34h12.4a4.8 4.8 0 0 0 4.8-4.8V18C27 14.9 24.6 14.8 24.6 12.8Z" fill="var(--jar-glass)" stroke="var(--jar-line)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 30.4C10.7 26.8 9.6 23.6 11 21.4 12.3 19.4 15.1 20 16 22.2 16.9 20 19.7 19.4 21 21.4 22.4 23.6 21.3 26.8 16 30.4Z" fill="var(--mat-ruby)" />
      <path d="M16 7.2C12.8 5.1 12.2 3.2 12.9 2 13.7.8 15.4 1.1 16 2.4 16.6 1.1 18.3.8 19.1 2 19.8 3.2 19.2 5.1 16 7.2Z" fill="var(--mat-ruby)" />
      <path d="M7 11.2C6.8 7.6 10.2 6 16 6S25.2 7.6 25 11.2Z" fill="var(--lid)" stroke="var(--lid-line)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6 12.4h20" stroke="var(--lid-line)" strokeWidth="4.6" strokeLinecap="round" />
      <path d="M6.2 12.4h19.6" stroke="var(--rim)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
