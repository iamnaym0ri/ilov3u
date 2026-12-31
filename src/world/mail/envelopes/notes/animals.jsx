import { Blush, Cast, Deep, HEART, Sheet, Tones, line } from "./draw.jsx";

// Those with a face: the cat, the frog, the ghost.

// ---------- cat: a round head, asleep; its forehead is the flap, tucked in between the ears ----------
const HEAD = "M36 32H164C183 32 194 46 194 66V112C194 133 181 146 160 146H40C19 146 6 133 6 112V66C6 46 17 32 36 32Z";
const FACE = "M36 32H46C52 56 72 70 100 70S148 56 154 32H164C183 32 194 46 194 66V112C194 133 181 146 160 146H40C19 146 6 133 6 112V66C6 46 17 32 36 32Z";
const BROW = "M44 32H156C158.4 32 159.6 34 158.8 36.4C151 61 129 77 100 77S49 61 41.2 36.4C40.4 34 41.6 32 44 32Z";
const EAR = "M6.2 74C6.2 47 12 18 20 4.4C22.8 -.4 28 -1.2 31.8 2.8C41 12.4 57 24.6 77 32.4";
/** An ear grows out of the head: its foot has no line, it melts into the fur. */
const Ear = ({ id }) => (
  <>
    <Tones id={`${id}g`} at={[32, 6, 44, 74]} stops={[[0, "var(--n)"], [0.6, "var(--n)"], [0.9, "var(--n)", 0]]} />
    <Tones id={`${id}p`} at={[24, 12, 34, 50]} stops={[[0, "var(--nb)", 0.95], [0.6, "var(--nb)", 0.7], [1, "var(--nb)", 0.25]]} />
    <path d={`${EAR}C74 46 40 74 6.2 74Z`} fill={`url(#${id}g)`} />
    <path d="M9.6 49C10.8 33 15 17.6 21.6 6.6 23.4 3.8 27 3 29.6 5.2" {...line(1.5, "var(--ne-h)")} opacity=".8" />
    <path d="M16.6 53C15.6 35 19.4 19 24 11.6 25 10 26.8 10 28 11.2 35.6 18.6 45 26.4 56 32.2 39 34 25 41.4 16.6 53Z" fill={`url(#${id}p)`} />
    <path d="M16.6 51C15.6 35 19.4 19 24 11.6 25 10 26.8 10 28 11.2 35.6 18.6 45 26.4 56 32.2" {...line(0.7, "var(--ne-s)")} opacity=".55" />
    <path d="M21.4 49C21.4 42 23 35.6 26.6 30.4M28 45.4C28.2 39.4 31 34.4 35 31M35.4 41.6C36.6 38 39.4 35.2 43.4 33.2" {...line(1.7, "var(--n2)")} />
    <path d="M6.1 65C7 43 12.6 16 20 4.4C22.8 -.4 28 -1.2 31.8 2.8C41 12.4 57 24.6 77 32.4" {...line(1.25)} />
  </>
);
const Paw = ({ x, id }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-13.4 149V140C-13.4 131.6-7.6 127.4 0 127.4S13.4 131.6 13.4 140V149Z" fill="var(--ne-s)" opacity=".2" transform="translate(.6 -1.8)" />
    <Sheet id={id} d="M-12.6 149V140C-12.6 132.6-7 129 0 129S12.6 132.6 12.6 140V149Z" at={[-8, 128, 6, 150]} lit={0.9} dim={0.24} rimAt={[0, 128, 0, 146]} edge={1.1} />
    <path d="M-4.2 136.6V142M4.2 136.6V142" {...line(1)} />
  </g>
);
export const cat = {
  act: "wake",
  hinge: [100, 34],
  Back: ({ id }) => (
    <Sheet id={id} d={HEAD} fill="var(--na)" lit={0} dim={0} rim={0}>
      <Deep id={id} d={HEAD} to={76} />
    </Sheet>
  ),
  Lining: ({ id }) => (
    <g transform="translate(0 68) scale(1 -1)">
      <Sheet id={id} d={BROW} fill="var(--n2)" lit={0} dim={0} rim={0}>
        <path d="M50 37H150C143 57 125 70.6 100 70.6S57 57 50 37Z" fill="var(--nb)" opacity=".62" />
        <g fill="var(--n)" opacity=".85">
          {[[100, 57], [80, 48], [120, 48], [64, 41], [136, 41], [100, 41]].map(([x, y], i) => (
            <g key={x + y} transform={`translate(${x} ${y}) rotate(${180 + (i % 3) * 12 - 12}) scale(.62)`}>
              <path d="M0-.4C3-.4 4.6 2 4 3.8 3.4 5.4 1.4 4.6 0 4.6S-3.4 5.4-4 3.8C-4.6 2-3-.4 0-.4Z" />
              <circle cx="-4.6" cy="-1" r="1.5" /><circle cx="-1.8" cy="-3.4" r="1.6" /><circle cx="1.8" cy="-3.4" r="1.6" /><circle cx="4.6" cy="-1" r="1.5" />
            </g>
          ))}
        </g>
        <Tones id={`${id}f`} at={[0, 32, 0, 54]} stops={[[0, "var(--ne-s)", 0.4], [1, "var(--ne-s)", 0]]} />
        <path d={BROW} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={FACE} at={[50, 30, 126, 156]} lit={0.5} dim={0.26}>
      <path d="M5 96q9 2.4 14-.4M5 107q12 3 18-.4M5 118q9 2.4 14-.6M195 96q-9 2.4-14-.4M195 107q-12 3-18-.4M195 118q-9 2.4-14-.6" {...line(4.4, "var(--na)")} />
      <Blush id={`${id}a`} x={46} y={104} /><Blush id={`${id}b`} x={154} y={104} />
      <path d="M100 100.6C96.6 100.6 94.6 98.4 95 96.6 95.4 95 97.6 94.6 100 94.6S104.6 95 105 96.6C105.4 98.4 103.4 100.6 100 100.6Z" fill="var(--nb)" {...{ stroke: "var(--nc)", strokeWidth: 0.7 }} />
      <path d="M100 100.8V103.6M91.6 103.2C92.6 107.4 98.8 107.8 100 103.6 101.2 107.8 107.4 107.4 108.4 103.2" {...line(1.5, "var(--nc)")} />
      <path d="M38 96.4 17 92.6M37.4 101.4 15 102M162 96.4 183 92.6M162.6 101.4 185 102" {...line(0.8)} />
      <Paw x={80} id={`${id}p`} />
      <Paw x={120} id={`${id}q`} />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={BROW} y={2.2} deep={0.24} />
      <Sheet id={id} d={BROW} at={[80, 30, 112, 84]} lit={0.5} dim={0.2}>
        <path d="M100 30V56M82 30V48M118 30V48" {...line(6.4, "var(--na)")} />
        <path d="M100 30V55M82 30V47M118 30V47" {...line(2, "var(--ne-h)")} opacity=".22" transform="translate(-1.6 0)" />
      </Sheet>
    </>
  ),
  more: {
    "ear-l": { z: 5.5, pivot: [14, 58], Part: ({ id }) => <Ear id={id} /> },
    "ear-r": { z: 5.5, pivot: [186, 58], Part: ({ id }) => <g transform="translate(200 0) scale(-1 1)"><Ear id={id} /></g> },
    asleep: { z: 6, pivot: [100, 90], Part: () => <path d="M59 88q8.4 8 16.8 0M124.2 88q8.4 8 16.8 0" {...line(2.6, "var(--nc)")} /> },
    awake: {
      z: 6.1, pivot: [100, 90],
      Part: () => [67.4, 132.6].map((x) => (
        <g key={x} transform={`translate(${x} 89)`}>
          <ellipse rx="7.6" ry="8.8" fill="#3d2115" stroke="var(--nc)" strokeWidth=".9" />
          <path d="M-5.6 1.6C-4 7 4 7 5.6 1.6 5 6.4 2.6 7.6 0 7.6S-5 6.4-5.6 1.6Z" fill="#c98346" />
          <circle cx="-2.6" cy="-3.2" r="2.7" fill="#fff" /><circle cx="2.8" cy="2.4" r="1.2" fill="#fff" opacity=".85" />
        </g>
      )),
    },
  },
  spots: { you: [100, 121, 76], stamp: [34, 122], stickers: [[166, 122], [150, 60]] },
};

// ---------- frog: its wide mouth is the flap, the eyes sit on top of it ----------
const TOAD = "M36 36C60 33 140 33 164 36C184 39 194 52 194 70V111C194 133 181 146 160 146H40C19 146 6 133 6 111V70C6 52 16 39 36 36Z";
const JAW = "M6 66C34 84 66 94 100 94S166 84 194 66V111C194 133 181 146 160 146H40C19 146 6 133 6 111Z";
const SNOUT = "M36 36C60 33 140 33 164 36C184 39 194 52 194 69C194 72.6 192.4 74.8 189 76.6C164 90.4 134 98 100 98S36 90.4 11 76.6C7.6 74.8 6 72.6 6 69C6 52 16 39 36 36Z";
const Foot = ({ x }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-17 148C-19 141-15 137.6-11 138.6-9 133-2.6 131.4 0 135.4 2.6 131.4 9 133 11 138.6 15 137.6 19 141 17 148Z" fill="var(--n)" stroke="var(--nl)" strokeWidth="1.1" strokeLinejoin="round" />
    <path d="M-14 142.6C-13.6 141-12.4 140.4-11 140.6M-7.6 138.4C-6.6 136.2-4 135.6-2.4 136.8M3 136.4C4.6 135.4 7 136.2 8 138.2" {...line(1.2, "var(--ne-h)")} opacity=".8" />
  </g>
);
export const frog = {
  act: "gulp",
  hinge: [100, 37],
  Back: ({ id }) => (
    <Sheet id={id} d={TOAD} fill="var(--nb)" lit={0} dim={0} rim={0}>
      <Tones id={`${id}t`} at={[0, 34, 0, 100]} stops={[[0, "#a52a45", 0.5], [0.6, "#8a1c38", 0.86], [1, "#8a1c38", 0.9]]} />
      <path d={TOAD} fill={`url(#${id}t)`} />
    </Sheet>
  ),
  Lining: ({ id }) => (
    <g transform="translate(0 74) scale(1 -1)">
      <Sheet id={id} d={SNOUT} fill="var(--n)" lit={0} dim={0} rim={0}>
        <path d="M14 40H186C188 58 182 68 168 74 148 84 126 89 100 89S52 84 32 74C18 68 12 58 14 40Z" fill="var(--nb)" />
        <Tones id={`${id}t`} at={[0, 36, 0, 84]} stops={[[0, "#8a1c38", 0.72], [0.7, "#c23a56", 0.2], [1, "#c23a56", 0]]} />
        <path d="M14 40H186C188 58 182 68 168 74 148 84 126 89 100 89S52 84 32 74C18 68 12 58 14 40Z" fill={`url(#${id}t)`} stroke="#b0405a" strokeOpacity=".5" strokeWidth=".8" />
        <path d="M54 77Q100 88 146 77M44 66Q100 80 156 66" {...line(1.4, "#fff")} opacity=".24" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={JAW} at={[60, 70, 112, 156]} lit={0.42} dim={0.3} rimAt={[0, 66, 0, 130]}>
      <path d="M46 150C50 122 72 110 100 110S150 122 154 150Z" fill="var(--n2)" opacity=".8" />
      <path d="M78 124Q100 119 122 124M72 133Q100 127 128 133" {...line(0.9)} opacity=".35" />
      <Blush id={`${id}a`} x={30} y={102} deep={0.95} /><Blush id={`${id}b`} x={170} y={102} deep={0.95} />
      <g fill="var(--na)"><ellipse cx="20" cy="121" rx="3.4" ry="2.6" /><ellipse cx="28" cy="129" rx="2.2" ry="1.7" /><ellipse cx="180" cy="121" rx="3.4" ry="2.6" /><ellipse cx="173" cy="129.4" rx="2.2" ry="1.7" /></g>
      <Foot x={58} /><Foot x={142} />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={SNOUT} y={2} x={0} deep={0.26} />
      <Sheet id={id} d={SNOUT} at={[84, 32, 104, 104]} lit={0.6} dim={0.24}>
        <g fill="var(--na)"><ellipse cx="82" cy="44" rx="4" ry="2.6" /><ellipse cx="95" cy="41.4" rx="2.4" ry="1.6" /><ellipse cx="121" cy="44.6" rx="3" ry="2" /></g>
        <path d="M91.6 60.4q1.6-1.2 3.2 0M105.2 60.4q1.6-1.2 3.2 0" {...line(2, "var(--nc)")} opacity=".75" />
      </Sheet>
      <path d="M9 75.4C34 90 66 98 100 98S166 90 191 75.4" {...line(2.3, "var(--nc)")} />
      <path d="M8 70.4C8.4 73.4 9.6 75.6 12.6 77.4M192 70.4C191.6 73.4 190.4 75.6 187.4 77.4" {...line(2.3, "var(--nc)")} />
    </>
  ),
  closerAt: [118, 96.6],
  Closer: ({ id }) => (
    <>
      <Tones id={`${id}g`} at={[110, 96, 124, 116]} stops={[[0, "#e0607a"], [0.4, "#ff94a6"], [1, "#ef7690"]]} />
      <path d="M109.6 97.4C114 97.2 121 96.6 126.4 95.6 127.6 102 128 107 126 110.6 123.4 115.4 113.6 116 110.8 111.4 108.6 107.6 109 102 109.6 97.4Z" fill={`url(#${id}g)`} stroke="#b23a56" strokeWidth="1" strokeLinejoin="round" />
      <path d="M118 99.4 118.4 108.4" {...line(1, "#b23a56")} opacity=".7" />
      <path d="M112.8 105C112.4 108.6 113.4 110.4 115 111.2" {...line(1.3, "#fff")} opacity=".6" />
    </>
  ),
  more: {
    eyes: {
      z: 6.2, pivot: [100, 46],
      Part: ({ id }) => [52, 148].map((x) => (
        <g key={x} transform={`translate(${x} 30)`}>
          <Tones id={`${id}e${x}`} round={[-7, -9, 36]} stops={[[0, "var(--ne-h)"], [0.34, "var(--n)"], [0.7, "var(--n)"], [1, "var(--na)"]]} />
          <path d="M-25 12C-25-12-14-24 0-24S25-12 25 12C18 17-18 17-25 12Z" fill={`url(#${id}e${x})`} />
          <path d="M-24.4 9.6C-24-13-13.4-24 0-24S24-13 24.4 9.6" {...line(1.25)} />
          <circle cy="-3" r="15.6" fill="#fffef4" stroke="var(--nl)" strokeWidth="1.1" />
          <circle cx={x < 100 ? 2.6 : -2.6} cy="-1.6" r="10.4" fill="#2c451a" />
          <path d={x < 100 ? "M-4 3C-2 7.6 7 7.6 9.2 3 8 9 -3 9 -4 3Z" : "M-9.2 3C-7 7.6 2 7.6 4 3 3 9 -8 9 -9.2 3Z"} fill="#6d9a3c" />
          <circle cx={x < 100 ? -0.6 : -5.6} cy="-5.6" r="3.7" fill="#fff" /><circle cx={x < 100 ? 6.4 : 1.6} cy="2" r="1.6" fill="#fff" opacity=".85" />
        </g>
      )),
    },
  },
  spots: { you: [100, 126, 70], stamp: [34, 118], stickers: [[166, 118], [100, 70]] },
};

// ---------- ghost: a sheet with a face, hugging a heart; it floats off and the note lies where it was ----------
const SHROUD = "M27 131V72C27 28 58 1 100 1S173 28 173 72V131C173 141 166 145 160 139.6 153 133 145 133.4 138 140 132 145.6 124 145.6 118 140 112 134.4 105 133 100 133S88 134.4 82 140C76 145.6 68 145.6 62 140 55 133.4 47 133 40 139.6 34 145 27 141 27 131Z";
const HEM = "M27 122C36 127 45 122 54 125 66 129 76 122 88 125 98 128 108 123 120 126 132 129 142 122 152 125 160 127 167 124 173 122V131C173 141 166 145 160 139.6 153 133 145 133.4 138 140 132 145.6 124 145.6 118 140 112 134.4 105 133 100 133S88 134.4 82 140C76 145.6 68 145.6 62 140 55 133.4 47 133 40 139.6 34 145 27 141 27 131Z";
const Arm = ({ id }) => (
  <>
    <Tones id={`${id}a`} at={[60, 97, 76, 99]} stops={[[0, "var(--n)", 0], [1, "var(--n)", 1]]} />
    <Tones id={`${id}s`} at={[62, 90, 70, 111]} stops={[[0, "var(--na)", 0], [0.4, "var(--na)", 0.2], [1, "var(--ne-s)", 0.36]]} />
    <path d="M42 90C58 85 75 92.6 85 99 91 103 88.6 110.6 82 109.6 72 108.2 58 107.2 42 109Z" fill={`url(#${id}a)`} />
    <path d="M60 88.6C69 90 78 94.6 85 99 91 103 88.6 110.6 82 109.6 75 108.6 68 107.8 60 107.6Z" fill={`url(#${id}s)`} />
    <path d="M52 87.6C61 87.2 75 92.6 85 99 91 103 88.6 110.6 82 109.6 72 108.2 62 107.4 54 107.6" {...line(1.25)} />
  </>
);
export const ghost = {
  act: "boo",
  hinge: [100, 20],
  Back: ({ id }) => (
    <Sheet id={id} d={SHROUD} fill="var(--n2)" lit={0} dim={0} rim={0}>
      <Tones id={`${id}t`} at={[0, 0, 0, 144]} stops={[[0, "var(--ne-s)", 0.62], [0.5, "var(--ne-s)", 0.4], [1, "var(--ne-s)", 0.52]]} />
      <path d={SHROUD} fill={`url(#${id}t)`} />
      <path d="M58 20C44 54 42 98 46 146M142 20C156 54 158 98 154 146M80 6C70 50 72 100 78 146M122 6C130 50 128 100 122 146" {...line(3, "var(--ne-h)")} opacity=".13" />
    </Sheet>
  ),
  Lining: () => (
    <g fill="#ffe9a8">
      {[[52, 40, 0.5], [148, 34, 0.62], [100, 17, 0.44]].map(([x, y, s]) => <path key={x} d="M0-10C1.6-3 3-1.6 10 0 3 1.6 1.6 3 0 10-1.6 3-3 1.6-10 0-3-1.6-1.6-3 0-10Z" transform={`translate(${x} ${y}) scale(${s})`} />)}
    </g>
  ),
  Pocket: ({ id }) => (
    <>
      <path d={HEM} transform="translate(0 -3)" fill="var(--ne-s)" opacity=".18" />
      <Sheet id={id} d={HEM} at={[80, 116, 96, 150]} lit={0.7} dim={0.26} rimAt={[0, 120, 0, 144]} />
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Sheet id={id} d={SHROUD} at={[56, 10, 134, 146]} lit={0.7} dim={0.2} rimAt={[20, 10, 90, 120]}>
        <Tones id={`${id}f`} at={[118, 0, 173, 0]} stops={[[0, "var(--na)", 0], [1, "var(--na)", 1]]} />
        <path d="M173 150V72C173 48 162 28 146 14 156 50 156 104 138 150Z" fill={`url(#${id}f)`} />
        <path d="M62 146C54 122 53 100 57 84M100 146C96 134 96 124 98 116M138 146C147 122 148 102 145 86" {...line(1.1)} opacity=".45" />
        <path d="M69 146C60 124 58 102 61 88M144 146C151 122 152 104 150 90" {...line(4, "var(--na)")} opacity=".55" />
      </Sheet>
      <path d="M41 62C44 38 58 21 78 14" {...line(4, "var(--ne-h)")} opacity=".75" />
      <g fill="var(--ne-d)">
        <ellipse cx="82" cy="52" rx="6.6" ry="9.4" /><ellipse cx="118" cy="52" rx="6.6" ry="9.4" />
        <path d="M95 66.6C95 64.4 97 63.6 100 63.6S105 64.4 105 66.6C105 71.6 102.6 74.4 100 74.4S95 71.6 95 66.6Z" />
      </g>
      <path d="M97.2 71.4C98.4 70 101.6 70 102.8 71.4 102 73.2 101 73.8 100 73.8S98 73.2 97.2 71.4Z" fill="var(--nb)" />
      <circle cx="80" cy="48.4" r="2.6" fill="#fff" /><circle cx="116" cy="48.4" r="2.6" fill="#fff" />
      <circle cx="84" cy="56" r="1.2" fill="#fff" opacity=".7" /><circle cx="120" cy="56" r="1.2" fill="#fff" opacity=".7" />
      <path d="M62 65h8M130 65h8" {...line(7, "var(--nb)")} opacity=".85" />
    </>
  ),
  closerAt: [100, 100],
  Closer: ({ id }) => (
    <g transform="translate(100 100)">
      <Tones id={`${id}g`} round={[-6, -8, 28]} stops={[[0, "#f4687f"], [0.5, "var(--mat-ruby)"], [1, "#94183a"]]} />
      <path d={HEART} transform="translate(.6 2.2) scale(2.3)" fill="var(--ne-s)" opacity=".26" />
      <path d={HEART} transform="scale(2.24)" fill={`url(#${id}g)`} stroke="#8f1c36" strokeWidth=".4" strokeLinejoin="round" />
      <path d="M-12.6-5.4C-12.6-9.8-9.4-12-6-11.2" {...line(2.1, "#fff")} opacity=".7" />
    </g>
  ),
  more: {
    "arm-l": { z: 6.2, pivot: [50, 98], Part: ({ id }) => <Arm id={id} /> },
    "arm-r": { z: 6.2, pivot: [150, 98], Part: ({ id }) => <g transform="translate(200 0) scale(-1 1)"><Arm id={id} /></g> },
  },
  room: [44, 32, 112, 100],
  base: [34, 166],
  spots: { you: [102, 128, 60], stamp: [52, 122], stickers: [[150, 114], [58, 32]] },
};
