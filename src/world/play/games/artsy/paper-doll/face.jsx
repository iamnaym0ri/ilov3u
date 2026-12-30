import { deep, light, mix } from "./colour.js";
import { BODY } from "./shape.js";

// Her face: turned a very little to the right, lit from above left. Eyes with a lid's shadow, fibres in the iris, two lights, lashes
// that taper; a small nose, lips, a soft blush. She blinks and looks round, so her eyes are layers: DollFace has their whites, DollIris
// goes over that and moves a little, DollLashes over both; DollLids are the shut ones for a blink.
export const HEAD = "M119.6 52C141.600 51.600 156 66.600 156.200 87.600 156.400 101.200 151.800 111.400 142.400 119.600 135.600 125.500 128.400 129 121.600 129 114.600 129 106.600 125.800 99.600 120 89.600 111.800 84.100 101.800 83.900 88 83.800 67.400 98 52.400 119.600 52Z";
const LASH = "#33202f";
const own = (s, extra) => ({ stroke: s, strokeLinejoin: "round", strokeLinecap: "round", fill: "none", ...extra });

function Ear({ side, t }) {
  const [x, y] = BODY.ears[side], w = side === "left" ? 1 : -1;
  return (
    <g transform={`translate(${x} ${y}) scale(${w} 1)`}>
      <path d="M2.500 -7.600C-1.600 -10 -5 -7.600 -4.800 -3 -4.600 1.200 -2.800 5 -.6 6.800 1.200 8 3 7 3.400 5Z" fill={side === "left" ? t.base : mix(t.base, t.shade, 0.6)} stroke={t.line} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M1 -5.600C-1.600 -6.800 -3.400 -5 -3.200 -2.400M-.6 -2.800C-2 -1.400 -1.600 1 -.4 2.200 .2 3 .2 4 -.4 4.600" {...own(t.deep, { strokeWidth: 0.6 })} />
    </g>
  );
}

/** Everything of the face but the eyes. `brow`: the colour of her brows. */
export function DollFace({ t, mouth = "smile", brow = "#5a3f4f", eyeStyle = "round" }) {
  return (
    <g>
      <defs>
        <radialGradient id="face" gradientUnits="userSpaceOnUse" cx="110" cy="80" r="56">
          <stop offset="0" stopColor={t.lit} /><stop offset="0.45" stopColor={mix(t.base, t.lit, 0.35)} /><stop offset="0.74" stopColor={t.base} /><stop offset="1" stopColor={mix(t.base, t.shade, 0.85)} />
        </radialGradient>
        <radialGradient id="cheek"><stop offset="0" stopColor={t.blush} stopOpacity={0.6 - t.dark * 0.2} /><stop offset="0.5" stopColor={t.blush} stopOpacity="0.3" /><stop offset="1" stopColor={t.blush} stopOpacity="0" /></radialGradient>
        <radialGradient id="tint"><stop offset="0" stopColor={t.deep} stopOpacity="0.5" /><stop offset="1" stopColor={t.deep} stopOpacity="0" /></radialGradient>
        <radialGradient id="lit"><stop offset="0" stopColor="#fffaf4" stopOpacity={0.95 - t.dark * 0.45} /><stop offset="1" stopColor="#fffaf4" stopOpacity="0" /></radialGradient>
        <linearGradient id="jaw" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="129"><stop offset="0" stopColor={t.deep} stopOpacity="0" /><stop offset="1" stopColor={t.deep} stopOpacity="0.42" /></linearGradient>
        <linearGradient id="fringe" gradientUnits="userSpaceOnUse" x1="0" y1="58" x2="0" y2="93"><stop offset="0" stopColor={t.deep} stopOpacity="0.75" /><stop offset="0.6" stopColor={t.deep} stopOpacity="0.42" /><stop offset="1" stopColor={t.deep} stopOpacity="0" /></linearGradient>
        <clipPath id="inface"><path d={HEAD} /></clipPath>
      </defs>
      <Ear side="left" t={t} />
      <Ear side="right" t={t} />
      <path d={HEAD} fill="url(#face)" />
      <g clipPath="url(#inface)">
        <path d="M88 108C98 122 110 129 122 129 134 129 146 120 154 104V134H88Z" fill="url(#jaw)" />
        <rect x="80" y="50" width="80" height="44" fill="url(#fringe)" />
        <path d="M150 66C160 84 158 108 140 124L162 124V60Z" fill={t.shade} opacity="0.45" />
        <ellipse cx="98.600" cy="112.600" rx="10.500" ry="7" fill="url(#cheek)" />
        <ellipse cx="143" cy="112.200" rx="9.500" ry="6.800" fill="url(#cheek)" />
        <ellipse cx="95.600" cy="108.600" rx="3.400" ry="1.500" transform="rotate(-18 95.600 108.600)" fill="url(#lit)" opacity="0.7" />
        {/* the hollows of the eyes, the shadow under the lower lip, the chin's light */}
        <ellipse cx="104.600" cy="90.500" rx="11" ry="5" fill="url(#tint)" opacity="0.55" />
        <ellipse cx="137.200" cy="90.500" rx="10.500" ry="5" fill="url(#tint)" opacity="0.55" />
        <ellipse cx="121.200" cy="123.300" rx="4.600" ry="1.500" fill="url(#tint)" opacity="0.8" />
        <ellipse cx="120.600" cy="126.100" rx="4" ry="1.700" fill="url(#lit)" opacity="0.5" />
      </g>
      <path d={HEAD} {...own(t.line, { strokeWidth: 0.74 })} />
      {/* the nose: a little shadow on its far side, a wing, a light on the tip */}
      <path d="M121.900 104.500C123.400 107 124.400 109.200 123.700 110.700 122.900 111.900 120.900 112 119.600 111.200 121 111 121.900 109.800 121.900 104.500Z" fill={t.deep} opacity="0.3" />
      <path d="M119.500 111.100Q121.200 112.500 123.300 111.100" {...own(t.line, { strokeWidth: 0.75, strokeOpacity: 0.8 })} />
      <ellipse cx="120.700" cy="108.800" rx={1.3 - t.dark * 0.35} ry={1.5 - t.dark * 0.3} fill="#fffaf4" opacity={0.8 - t.dark * 0.42} />
      <defs><linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d3c6de" /><stop offset="0.4" stopColor="#fbf8fd" /><stop offset="1" stopColor="#fff" /></linearGradient></defs>
      {["left", "right"].map((side) => kindOf(eyeStyle, side) !== "happy" && <g key={side} transform={eyeAt(side)}><path d={WHITE} transform={side === "left" ? undefined : "scale(-1 1)"} fill="url(#white)" /></g>)}
      <Brow c={brow} style={eyeStyle} />
      <Mouth id={mouth} t={t} />
    </g>
  );
}
function Brow({ c, style }) {
  const up = style === "happy" || style === "sparkle" ? -1.2 : style === "sleepy" ? 0.5 : 0;
  return (
    <g fill={c}>
      <path transform={`translate(0 ${up})`} d="M94.800 87C98.400 83.400 104 81.800 111 83.700 111.900 84 111.800 85.300 110.900 85.300 104.600 84.300 99.200 84.900 94.800 87Z" />
      <path transform={`translate(0 ${up + (style === "wink" ? 1 : 0)})`} d="M146.600 87C143.400 83.400 138 81.800 131.200 83.700 130.300 84 130.400 85.300 131.300 85.300 137.400 84.300 142.400 84.900 146.600 87Z" />
    </g>
  );
}

function Mouth({ id, t }) {
  const line = mix(t.line, "#7a1f35", 0.5), lip = t.lip;
  if (id === "open")
    return (
      <g>
        <path d="M114.600 115.300C117 116.100 119.600 115.700 121.200 116.100 122.900 115.700 125.500 116.100 127.800 115.300 127.700 120.400 125 123 121.200 123 117.400 123 114.800 120.400 114.600 115.300Z" fill="#8e2a40" stroke={line} strokeWidth="0.75" strokeLinejoin="round" />
        <path d="M115.700 116.200C117.800 116.900 119.800 116.500 121.200 116.800 122.700 116.500 124.700 116.900 126.700 116.200 126.500 117.500 126.300 118 126 118.300 123 119.100 119.300 119.100 116.300 118.300 116 117.800 115.800 117.200 115.700 116.200Z" fill="#fffaf6" />
        <path d="M117.200 121C119 119.300 123.400 119.300 125.200 121 124 122.300 122.700 122.600 121.200 122.600 119.700 122.600 118.300 122.300 117.200 121Z" fill="#f58a98" />
        <path d="M119.200 120.700Q121 119.900 122.600 120.500" {...own("#ffc3c8", { strokeWidth: 0.5 })} />
        <path d="M113.600 114.900q.6.300 1 .6M128.800 114.900q-.6.300-1 .6" {...own(line, { strokeWidth: 0.6 })} />
      </g>
    );
  if (id === "cat")
    return (
      <g>
        <path d="M115.400 117.900Q118.300 121 121.200 118 124 121 127 117.900 124.600 122.400 121.200 121 117.900 122.400 115.400 117.900Z" fill={lip} opacity="0.5" />
        <path d="M114.600 116.600C115.400 119.700 119.400 120.100 121.200 117.100 123 120.100 127 119.700 127.800 116.600" {...own(line, { strokeWidth: 0.74 })} />
      </g>
    );
  if (id === "o")
    return (
      <g>
        <ellipse cx="121.200" cy="118.700" rx="2.900" ry="3.400" fill={lip} stroke={line} strokeWidth="0.6" />
        <ellipse cx="121.200" cy="118.800" rx="1.700" ry="2.100" fill="#8e2a40" />
        <path d="M119.300 121Q121 122 122.900 121" {...own("#ffe1dc", { strokeWidth: 0.55, strokeOpacity: 0.85 })} />
      </g>
    );
  return (
    <g>
      <path d="M117 118.200C118.600 117.300 120.100 117.200 121.200 117.800 122.400 117.200 124 117.300 125.600 118.100 124.200 119.200 122.700 119.500 121.200 119.400 119.700 119.500 118.300 119.200 117 118.200Z" fill={mix(lip, line, 0.18)} opacity="0.85" />
      <path d="M117.900 118.900C119.700 119.800 122.900 119.800 124.700 118.800 124 121 122.700 121.900 121.200 121.900 119.700 121.900 118.600 121 117.900 118.900Z" fill={lip} opacity="0.85" />
      <path d="M119.600 120.500Q120.800 121 122 120.600" {...own("#fff3ee", { strokeWidth: 0.6, strokeOpacity: 0.85 })} />
      <path d="M115 116.600C116.300 118.600 119.200 119.300 121.200 119.100 123.300 119.300 126.200 118.500 127.500 116.500 126.300 119.700 123.300 120 121.200 119.800 119 120 116.200 119.800 115 116.600Z" fill={line} stroke={line} strokeWidth="0.25" />
    </g>
  );
}

// ---------------------------------------------------------------- eyes
// (An eye's own space: 0, 0 in its middle, drawn as her left one here; the lashes are mirrored for the other, the light isn't.)
const WHITE = "M-8.700 .400C-7.800 -5.600 -4 -8.500 .300 -8.500 4.700 -8.500 7.700 -5.700 8.200 -.600 8 4.200 4.900 8.100 .100 8.300 -4.700 8.300 -7.900 5.100 -8.700 .400Z";
const UPPER = "M8.900 -.600C7.900 -6.700 4.900 -9.700 .400 -10 -4.200 -10.300 -7.900 -8.300 -9.700 -5.200L-13 -6.300C-12.300 -4.700 -11.500 -3.900 -10.500 -3.400L-13.100 -3.300C-12.200 -1.900 -11.200 -1.300 -9.900 -1L-11.600 -.200C-10.700 .500 -9.700 .800 -8.700 .900 -7.700 -4.700 -4.200 -7.300 .300 -7.300 4.500 -7.300 7.500 -5 8.900 -.600Z";
const fibres = (rx, ry) => {
  let d = "";
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (i % 3) * 0.05, from = 0.42 + ((i * 7) % 5) * 0.03, to = 0.82 + ((i * 11) % 7) * 0.02;
    d += `M${(Math.cos(a) * rx * from).toFixed(2)} ${(Math.sin(a) * ry * from).toFixed(2)}L${(Math.cos(a) * rx * to).toFixed(2)} ${(Math.sin(a) * ry * to).toFixed(2)}`;
  }
  return d;
};
const FIBRES = fibres(6.5, 8);

function Iris({ c, style }) {
  const dark = mix(deep(c, 0.45), "#1e1230", 0.35), glow = light(mix(c, "#ffd9b0", 0.12), 0.5);
  return (
    <g>
      <ellipse cx="0" cy=".200" rx="6.600" ry="8.100" fill="url(#iris)" stroke={dark} strokeWidth="0.7" />
      <path d={FIBRES} {...own(light(c, 0.6), { strokeWidth: 0.32, strokeOpacity: 0.55 })} />
      <path d={FIBRES} transform="rotate(5.300)" {...own(dark, { strokeWidth: 0.28, strokeOpacity: 0.5 })} />
      <path d="M-5.600 2.600C-4.400 6.400 -2.200 7.700 0 7.700 2.200 7.700 4.400 6.400 5.600 2.600 3.900 5 2 5.700 0 5.700 -2 5.700 -3.900 5 -5.600 2.600Z" fill={glow} opacity="0.85" />
      <ellipse cx="0" cy=".200" rx="2.900" ry="3.900" fill={mix(dark, "#120a1c", 0.55)} />
      <path d="M-7 -.600V-9H7V-.600C4.400 -4.400 -4.400 -4.400 -7 -.600Z" fill="url(#lidshade)" />
      {style === "sparkle" ? (
        <g fill="#fff">
          <path d="M-2.300 -7.200C-1.900 -4.700 -1.300 -4 1.100 -3.500 -1.300 -3 -1.900 -2.300 -2.300 .200 -2.700 -2.300 -3.300 -3 -5.700 -3.500 -3.300 -4 -2.700 -4.700 -2.300 -7.200Z" />
          <path d="M2.700 1.200C2.950 2.700 3.300 3.100 4.800 3.400 3.300 3.700 2.950 4.100 2.700 5.600 2.450 4.100 2.100 3.700 .600 3.400 2.100 3.100 2.450 2.700 2.700 1.200Z" />
          <circle cx="-2.900" cy="4.400" r=".700" /><circle cx="2.600" cy="-2.900" r=".600" opacity=".9" />
        </g>
      ) : (
        <g fill="#fff">
          <ellipse cx="-2.300" cy="-3.300" rx="2.200" ry="2.750" transform="rotate(18 -2.300 -3.300)" />
          <ellipse cx="2.700" cy="3.500" rx="1.050" ry="1.300" opacity="0.92" />
          <circle cx="-3.100" cy="1.400" r=".550" opacity="0.85" />
        </g>
      )}
    </g>
  );
}
const eyeAt = (side) => `translate(${BODY.eyes[side].join(" ")}) scale(${side === "left" ? 1.13 : 1.09} 1.13)`; // (the other one is a little further away)
/** What lies over the white and the iris. `kind`: open, sleepy, happy (shut, smiling) or shut (a blink). */
function Lashes({ side, t, kind }) {
  const flip = side === "left" ? undefined : "scale(-1 1)", at = eyeAt(side);
  if (kind === "happy")
    return (
      <g transform={at}>
        <g transform={flip}>
          <path d="M-10 2.300C-7 -5.700 5.400 -6.300 9 1.800 4.800 -3.300 -4.900 -3 -8.500 2.700L-11.300 3.700 -10.200 2.500 -12.300 2 -9.700 1.400Z" fill={LASH} stroke={LASH} strokeWidth="0.5" strokeLinejoin="round" />
          <path d="M-6 -6.600Q0 -9.600 6 -6.200" {...own(t.line, { strokeWidth: 0.5, strokeOpacity: 0.5 })} />
          <path d="M-5 4.400Q0 6 4.600 4.200" {...own(t.line, { strokeWidth: 0.5, strokeOpacity: 0.35 })} />
        </g>
      </g>
    );
  if (kind === "shut")
    return (
      <g transform={at}>
        <g transform={flip}>
          <path d={WHITE} fill={mix(t.base, t.shade, 0.25)} />
          <path d="M-8.400 -1C-6 -6.600 6 -7 8 -1.200 8 3 5 5 0 5 -5 5 -8 3 -8.400 -1Z" fill={t.lit} opacity="0.55" />
          <path d="M-9.700 .800C-6 5.200 5 5.400 8.900 .900 5.400 6.800 -4.600 7.300 -8.300 3.600L-11 4.600 -9.700 2.900 -12 2.600 -9.900 1.700Z" fill={LASH} stroke={LASH} strokeWidth="0.4" strokeLinejoin="round" />
          <path d="M-7 -7Q0 -10.600 7 -6.600" {...own(t.line, { strokeWidth: 0.5, strokeOpacity: 0.55 })} />
        </g>
      </g>
    );
  const sleepy = kind === "sleepy";
  return (
    <g transform={at}>
      <g transform={flip}><path d="M-8.700 .400C-7.800 -5.600 -4 -8.500 .300 -8.500 4.700 -8.500 7.700 -5.700 8.200 -.600 5 -6.200 -5.600 -6.600 -8.700 .400Z" fill="#54386b" opacity="0.3" /></g>
      <g transform={flip}>
        {sleepy ? (
          <g>
            <path d="M-9.400 -.200C-8.700 -7 -4.400 -9.700 .300 -9.700 5 -9.700 8.500 -6.500 8.900 -.800 5.400 -3.400 -5 -3.700 -9.400 -.200Z" fill={mix(t.base, t.shade, 0.35)} />
            <path d="M-8.300 -3.200C-6.400 -7.600 -3 -8.900 .200 -8.900 3.600 -8.900 6.600 -7 7.800 -3.400 3.600 -5.600 -4 -5.800 -8.300 -3.200Z" fill={t.lit} opacity="0.55" />
            <path d="M9.100 -.500C5.400 -4.600 -4.800 -5.200 -10 -2.300L-13 -2.400C-12.200 -1.200 -11.300 -.600 -10.300 -.400L-12.300 .700C-11.200 1.300 -10 1.300 -8.800 .900 -5 -2.300 5 -2.200 9.100 -.500Z" fill={LASH} stroke={LASH} strokeWidth="0.3" strokeLinejoin="round" />
            <path d="M-7.900 -7.600Q0 -12.200 7.400 -7.400" {...own(t.line, { strokeWidth: 0.55, strokeOpacity: 0.7 })} />
          </g>
        ) : (
          <g>
            <path d={UPPER} fill="url(#lash)" stroke={LASH} strokeWidth="0.3" strokeLinejoin="round" />
            <path d="M-8.300 -10.300Q-1 -14 7.100 -9.200" {...own(t.line, { strokeWidth: 0.6, strokeOpacity: 0.65 })} />
          </g>
        )}
        <path d="M-8.300 3.200C-6.600 7 -3.600 8.900 0 8.900 3.200 8.900 5.800 7.200 7.300 4.200 5.600 6.800 3 8.200 0 8.200 -3.400 8.200 -6.400 6.600 -8.300 3.200Z" fill={LASH} opacity="0.75" />
        <path d="M-7.200 5.200L-9.500 6.500M-5.300 7.200L-6.900 9.200M-2.800 8.500L-3.500 10.300" {...own(LASH, { strokeWidth: 0.55, strokeOpacity: 0.8 })} />
        <path d="M7.500 -.300Q8.400 .800 7.600 1.800" {...own("#e58c94", { strokeWidth: 0.7, strokeOpacity: 0.8 })} />
      </g>
    </g>
  );
}
const kindOf = (style, side) => (style === "happy" || (style === "wink" && side === "right") ? "happy" : style === "sleepy" ? "sleepy" : "open");

/** Both irises; `only`: just the left one, as a colour to choose. */
export function DollIris({ eyes, eyeStyle = "round", only = false }) {
  return (
    <g>
      <defs>
        <radialGradient id="iris" gradientUnits="userSpaceOnUse" cx="0" cy="2.400" r="9.500">
          <stop offset="0" stopColor={light(eyes, 0.18)} /><stop offset="0.5" stopColor={eyes} /><stop offset="0.82" stopColor={mix(deep(eyes, 0.35), "#2a1838", 0.2)} /><stop offset="1" stopColor={mix(deep(eyes, 0.55), "#1e1230", 0.4)} />
        </radialGradient>
        <linearGradient id="lidshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={mix(deep(eyes, 0.6), "#150b1f", 0.6)} stopOpacity="0.95" /><stop offset="1" stopColor={mix(deep(eyes, 0.6), "#150b1f", 0.4)} stopOpacity="0.15" /></linearGradient>
        <clipPath id="round"><ellipse cx="0" cy=".200" rx="6.950" ry="8.300" /></clipPath>
      </defs>
      {["left", "right"].map((side) => !(only && side === "right") && kindOf(eyeStyle, side) !== "happy" && (
        <g key={side} transform={eyeAt(side)}><g transform={`translate(${side === "left" ? 0.5 : 0.3} ${eyeStyle === "sleepy" ? 0.8 : 0})`} clipPath="url(#round)"><Iris c={eyes} style={eyeStyle} /></g></g>
      ))}
    </g>
  );
}
export function DollLashes({ t, eyeStyle = "round" }) {
  return (
    <g>
      <defs><linearGradient id="lash" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2a1826" /><stop offset="0.7" stopColor="#3a2331" /><stop offset="1" stopColor="#6a3f4a" /></linearGradient></defs>
      <Lashes side="left" t={t} kind={kindOf(eyeStyle, "left")} />
      <Lashes side="right" t={t} kind={kindOf(eyeStyle, "right")} />
    </g>
  );
}
/** Her eyes shut, for a blink: laid over the open ones. */
export function DollLids({ t, eyeStyle = "round" }) {
  return <g>{["left", "right"].map((side) => kindOf(eyeStyle, side) !== "happy" && <Lashes key={side} side={side} t={t} kind="shut" />)}</g>;
}
export const browOf = (hair) => mix(hair, "#4a2a3a", 0.42);
