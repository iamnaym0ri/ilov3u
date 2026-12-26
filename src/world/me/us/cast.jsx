// Who the little ones are (round 3): each drawn as itself, from the side with its face half towards you, on a sheet of
// 100 by 92 with the ground at 86, looking right. critters.jsx puts the parts together and critters.css moves them.
//
// What a kind says of itself:
//   gait    "four" (four feet), "hop" (bunny, frog), "two" (upright on two feet) or "float"
//   stride  how far one round of its steps carries it, in the drawing's own units; critters.css moves a standing
//           foot back by exactly its share of that, so on moving ground no foot slides
//   legs    { k: which, x: middle, top, w, fill }: "bf" and "ff" are the far ones (drawn behind), "bn", "fn" the near
//   tail, torso, head: { at: what it turns around, art }; ear parts wear `cr__ear`, whose own turning point is `o`
//   face    eyes [[x, y], [x, y]], nose and mouth where they belong
export const INK = "#46152a";
export const line = { stroke: INK, strokeWidth: 2.3, strokeLinecap: "round", strokeLinejoin: "round" };
const thin = { ...line, strokeWidth: 1.7 };
const soft = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };

/** A part that turns around a point of the drawing. */
const Turn = ({ c, o, children, ...rest }) => (
  <g className={c} data-p={c.startsWith("cr__ear") ? "" : undefined} style={{ transformOrigin: `${o[0]}px ${o[1]}px` }} {...rest}>
    {children}
  </g>
);
/** A tail drawn with one stroke: its outline, then its colour. */
const Rope = ({ d, w, fill }) => (
  <>
    <path d={d} fill="none" {...line} strokeWidth={w + 4.4} />
    <path d={d} {...soft} stroke={fill} strokeWidth={w} />
  </>
);

const cat = (c) => ({
  gait: "four",
  stride: 25,
  legs: [
    { k: "bf", x: 37, top: 64, w: 9, fill: c.shade, toe: c.toe },
    { k: "ff", x: 65, top: 62, w: 9, fill: c.shade, toe: c.toe },
    { k: "bn", x: 27, top: 63, w: 10, fill: c.skin, toe: c.sock },
    { k: "fn", x: 56, top: 62, w: 9.5, fill: c.skin, toe: c.sock },
  ],
});

export const CAST = {
  cat: {
    ...cat({ skin: "#f4a957", shade: "#de8d3d", sock: "#fff1d8", toe: "#efd3a8" }),
    label: "ginger cat",
    tail: {
      at: [22, 62],
      art: (
        <>
          <Rope d="M22 63C10 64 3.5 55 7 45 9.5 38 15.5 38 14 29" w={6.2} fill="#f4a957" />
          <path d="M10.6 40.4C13.3 37.6 14.8 34 14 29" {...soft} stroke="#fff1d8" strokeWidth="6.2" />
          <path d="M4.6 54.5l6-1.2M6.2 60.5l5-3.6" {...soft} stroke="#cf7a2c" strokeWidth="2.4" />
        </>
      ),
    },
    torso: {
      at: [27, 74],
      art: (
        <>
          <path d="M17 62C16.5 51 25 46.5 37 47.5L60 46C72 47 77 57 73.5 66 71 72.5 63 75 52 74.5L29 75C20.5 75 17.3 69.5 17 62Z" fill="#f4a957" {...line} />
          <path d="M57 74C60 71.5 61 68 60.5 64.5L63.5 66.5 65 61.5 69 64 71 58C76 65 72.5 74.3 57 74Z" fill="#fff1d8" />
          <path d="M28 48.8c1.6 2 2.2 4.3 2 6.6M35 48c1.5 2.6 1.9 5.6 1.4 8.4M42 48c1.4 2 1.9 4.3 1.6 6.6" {...soft} stroke="#cf7a2c" strokeWidth="2.6" />
        </>
      ),
    },
    head: {
      at: [58, 55],
      art: (
        <>
          <Turn c="cr__ear" o={[79, 24]}>
            <path d="M70 21.5C74 16 79 12.5 84.5 11.5 87.5 18 88 25 86 32Z" fill="#de8d3d" {...line} />
            <path d="M76.5 20.5c2-2.4 4-3.9 6.2-4.7 1.3 3.3 1.7 6.6 1.3 9.8Z" fill="#ffc3b4" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[52, 26]}>
            <path d="M44.5 34C42.5 25 42.5 16.5 45 9.5 52 12 57.5 16.5 61.5 22.5Z" fill="#f4a957" {...line} />
            <path d="M47.4 27.5c-.7-4.3-.6-8.3.4-12 3.6 1.7 6.5 4.2 8.6 7.4Z" fill="#ffc3b4" />
          </Turn>
          <path d="M43.5 38C44 26.5 53.5 20 65.5 20 79 20 88.5 27.5 89 38.5 89.5 50 80 58 66.5 58 60 58 54.5 56.5 50.5 53.8L44.5 55.5 46.5 50.3 40 49.5 44 45C43.3 42.8 43.3 40.3 43.5 38Z" fill="#f4a957" {...line} />
          <path d="M61.5 49.5C62 45.5 66 43.5 71.5 43.5S81.5 45.5 81.5 49.5 77 56.5 71 56.5 61 53.5 61.5 49.5Z" fill="#fff1d8" />
          <path d="M66 22v6.2M59.5 22.7l1 5M73 22.5l-.6 5" {...soft} stroke="#cf7a2c" strokeWidth="2.8" />
          <path d="M46 41.5l4.3.8M45.8 46l4-.6" {...soft} stroke="#cf7a2c" strokeWidth="2.2" />
          <path d="M57 49.5l-8.5-1.5M57.5 52.2l-7.5 1.6M85 48.5l8.5-2M85 51.3l7.5 1" {...soft} stroke={INK} strokeWidth="1.1" opacity=".55" />
        </>
      ),
    },
    face: { eyes: [[60, 39.5], [80, 39.5]], nose: [71.5, 45.5], mouth: [71.5, 48.4], cheeks: [[53, 46.5], [85, 46]] },
  },

  midnight: {
    ...cat({ skin: "#5d4d74", shade: "#473a5c", sock: "#5d4d74", toe: "#473a5c" }),
    label: "midnight cat",
    stride: 27,
    tail: {
      at: [22, 60],
      art: <Rope d="M22 61C8 62 2 50 9 41 14 34 21 30 17 21 14 14.5 6.5 17 8 23" w={4.6} fill="#5d4d74" />,
    },
    torso: {
      at: [27, 73],
      art: (
        <>
          <path d="M18 61C18 51.5 26 48 38 49.5L60 47C71 48 75.5 57 72.5 65.5 70.5 71.5 63 73.5 52 72.5L30 73.5C22 73.5 18.3 68.5 18 61Z" fill="#5d4d74" {...line} />
          <path d="M23 55.5C27 52 33 51.5 40 52.3" {...soft} stroke="#8a78a6" strokeWidth="2.2" />
          <path d="M63 68.5l1.5-4 2.3 2.4 1.7-4.4 2.6 1.9C71 69 68 71.5 64 71.5Z" fill="#f5eefc" />
        </>
      ),
    },
    head: {
      at: [58, 54],
      art: (
        <>
          <Turn c="cr__ear" o={[79, 24]}>
            <path d="M69.5 21.5C73.5 13.5 78.5 8 84 5.5 88 14 88.5 23 86.5 32Z" fill="#473a5c" {...line} />
            <path d="M76.5 19c1.8-3.6 3.9-6.3 6-8 1.6 4.7 2.1 9.3 1.7 13.8Z" fill="#c98fb2" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[52, 26]}>
            <path d="M44.5 34C42 23 42 12.5 44.5 3.5 52 7.5 58 14 62 22Z" fill="#5d4d74" {...line} />
            <path d="M47.3 26.5c-.9-5.4-.8-10.5.2-15.3 3.8 3 6.8 6.8 8.9 11.3Z" fill="#c98fb2" />
          </Turn>
          <path d="M43.5 38C44 27 53.5 20.5 65.5 20.5 79 20.5 88 28 88.5 38.5 89 49 80 56.5 66.5 56.5 60 56.5 54 55 50 52.3L43.5 53.5 46 48.8 40.5 47 43.8 43.8C43.3 42 43.3 40 43.5 38Z" fill="#5d4d74" {...line} />
          <path d="M49 32C52.5 27 58 24.5 64 24" {...soft} stroke="#8a78a6" strokeWidth="2.2" />
          <path d="M71.5 24.5l1.4 3 3.3.4-2.4 2.3.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.4-2.3 3.3-.4Z" fill="#ffd56b" />
          <path d="M57 48l-9-2M57 50.8l-8 1.2M85 47l8.5-2.2M85 49.8l7.5.7" {...soft} stroke="#fff4e4" strokeWidth="1.1" opacity=".7" />
        </>
      ),
    },
    face: { eyes: [[60, 40], [80, 40]], iris: "#f7d76a", lids: "#fff4e4", nose: [71.5, 45.6], noseFill: "#e79ab8", mouth: [71.5, 48.5], mouthInk: "#fff4e4", cheeks: [[53, 47], [85, 46.5]], cheekFill: "#d9789f" },
  },

  bunny: {
    gait: "hop",
    stride: 46,
    label: "bunny",
    legs: [
      { k: "bf", foot: "M32 78.5C30 81 30 86 34 86H50C54.5 86 54.5 80 50 79.3L40 77Z", fill: "#ecd9c8" },
      { k: "ff", x: 66, top: 66, w: 8, fill: "#ecd9c8", toe: "#ecd9c8" },
      { k: "bn", foot: "M22 78C19.5 81 20 86 24.5 86H43C48 86 48 79.3 43 78.7L32 76Z", fill: "#fffaf2" },
      { k: "fn", x: 58, top: 66, w: 8.5, fill: "#fffaf2", toe: "#fffaf2" },
    ],
    tail: {
      at: [17, 66],
      art: <path d="M19 60C15.5 57.5 11 59 10.5 62.5 7 63.5 6.5 68.5 9.5 70.5 10 74.5 15 75.5 18 73Z" fill="#fff" {...line} />,
    },
    torso: {
      at: [38, 80],
      art: (
        <>
          <path d="M15.5 67C15 53 26 45.5 40 47 54 47 68 52 70 63 71.5 72.5 64 78.5 54 79L31 81C20.5 81 15.8 75.5 15.5 67Z" fill="#fffaf2" {...line} />
          <path d="M68.5 57C73 66 69 76.5 56 78 59 73 60 66 59 60Z" fill="#fff" />
          <path d="M44.5 77.5C49 68 42.5 57.5 31.5 59.5" fill="none" {...thin} />
          <path d="M19 71C20.5 76 25 78.7 31 78.7" {...soft} stroke="#ecd9c8" strokeWidth="2.6" />
        </>
      ),
    },
    head: {
      at: [58, 62],
      art: (
        <>
          <Turn c="cr__ear" o={[71, 30]}>
            <path d="M67 31C67 19 70 7 77.5 3.5 84 1.5 85 9 82.5 16 81 21 79.5 26 79 31Z" fill="#ecd9c8" {...line} />
            <path d="M72 28C72.5 19.5 74.5 11.5 78.5 8.5 81 8 81 12 79.5 16.5 78 21 76.7 24.5 76.2 28Z" fill="#ffbfc8" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[58, 31]}>
            <path d="M53 34C46.5 24 41.5 11 45.5 3.5 49-1.5 55 4 58 12 60.5 18.5 62.5 25 64 31Z" fill="#fffaf2" {...line} />
            <path d="M55.5 30C50.5 22 46.7 12.5 48.5 7.5 50.5 5 53.5 9 55.6 14.5 57.8 20 59.5 25 60.5 29.5Z" fill="#ffbfc8" />
            <path d="M44.9 9.5C44 6 45 2.5 47.8 1.7 51 1.2 54.2 4.8 56.5 9.5 53 7.3 48.7 7.5 44.9 9.5Z" fill="#d9b394" />
          </Turn>
          <path d="M46 47C46 36 55 29 67 29 79.5 29 88.5 36 88.5 47 88.5 57.5 80 64 67.5 64 60.5 64 54.5 62.5 51 59.5L45.5 60.5 47.5 55.5C46.4 53 46 50 46 47Z" fill="#fffaf2" {...line} />
          <path d="M51 52C52 58 58 61.5 66 61.5" {...soft} stroke="#ecd9c8" strokeWidth="2.6" />
          <path d="M62 57l-8 .5M63 59.5l-7 2.3M83 56l8-1M83 58.5l7 1.2" {...soft} stroke={INK} strokeWidth="1.1" opacity=".45" />
        </>
      ),
    },
    face: { eyes: [[60.5, 47], [80.5, 47]], nose: [72, 52.3], noseFill: "#ef8a9c", mouth: [72, 55.2], teeth: true, cheeks: [[54, 54], [85, 53.5]] },
  },

  bear: {
    gait: "four",
    stride: 30,
    label: "bear",
    legs: [
      { k: "bf", x: 36, top: 66, w: 13, fill: "#99663f", toe: "#99663f" },
      { k: "ff", x: 68, top: 64, w: 12.5, fill: "#99663f", toe: "#99663f" },
      { k: "bn", x: 22.5, top: 64, w: 14.5, fill: "#bd8558", toe: "#bd8558" },
      { k: "fn", x: 56, top: 64, w: 14, fill: "#bd8558", toe: "#bd8558" },
    ],
    tail: { at: [12, 58], art: <path d="M14 53C8.5 51 4.5 54.5 6 59 7.5 62.5 12 62.5 14 60Z" fill="#bd8558" {...line} /> },
    torso: {
      at: [24, 76],
      art: (
        <>
          <path d="M9.5 61C8.5 47 19 38.5 33 40 46 34 68 38 75 50 80 61 75 74 61 75.5L25 77C14 77 10 70.5 9.5 61Z" fill="#bd8558" {...line} />
          <path d="M14 55C15.5 48 21.5 43.8 30 44" {...soft} stroke="#d5a478" strokeWidth="3" />
          <path d="M37 41.5l2.5 3.8M43 39.3l2.3 3.8M27.5 57l3.2 2.6M33.5 55.5l3 2.5" {...soft} stroke="#99663f" strokeWidth="2.4" />
        </>
      ),
    },
    head: {
      at: [60, 56],
      art: (
        <>
          <Turn c="cr__ear" o={[82, 27]}>
            <path d="M76 25.5C76 18.5 81 15.5 86 17.5 91.5 20 91.5 27.5 87 31Z" fill="#99663f" {...line} />
            <path d="M81 24.5c.4-2.7 2.4-3.8 4.3-2.9 2 1 2 3.7.6 5.2Z" fill="#e8bf98" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[55, 28]}>
            <path d="M49 33C43.5 29 43.5 20.5 49.5 17.5 55 15 61 18.5 62 24.5Z" fill="#bd8558" {...line} />
            <path d="M51.5 28.7c-2-2-1.9-5.3.5-6.5 2.2-1 4.7.2 5.4 2.5Z" fill="#e8bf98" />
          </Turn>
          <path d="M45 42C45 30 55 22.5 68.5 22.5 82 22.5 91.5 30.5 91.5 42 91.5 53.5 82 61 68.5 61 61.5 61 55.5 59.3 51.5 56.5L46 58 47.3 52.5C45.7 49.5 45 46 45 42Z" fill="#bd8558" {...line} />
          <path d="M63 50C63 44.5 68.5 42 75 42S87.5 44.5 87.5 50 81.5 58.5 75 58.5 63 55.5 63 50Z" fill="#f4dcbd" />
          <path d="M66 24.5c.8 1.9 2.2 3 4 3.3M71.5 24.3c.3 1.3 1 2.2 2 2.7" {...soft} stroke="#99663f" strokeWidth="2.2" />
        </>
      ),
    },
    face: { eyes: [[61, 39.5], [82, 39.5]], brows: true, nose: [75.5, 46], noseBig: true, mouth: [75.5, 50.8], cheeks: [[54, 47.5], [87, 45.5]], cheekFill: "#e8705f" },
  },

  panda: {
    gait: "four",
    stride: 28,
    label: "panda",
    legs: [
      { k: "bf", x: 37, top: 66, w: 12.5, fill: "#332832", toe: "#332832" },
      { k: "ff", x: 67, top: 64, w: 12, fill: "#332832", toe: "#332832" },
      { k: "bn", x: 24, top: 66, w: 14, fill: "#4a3c48", toe: "#4a3c48", skin: "#fffdf8" },
      { k: "fn", x: 56, top: 62, w: 13.5, fill: "#4a3c48", toe: "#4a3c48" },
    ],
    tail: { at: [13, 60], art: <path d="M15 55C10 52.5 6 56 7 60 8.5 63.5 13 63.5 15 61.5Z" fill="#fffdf8" {...line} /> },
    torso: {
      at: [25, 76],
      art: (
        <>
          <path d="M10.5 61C10 48 20 41.5 34 42.5 48 38 67 40 73.5 51 78 61 73.5 74 60 75L26 76.5C15 76.5 11 70.5 10.5 61Z" fill="#fffdf8" {...line} />
          <path d="M44.5 41.2C41.5 51 44 65 50 75.3L60 75C73.5 74 78 61 73.5 51 68 41.5 54 39 44.5 41.2Z" fill="#4a3c48" {...line} />
          <path d="M14 68C15.5 72 19.5 74 26 73.8" {...soft} stroke="#eadfda" strokeWidth="2.8" />
        </>
      ),
    },
    head: {
      at: [60, 56],
      art: (
        <>
          <Turn c="cr__ear" o={[82, 26]}>
            <path d="M75.5 25C75 18 80 14.5 85.5 16.5 91 19 91.5 26.5 87 30.5Z" fill="#332832" {...line} />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[54, 28]}>
            <path d="M48.5 33C42.5 29 42.5 19.5 49 16.5 55 14 61.5 17.5 62 24Z" fill="#4a3c48" {...line} />
          </Turn>
          <path d="M44 42C44 30 54.5 22 68 22 82 22 92 30 92 42 92 53.5 82 60.5 68 60.5 61 60.5 55 59 51 56L45.5 57 47 52C44.8 49 44 45.5 44 42Z" fill="#fffdf8" {...line} />
          <path d="M55 43.5C52.5 39 55.5 34 60.5 33.5 65.5 33.3 68 37 66.5 41.5 65 46 57.7 48.3 55 43.5ZM87 43C89 39 86.5 34 82 33.5 77.5 33.3 75.3 37 76.8 41.3 78.3 45.3 84.8 47.3 87 43Z" fill="#4a3c48" />
          <path d="M49 50C51.5 55 58 57.7 66 57.9" {...soft} stroke="#eadfda" strokeWidth="2.6" />
          <Turn c="cr__sprig" o={[77, 53]}>
            <path d="M77 53.5L96 47" fill="none" stroke="#5f9e58" strokeWidth="3" strokeLinecap="round" />
            <path d="M88 49.5C89 44.5 92.5 42 97 42 96 46 93 49 88 49.5ZM90 49C94 48.5 97.5 50.5 99 54 95 54.5 91.5 53 90 49Z" fill="#86c474" {...thin} />
          </Turn>
        </>
      ),
    },
    face: { eyes: [[61.5, 40], [81.5, 40]], eyeFill: "#fffdf8", pupil: INK, small: true, lids: "#fffdf8", nose: [72.5, 46.5], mouth: [72.5, 49.6], cheeks: [[53, 50], [88.5, 48.5]] },
  },

  fox: {
    gait: "four",
    stride: 27,
    label: "fox",
    legs: [
      { k: "bf", x: 37, top: 64, w: 8.5, fill: "#4e2b39", toe: "#4e2b39" },
      { k: "ff", x: 65, top: 62, w: 8.5, fill: "#4e2b39", toe: "#4e2b39" },
      { k: "bn", x: 28, top: 62, w: 9.5, fill: "#ef7f47", sock: "#5f3645", toe: "#5f3645" },
      { k: "fn", x: 57, top: 62, w: 9, fill: "#ef7f47", sock: "#5f3645", toe: "#5f3645" },
    ],
    tail: {
      at: [23, 58],
      art: (
        <>
          <path d="M26 55C19 47 23.5 38 21 29.5 19 23 9.5 21 4 28-2.5 37 0 51 9 57.5 14 61 21 62 26 60.5Z" fill="#ef7f47" {...line} />
          <path d="M21 29.5C19 23 9.5 21 4 28 1.3 31.8.2 36.3.4 40.7L5.5 36.5 8 41 12.5 35.5 16 39.5 21.8 34.8C21.7 33 21.5 31.3 21 29.5Z" fill="#fff6e8" {...line} strokeWidth="2" />
          <path d="M9 48.5c1.8 3.6 4.8 6 9 7" {...soft} stroke="#cf6230" strokeWidth="2.4" />
        </>
      ),
    },
    torso: {
      at: [28, 73],
      art: (
        <>
          <path d="M19 61C19 52 26.5 48 38 49L60 46.5C71 47.5 76 57 73 65.5 70.5 71.5 63 73.5 52 72.8L31 73.5C22.8 73.5 19 68.5 19 61Z" fill="#ef7f47" {...line} />
          <path d="M56 72.7C59.5 70.5 60.8 67.3 60 63.5L63.5 66 65 60.5 69 63.5 70.5 56.5C76.5 63.5 73.5 73.8 56 72.7Z" fill="#fff6e8" />
          <path d="M34 68.5C36.5 64 35 59 31 56.5" {...soft} stroke="#cf6230" strokeWidth="2.2" />
        </>
      ),
    },
    head: {
      at: [58, 54],
      art: (
        <>
          <Turn c="cr__ear" o={[78, 25]}>
            <path d="M69 23.5C72 14 76.5 7 82 3.5 86.5 12 87.5 21.5 85.5 31Z" fill="#cf6230" {...line} />
            <path d="M76.7 13.5C78.2 9.5 80 6.2 82 3.5 84 7.3 85.3 11.3 86 15.5 82.7 13 79.7 12.5 76.7 13.5Z" fill="#4e2b39" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[52, 27]}>
            <path d="M43.5 34.5C40.5 23 40.5 11.5 43.5 1.5 52 6 58.5 13.5 62.5 23Z" fill="#ef7f47" {...line} />
            <path d="M46.6 27.5c-1.2-6-1.2-11.7 0-17 4.3 3.7 7.6 8.2 9.8 13.3Z" fill="#fff0df" />
            <path d="M41.6 14.5C41.5 9.8 42.2 5.5 43.5 1.5 47 3.3 50.2 5.7 53 8.7 49 9 45.2 11 41.6 14.5Z" fill="#5f3645" />
          </Turn>
          <path d="M43 39C43.5 28.5 53 22 64.5 22 76 22 84 27.5 86.5 36L97.5 45.3C99.5 47.5 98.5 50.5 95 51.3 88 55.5 79 59 68 59 60.5 59 54.5 57.5 50 54L42.5 55.5 45.5 50 38.5 48 43.2 44.3C42.9 42.5 42.9 40.8 43 39Z" fill="#ef7f47" {...line} />
          <path d="M97.5 45.3C99.5 47.5 98.5 50.5 95 51.3 88 55.5 79 59 68 59 60.5 59 54.5 57.5 50 54L42.5 55.5 45.5 50 41 48.7C50 45.5 58 47 65.5 50.5 73 44.5 83 42.5 94 42.5Z" fill="#fff6e8" {...line} strokeWidth="1.9" />
        </>
      ),
    },
    face: { eyes: [[61.5, 40], [80, 39]], lash: true, nose: [96, 46.5], mouthAt: "M75.5 52.2q3.6 2.2 7.6-.8", cheeks: [[52.5, 48], [86, 48.5]] },
  },

  pup: {
    gait: "four",
    stride: 26,
    label: "pup",
    legs: [
      { k: "bf", x: 37, top: 64, w: 9.5, fill: "#e4c49b", toe: "#e4c49b" },
      { k: "ff", x: 65, top: 63, w: 9.5, fill: "#e4c49b", toe: "#e4c49b" },
      { k: "bn", x: 27.5, top: 63, w: 11, fill: "#f8e3c4", toe: "#fffaf0" },
      { k: "fn", x: 56, top: 63, w: 10.5, fill: "#f8e3c4", toe: "#fffaf0" },
    ],
    tail: { at: [20, 56], art: <><Rope d="M21 57C14 55 10.5 48 13 40.5 14 37.5 17 36 20 37" w={6.4} fill="#f8e3c4" /><path d="M12.5 42.5C13.5 38 16.5 35.7 20 37" {...soft} stroke="#c08957" strokeWidth="6.4" /></> },
    torso: {
      at: [27, 74],
      art: (
        <>
          <path d="M17 62C16.5 51.5 24.5 47 37 48L60 46.5C71.5 47 76.5 57 73.5 66 71 72.5 63 75 52 74.5L29 75C20.5 75 17.3 69.5 17 62Z" fill="#f8e3c4" {...line} />
          <path d="M19 55.5C22 49.5 28.5 47.4 37 48L45.5 47.5C47 54 42.5 59.5 35.5 59 28.5 58.5 24 60 19 55.5Z" fill="#c08957" />
          <path d="M34 48.8c1 1.7 1.3 3.3 1 5M39.5 48.5c.9 1.6 1.2 3 1 4.5" {...soft} stroke="#9a6638" strokeWidth="2" />
        </>
      ),
    },
    head: {
      at: [58, 55],
      art: (
        <>
          <path d="M51 54C56 61 72 63.5 80 57L74.5 70C71.5 71.3 69 70.5 67.5 68 60.5 65.5 53.5 60.5 51 54Z" fill="#d6304f" {...line} />
          <path d="M60.5 60.8h.01M66.5 63.3h.01M73 62.3h.01M69.8 66.8h.01" {...soft} stroke="#ffd9d3" strokeWidth="2.2" />
          <path d="M44 39.5C44 28 54 21 66 21 77.5 21 86 27 88 35.5 93.5 38 96.5 42 96 47 95.5 53 89 56 82 56 77.5 58.7 72.5 59.7 66.5 59.5 53 59 44 51 44 39.5Z" fill="#f8e3c4" {...line} />
          <path d="M68.5 21.2C77.5 21.5 84.5 25.8 87.3 32.5 87.7 38.5 84.5 44 79.5 44.3 73.5 44.5 71.5 38 72 32.5 72.3 28 71 24 68.5 21.2Z" fill="#c08957" />
          <path d="M71.5 50C72 45.5 78 42.5 85 42.5 91 42.5 94.5 44.5 94.7 47.5 94.5 52 88.5 54.5 82 54.5 75.5 54.5 71.2 53.5 71.5 50Z" fill="#fffaf0" />
          <Turn c="cr__ear cr__ear--far" o={[83, 25]}>
            <path d="M78 22.5C85 20 92.5 24 93.5 31.5 94 36.5 91 39 88 36.5 84.5 33.5 82 28 78 22.5Z" fill="#9a6638" {...line} />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[54, 25]}>
            <path d="M57.5 23.5C49 19.5 40 24 38 34.5 36.5 43 38 52 43.5 53.5 49.5 54.5 51.5 47 52 40 52.5 34 54 28.5 57.5 23.5Z" fill="#b07a49" {...line} />
            <path d="M42 45.5c.6 2.3 1.6 3.7 3 4" {...soft} stroke="#d6a678" strokeWidth="2.2" />
          </Turn>
        </>
      ),
    },
    face: { eyes: [[62, 39], [80, 38.5]], nose: [88.5, 43.5], noseBig: true, mouthAt: "M88 47.5c-.3 2.7-3.8 3.5-6 1.7M88 47.5c.7 1.8 2.5 2.2 4 1.2", tongue: "M82.5 50.2C82 53.5 82.7 57 85.5 57 88.3 57 88.5 53.3 87.3 50Z", cheeks: [[58, 47], [79, 49]] },
  },

  frog: {
    gait: "hop",
    stride: 50,
    label: "frog",
    legs: [
      { k: "bf", foot: "M34 79C32 81.5 33 86 37 86H51C55.5 86 55.5 81.5 51.5 81L41 77Z", fill: "#6aa354" },
      { k: "ff", x: 74, top: 70, w: 7.5, fill: "#6aa354", toe: "#6aa354" },
      { k: "bn", foot: "M20 77C17 80.5 18 86 23 86H43.5C48.5 86 48.5 81 44 80.3L32 75Z", fill: "#8fca70" },
      { k: "fn", x: 63, top: 69, w: 8, fill: "#8fca70", toe: "#8fca70" },
    ],
    torso: {
      at: [44, 80],
      art: (
        <>
          <path d="M14 69C14 56 27 45 46 41 66 36 90 41 92.5 56 94 68 82 77 64 78.5L30 81C19.5 81 14 77.5 14 69Z" fill="#8fca70" {...line} />
          <path d="M93 59.5C92.5 69 82.5 76.6 68 78.2 66.5 70.5 72 65 79 64 84.5 63.2 89.5 62.5 93 59.5Z" fill="#f0f5cf" />
          <path d="M48 78.5C51.5 68 43 58.5 32 61" fill="none" {...thin} />
          <path d="M30 52.5h.01M38.5 48.5h.01M24.5 60h.01" {...soft} stroke="#6aa354" strokeWidth="4.6" />
        </>
      ),
    },
    head: {
      at: [66, 60],
      art: (
        <>
          <path d="M75.5 41.5C73.5 34 77.5 28 83.5 28 89.5 28 93 33.5 91.5 41 90.5 47 77 47.5 75.5 41.5Z" fill="#6aa354" {...line} />
          <path d="M51 43C48.5 34.5 53 27.5 60 27.5 67 27.5 71 34 69.5 42 68 49.5 53 50 51 43Z" fill="#8fca70" {...line} />
          <path d="M53.5 45.5C60 40 70 39.5 77 42.5" fill="none" stroke="#8fca70" strokeWidth="5" strokeLinecap="round" />
        </>
      ),
    },
    face: { eyes: [[61, 36.5], [84, 36.5]], big: true, nostrils: [[76.5, 49], [81.5, 48.8]], mouthAt: "M57 55.5C64 62.5 82 63.5 91 55", cheeks: [[55, 53.5], [88.3, 50.8]], cheekFill: "#f58a94" },
  },

  penguin: {
    gait: "two",
    stride: 19,
    label: "penguin",
    legs: [{ k: "bf", x: 55, web: true, fill: "#dd8a26" }, { k: "bn", x: 42, web: true, fill: "#f6a83f" }],
    tail: { at: [28, 74], art: <path d="M31 66C26 71 21 74.5 16.5 77 21 80.5 28.5 81 34 78.5Z" fill="#333e6b" {...line} /> },
    torso: {
      at: [49, 84],
      art: (
        <>
          <path d="M25 58C25 45 27.5 37 31 29 34 17 42 9.5 53 9.5 66 9.5 74.5 18.5 75 31 75.5 38 78 47 77.5 58 77 73.5 67 82.5 50.5 82.5S25.5 73 25 58Z" fill="#46527f" {...line} />
          <path d="M44.5 27C46 19 56 17.5 60 23.5 64 17.5 73.5 20 74 30 74.3 38 76.8 47 76.3 57.5 75.8 71 67.5 80.2 54 80.5 43 79 38.5 69.5 39 58 39.5 47 43 38 44.5 27Z" fill="#fffdf8" />
          <path d="M43.5 69C45.5 74.5 49.5 77.7 55 78" {...soft} stroke="#e6e3ee" strokeWidth="2.8" />
          <path d="M51.5 10C50 6.5 51.5 3.5 54.5 2.5 54.3 4.8 55.3 6 57.3 6.3 56.8 8 55.8 9.2 54.3 9.8Z" fill="#46527f" {...line} strokeWidth="2" />
          <path d="M34 34C36.5 25 41.5 18 48 15" {...soft} stroke="#7583b5" strokeWidth="2.6" />
        </>
      ),
    },
    arms: { near: { at: [34, 45], art: <path d="M35 42C29 47 22.5 57 21.5 66 22 70.5 26.5 70.5 29.5 67.5 35 62 38.5 53 39.5 46Z" fill="#46527f" {...line} /> }, far: { at: [75, 46], art: <path d="M74 44C80 49 84 56 85.5 63.5 85 67.5 81 67.5 78.5 65 75 61 73.5 54 73 48Z" fill="#333e6b" {...line} /> } },
    face: { eyes: [[50.5, 32], [69, 32]], beak: "M56 36.5C59 33.7 65 33.7 68 36.5 66.5 40.5 64 42.7 62 42.7S57.5 40.5 56 36.5Z", beakLine: "M57 37.3c3 1.3 7 1.3 10 0", beakFill: "#f6a83f", cheeks: [[46.5, 39.5], [72.5, 39]] },
  },

  duck: {
    gait: "two",
    stride: 17,
    label: "duckling",
    legs: [{ k: "bf", x: 54, web: true, fill: "#d9761f" }, { k: "bn", x: 42, web: true, fill: "#f2933b" }],
    torso: {
      at: [48, 84],
      art: (
        <>
          <path d="M11.5 47.5C16 53 23 55.5 31 53 38 50 45 50 52 52 65 52.5 75.5 56 76 65 76 76 65.5 81.5 49.5 81.5 28 81.5 11 70.5 11.5 47.5Z" fill="#ffdc62" {...line} />
          <path d="M71 71C67.5 76.5 60.5 78.7 50 78.7 40 78.7 31.5 76 25 71" {...soft} stroke="#f0bd38" strokeWidth="3" />
        </>
      ),
    },
    head: {
      at: [56, 54],
      art: (
        <>
          <path d="M56 13.5C51.5 10.5 51.5 5 56 2.5 55.5 6 57.5 7.5 60.5 6 62.5 5 65 6 65.5 8 62.5 8 60.5 10.5 60.5 13.5Z" fill="#ffdc62" {...line} strokeWidth="2.1" />
          <path d="M36 33C36 20.5 45.5 12.5 58 12.5 70.5 12.5 79 21 79 33 79 46 70 54.5 57.5 54.5 45 54.5 36 45.5 36 33Z" fill="#ffdc62" {...line} />
          <path d="M41 28C43 21.5 48 17.5 54 16.5" {...soft} stroke="#fff0b0" strokeWidth="2.8" />
        </>
      ),
    },
    arms: { near: { at: [44, 58], art: <><path d="M46.5 56C38 55.5 27.5 59 22 66 26 67 27.5 67 29.5 66.5 30 69.5 32.5 71 36 70 37.5 72 41 72.3 44 70 48.5 66.5 50 60 46.5 56Z" fill="#ffd04a" {...line} /></> } },
    face: { eyes: [[52, 32], [71.5, 32]], beak: "M59.5 38C61.5 34.5 68 33.5 73 35 79 35 84.5 37 84.5 40.3 84 44.5 76 46 69.5 45.5 63.5 45.2 59 42.5 59.5 38Z", beakLine: "M61 40.3C67 42.5 76 42.5 83 40", beakFill: "#f2933b", cheeks: [[46.5, 40.5]], cheekFill: "#f58a5e" },
  },

  hedgehog: {
    gait: "four",
    stride: 17,
    low: true,
    label: "hedgehog",
    legs: [
      { k: "bf", x: 36, top: 74, w: 9, fill: "#c79a70", toe: "#c79a70" },
      { k: "ff", x: 63, top: 74, w: 8.5, fill: "#c79a70", toe: "#c79a70" },
      { k: "bn", x: 27, top: 74, w: 9.5, fill: "#eccba6", toe: "#eccba6" },
      { k: "fn", x: 55, top: 74, w: 9, fill: "#eccba6", toe: "#eccba6" },
    ],
    torso: {
      at: [32, 80],
      art: <path d="M20 66C24 60 44 58 62 60 72 62 72 78 62 79.5H28C20 79.5 17 72 20 66Z" fill="#f7e2c8" {...line} />,
    },
    head: {
      at: [60, 66],
      art: (
        <>
          <path d="M50 52C54 42 66 39 74.5 43.5 80 46.5 83.5 51.5 87.5 55.5L96 59.5C98 61.5 96.5 64.7 93 65 87.5 70.5 79 74.5 69 74.5 56 74.5 46.5 63 50 52Z" fill="#f7e2c8" {...line} />
        </>
      ),
      front: (
        <>
          <path d="M66 79 60 76.5 56 80 49.5 77 44 80.5 38.5 77.5 32 81 27.5 77 20.5 79.5 19 73.5 11.5 74 13 67.5 6 65.5 10 60 4.5 55.5 10.5 52 7 45.5 14 44.5 13 37.5 20 38.5 21.5 31.5 28 34.5 32 28 37 32.5 43 27.5 46 33.5 53 31 54 37.5 61 37 60 43.5 66.5 45.5 63.5 50.5 58.5 55 60.5 60 56.5 64 60.5 68.5 59 73Z" fill="#8f6148" {...line} />
          <path d="M19 47l4 4.5M29.5 41l2.5 5.5M41 39.5l.8 6M52 42l-1.5 5.5M17.5 58.5l5 2.5M28 54.5l3.5 4.5M39.5 52l1.5 5.5M50.5 53.5l-1.5 5.5M25 68.5l5 1M36 65.5l3 4M47.5 65.5l0 5" {...soft} stroke="#c0906d" strokeWidth="2.4" />
          <Turn c="cr__sprig" o={[36, 33]}>
            <path d="M34 34C27 29.5 27 21 33 15.5 40 19 42 28 36.5 34Z" fill="#dd8a35" {...line} strokeWidth="2" />
            <path d="M35 33C34.5 27.5 34 23 33.2 19" {...soft} stroke="#b5642a" strokeWidth="1.7" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[63, 51]}>
            <path d="M58.5 53.5C55.5 49 57.5 44.5 62 44.5 66.5 44.8 68 49 66 53Z" fill="#eccba6" {...line} strokeWidth="2" />
          </Turn>
        </>
      ),
    },
    face: { eyes: [[70.5, 54.5], [83, 54.5]], small: true, nose: [95.5, 60.5], mouthAt: "M83 67.2q3.6.6 6-2.2", cheeks: [[68, 62.5], [86, 61.5]] },
  },

  sheep: {
    gait: "four",
    stride: 23,
    label: "sheep",
    legs: [
      { k: "bf", x: 36, top: 68, w: 7, fill: "#5b4552", toe: "#5b4552" },
      { k: "ff", x: 61, top: 68, w: 7, fill: "#5b4552", toe: "#5b4552" },
      { k: "bn", x: 26.5, top: 68, w: 7.5, fill: "#77606e", toe: "#77606e" },
      { k: "fn", x: 52, top: 68, w: 7.5, fill: "#77606e", toe: "#77606e" },
    ],
    tail: { at: [14, 54], art: <path d="M16 48C10.5 46 6 50 7.5 54.5 5 58 8.5 62.5 13 61L17 58Z" fill="#fffaf1" {...line} /> },
    torso: {
      at: [30, 74],
      over: true,
      art: (
        <>
          <path d="M20 38.5C23 32.5 31 31.5 35 35.5 39.5 30 48.5 30.5 52 35.5 58 32 66 35 67.5 41 74 42.5 77 50 73.5 55.5 77 61.5 73 69 66.5 69.5 64 75.5 55.5 77 50.5 73 46 77.5 37.5 77.5 33.5 73 28 76.5 20 74.5 18.5 68.5 11.5 67 9 59.5 13 54.5 9.5 48.5 13 41 20 38.5Z" fill="#fffaf1" {...line} />
          <path d="M22 51C25 47.5 30 48.5 31 52.5M37.5 43C40.5 40 45.5 41.5 46 45.5M36.5 62.5C39.5 59 45 60.5 45.5 64.5M23 63.5C25.5 61.5 28.7 62.5 29.5 65" {...soft} stroke="#e5d3c6" strokeWidth="2.6" />
        </>
      ),
    },
    head: {
      at: [64, 50],
      art: (
        <>
          <Turn c="cr__ear" o={[84, 33]}>
            <path d="M83 30C89 27.5 95.5 29.5 97.5 34.5 95 39 88 40 83.5 37Z" fill="#5b4552" {...line} />
          </Turn>
          <path d="M57 34C57 24.5 64 19 72.5 19 81.5 19 88 25 88 35 88 45.5 85 57 74 57 62.5 57 57 46 57 34Z" fill="#8f7584" {...line} />
          <path d="M66.5 50C67 45.5 70.5 43.5 75.5 43.5 80.5 43.5 84.5 45.5 84.3 49.5 83.3 53.5 80 56 74.5 56 69.5 56 66.3 53.5 66.5 50Z" fill="#a98f9d" />
          <Turn c="cr__ear cr__ear--b" o={[59, 32]}>
            <path d="M60.5 28.5C54 25.5 46.5 27.5 44 33.5 47 39.5 55 41 60.5 36.5Z" fill="#77606e" {...line} />
            <path d="M56.5 31.3c-3-.6-5.8.2-7.7 2.4" {...soft} stroke="#d9a3b4" strokeWidth="2.2" />
          </Turn>
          <path d="M59 27.5C54.5 25 55 18.5 60 17 60.5 11 68 8.5 72 12 76.5 8 84.5 10.5 85 16.5 90.5 18.5 90.5 25.5 86 27.5 83 31 78 30.5 76 27.5 72.5 31.5 67 31 65 27.5 63 29.5 60.5 29.5 59 27.5Z" fill="#fffaf1" {...line} />
          <path d="M66 18.5C68 16 72 17 72 20.5M77 17.5C79.5 16.5 82 18.5 81 21" {...soft} stroke="#e5d3c6" strokeWidth="2.4" />
        </>
      ),
    },
    face: { eyes: [[66, 38], [81.5, 38]], ink: "#fffaf1", mouthInk: INK, nose: [75.5, 46.5], mouth: [75.5, 49.4], cheeks: [[61.5, 44.5], [86, 44]], cheekFill: "#e58c9d" },
  },

  koala: {
    gait: "four",
    stride: 23,
    label: "koala",
    legs: [
      { k: "bf", x: 37, top: 68, w: 11, fill: "#939bb0", toe: "#939bb0" },
      { k: "ff", x: 66, top: 68, w: 11, fill: "#939bb0", toe: "#939bb0" },
      { k: "bn", x: 26, top: 68, w: 12, fill: "#b6bdcc", toe: "#b6bdcc" },
      { k: "fn", x: 56, top: 68, w: 12, fill: "#b6bdcc", toe: "#b6bdcc" },
    ],
    torso: {
      at: [27, 77],
      art: (
        <>
          <path d="M14 65C13.5 54 23 47.5 36 48.5L59 48C71 48.5 77 58.5 74 68 71.5 75 63 77.5 52 77L28 77.5C18.5 77.5 14.3 72.5 14 65Z" fill="#b6bdcc" {...line} />
          <path d="M55 77C62 76 64 69 62 62 68 62 74 63 75 64 74.5 72.5 68 77.3 55 77Z" fill="#f1f3f7" />
          <path d="M18 61C19.5 55.5 25 52 32.5 52.2" {...soft} stroke="#d5dae4" strokeWidth="2.8" />
        </>
      ),
    },
    head: {
      at: [60, 58],
      art: (
        <>
          <Turn c="cr__ear" o={[84, 34]}>
            <path d="M80 27C81.5 20 88 16.5 94 19 97 19.5 98.5 22 97.7 24.5 100.5 27 100.5 31.5 97.8 33.5 97.5 37.5 93.5 39.5 90 38.5Z" fill="#939bb0" {...line} />
            <path d="M85.5 28c1-3.7 4.3-5.2 7-3.7 2.5 1.7 2.6 5.7.8 8Z" fill="#f1c8d0" />
          </Turn>
          <path d="M45 42C45 29.5 55 22 68 22 81.5 22 91 30 91 42 91 54 81.5 62 68 62S45 54.5 45 42Z" fill="#b6bdcc" {...line} />
          <Turn c="cr__ear cr__ear--b" o={[52, 34]}>
            <path d="M58 25C54.5 16 45.5 12 38.5 15.5 34.5 15 32 18.5 33 22 29 25 28.5 30.5 32 33.5 31 38.5 35.5 42 39.5 41 43 44 48 43.5 50.5 41Z" fill="#b6bdcc" {...line} />
            <path d="M50.5 27.5c-2.3-5.2-7.8-7-12-4.3-3.8 2.7-3.7 8.8-.3 11.6 3 2.3 6.7 2 9.3 0Z" fill="#f1c8d0" />
            <path d="M42 26.5l-2 4M46.5 28.5l-1.5 3" {...soft} stroke="#dfa7b4" strokeWidth="2" />
          </Turn>
          <path d="M58 52C61 57 67 59.5 74 59.3" {...soft} stroke="#d5dae4" strokeWidth="2.8" />
        </>
      ),
    },
    face: { eyes: [[60, 41.5], [83, 41.5]], bigNose: "M68 41C68 36.5 70 34.5 72.5 34.5S77 36.5 77 41C77.3 46.5 76 50 72.5 50S67.7 46.5 68 41Z", mouthAt: "M69.5 53.5q3.3 2 6.5-.2", cheeks: [[54.5, 49], [87, 49]] },
  },

  axolotl: {
    gait: "four",
    stride: 18,
    low: true,
    label: "axolotl",
    legs: [
      { k: "bf", x: 36, top: 74, w: 7.5, fill: "#ee93aa", toe: "#ee93aa" },
      { k: "ff", x: 60, top: 74, w: 7.5, fill: "#ee93aa", toe: "#ee93aa" },
      { k: "bn", x: 28, top: 73, w: 8.5, fill: "#fbbecb", toe: "#fbbecb" },
      { k: "fn", x: 52, top: 73, w: 8.5, fill: "#fbbecb", toe: "#fbbecb" },
    ],
    tail: {
      at: [26, 70],
      art: (
        <>
          <path d="M30 61C22 57 14.5 51 9.5 42.5 5 46.5 1.5 54 3 61 5 70 14 77.5 28 77Z" fill="#fbbecb" {...line} />
          <path d="M24 70C16.5 68 11 62 8.5 54M15 57.5l-4.5-3M17.5 63l-6.5 1M22 67l-3.5 4.5" {...soft} stroke="#ee93aa" strokeWidth="2.3" />
        </>
      ),
    },
    torso: {
      at: [30, 78],
      art: (
        <>
          <path d="M20 69C20.5 61.5 28 59 37 59.5L60 58C70 60 72 72 64 77 58 79.5 40 79.5 29 78.5 23 78 19.5 74.5 20 69Z" fill="#fbbecb" {...line} />
          <path d="M28 76.3C38 77.8 53 77.8 62 75.3" {...soft} stroke="#ffe6ea" strokeWidth="3.2" />
          <path d="M31 65h.01M38 63.5h.01M35 69.5h.01M44 66.5h.01" {...soft} stroke="#ee93aa" strokeWidth="3.2" />
        </>
      ),
    },
    head: {
      at: [58, 70],
      art: (
        <>
          <Turn c="cr__ear" o={[88, 48]}>
            <Rope d="M85 42C88 37 91 34.5 95 34M87.5 48.5C92 46.5 95.5 46.5 99 48.5M86 54.5C90 55.5 93 57.5 95.5 61" w={2.6} fill="#d94e74" />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[46, 47]}>
            <Rope d="M49 39.5C46 32.5 41 28 34.5 27M45 46C39 42 33.5 41 27.5 43M45.5 53.5C40 53.5 35 55.5 30.5 59.5" w={3.2} fill="#e9668a" />
            <path d="M44 32.5l1-4M39.5 29l1.7-3M39 42.5l1-3.6M33.5 41.7l0-3.6M40.5 53.8l-1.5-3M35.5 56l-2.5-2.5" {...soft} stroke="#e9668a" strokeWidth="1.9" />
          </Turn>
          <path d="M43 49.5C42.5 38.5 53 31.5 67 31.5 81.5 31.5 91.5 38.5 91.5 49 91.5 61 81.5 67.5 67 67.5 53 67.5 43.5 61 43 49.5Z" fill="#fbbecb" {...line} />
          <path d="M50 57C53 62.5 59.5 64.8 67 64.8 74.5 64.8 81.5 62.5 85.5 57" {...soft} stroke="#ffe6ea" strokeWidth="3" />
          <path d="M60 36h.01M66 34.8h.01" {...soft} stroke="#ee93aa" strokeWidth="3.2" />
        </>
      ),
    },
    face: { eyes: [[56, 47.5], [83, 47.5]], mouthAt: "M62.5 51.5C65.5 57 75.5 57 78.5 51.5", cheeks: [[52, 54.5], [86.5, 54]], cheekFill: "#ee6f8f" },
  },

  capybara: {
    gait: "four",
    stride: 24,
    label: "capybara",
    legs: [
      { k: "bf", x: 35, top: 68, w: 9.5, fill: "#7f5638", toe: "#6b4730" },
      { k: "ff", x: 62, top: 68, w: 9, fill: "#7f5638", toe: "#6b4730" },
      { k: "bn", x: 24, top: 67, w: 11, fill: "#b98a60", toe: "#8c6242" },
      { k: "fn", x: 53, top: 67, w: 10, fill: "#b98a60", toe: "#8c6242" },
    ],
    torso: {
      at: [26, 76],
      art: (
        <>
          <path d="M10.5 60C10 45.5 21 39.5 36 41L60 42.5C70 45 74.5 56 71.5 66 69 73.5 61 76.5 50 76L27 77C15 77 11 70 10.5 60Z" fill="#b98a60" {...line} />
          <path d="M15 55C16.5 48.5 22 45 30 45" {...soft} stroke="#d5ab80" strokeWidth="2.8" />
          <path d="M26 53l4 1.6M34 50.5l4 1.6M23 62.5l4 1.6M33 60l4 1.6M42 55.5l4 1.6M41 66l4 1.6" {...soft} stroke="#94694a" strokeWidth="2.3" />
        </>
      ),
    },
    head: {
      at: [58, 56],
      art: (
        <>
          <path d="M76 23.5C77.5 18.5 83 18.5 84.5 22.5 85.3 25 84.5 27.5 82.5 28.5Z" fill="#8c6242" {...line} />
          <path d="M49 38C49.5 28.5 58.5 23.5 70 24 80 24 86.5 27.5 90 33.5 95 36.5 97 41.5 96.5 47.5 96 55.5 88.5 59.5 77 59.5 60 60.5 48.5 52 49 38Z" fill="#b98a60" {...line} />
          <path d="M77.5 42C80 37 86 34.8 90.5 35.5 94 37.5 95.3 42 95 47.3 94.5 54.5 88 58 78.5 58 75.5 53 75 47 77.5 42Z" fill="#94694a" />
          <Turn c="cr__ear cr__ear--b" o={[58, 29]}>
            <path d="M54 32C49 28.5 49.5 21 55 19.5 60 18.5 63 22 62 27Z" fill="#a5764f" {...line} />
            <path d="M55.5 27.5c-1.2-1.6-.9-3.8.8-4.3" {...soft} stroke="#8c6242" strokeWidth="2.2" />
          </Turn>
          <Turn c="cr__hat" o={[70, 24]}>
            <path d="M61.5 15C61.5 9 65.5 5.5 71 5.5S80.5 9 80.5 15 76.5 24 71 24 61.5 21 61.5 15Z" fill="#f79f35" {...line} />
            <path d="M65 13.5C65.5 11 67 9.4 69 8.8" {...soft} stroke="#ffd08a" strokeWidth="2.2" />
            <path d="M71 6C70.5 3.5 72 .5 76 0 79 0 81 1.5 82 3.5 78.5 6.5 74.5 7.5 71 6Z" fill="#79b566" {...line} strokeWidth="2" />
          </Turn>
        </>
      ),
    },
    face: { eyes: [[64, 38], [79.5, 36.5]], calm: true, nostrils: [[86, 40.5], [91.5, 40.8]], mouthAt: "M82 51.5C85 53.5 90 53 93 50.5", cheeks: [[59, 46], [73, 48]], cheekFill: "#e8806c" },
  },

  ghost: {
    gait: "float",
    stride: 40,
    label: "small ghost",
    tail: {
      at: [36, 66],
      art: <path d="M30 56C27 66 20 73 8.5 76.5 13 79 18.5 79 23 77.5 22 80.5 20 83 17.5 85 27 85.5 38 80 44 70Z" fill="#efe8fb" {...line} />,
    },
    torso: {
      at: [52, 78],
      art: (
        <>
          <path d="M27 44C27 26 38 13 54 13 70 13 80.5 25.5 80.5 42 80.5 54 80 65 77.5 74.5 74 79.5 69.5 78.5 67 73 64 79.5 57.5 80.5 54 74.5 50 80.5 42.5 79.5 40.5 72.5 32.5 69.5 27 58 27 44Z" fill="#fffdff" {...line} />
          <path d="M32 47C32 57 35.5 65 41.5 68.5" {...soft} stroke="#dfd3f3" strokeWidth="3" />
          <path d="M34 34C36.5 26 42 20.5 49 18.5" {...soft} stroke="#fff" strokeWidth="2.8" />
        </>
      ),
    },
    arms: { near: { at: [40, 54], art: <path d="M44 51C38 48.5 31.5 50.5 29 55.5 30.5 60.5 38.5 61.5 44.5 58.5Z" fill="#fffdff" {...line} /> }, far: { at: [78, 53], art: <path d="M78.5 50C83.5 47.5 89 49 91.5 53.5 90.5 58.5 83.5 59.5 78 57Z" fill="#efe8fb" {...line} /> } },
    face: { eyes: [[52, 40], [70.5, 40]], tall: true, mouthOpen: [62, 49.5], cheeks: [[46, 47.5], [75, 47]] },
  },

  onigiri: {
    gait: "two",
    stride: 20,
    label: "rice ball",
    legs: [{ k: "bf", x: 57, fill: "#ece2d6" }, { k: "bn", x: 42, fill: "#fffdf6" }],
    torso: {
      at: [49, 82],
      art: (
        <>
          <path d="M39.5 21C43 13.5 47.5 10.5 52 10.5S61 13.5 64.5 20.5L81 55.5C86.5 67.5 82 78 69 79.5 57 81 43 81 31.5 79.5 18.5 78 14 68 19.5 56Z" fill="#fffdf6" {...line} />
          <path d="M20.5 68C22.5 74 27.5 76.8 34 77.3" {...soft} stroke="#e9ded0" strokeWidth="3" />
          <path d="M36 57.5C44 60 62 60 71.5 57L74.5 79C66 80.5 42 81.2 33.5 79.7Z" fill="#35503f" {...line} />
          <path d="M39.5 63.5C40 69 39.5 73 39 77M48 65c.2 5 0 8.5-.2 13" {...soft} stroke="#5a7a63" strokeWidth="2.2" />
          <path d="M43.5 25.5h.01M49.5 20.5h.01M59 24.5h.01M34 43h.01M28 57.5h.01M74.5 50h.01M69 37h.01" {...soft} stroke="#e2d4c4" strokeWidth="3.4" />
          <path d="M55 10.7C52.5 6 55 1.5 60 1 65 1 67 4.5 65.5 8 64 11.5 59.5 13 55 10.7Z" fill="#d6304f" {...line} strokeWidth="2" />
          <path d="M58.5 5c.8-1 1.9-1.3 3-1" {...soft} stroke="#ff9fae" strokeWidth="1.7" />
        </>
      ),
    },
    arms: { near: { at: [30, 54], art: <path d="M31 50C24.5 50.5 19 55 18 60.5 20.5 64 28.5 62.5 33 57Z" fill="#fffdf6" {...line} /> }, far: { at: [77, 53], art: <path d="M76 49.5C82 50 87 54 88 59 86 62.5 79 61.5 75.5 57Z" fill="#ece2d6" {...line} /> } },
    face: { eyes: [[48, 41], [66, 41]], mouth: [57.5, 46.5], cheeks: [[42, 48], [71.5, 47.5]] },
  },

  mushroom: {
    gait: "two",
    stride: 18,
    label: "mushroom",
    legs: [{ k: "bf", x: 56, fill: "#d9bb95" }, { k: "bn", x: 43, fill: "#f1d9b8" }],
    torso: {
      at: [49, 82],
      art: (
        <>
          <path d="M31 47C31 41 39 39 51 39S71 41 71.5 47C72 58 75.5 66 71.5 74 67 81 60 82 51 82S34.5 81 30.5 74 30.5 58 31 47Z" fill="#fff1da" {...line} />
          <path d="M35 68C36.5 74.5 41 78.3 48 78.7" {...soft} stroke="#ecd2ac" strokeWidth="3" />
        </>
      ),
    },
    head: {
      at: [50, 46],
      art: (
        <Turn c="cr__hat" o={[50, 44]}>
          <path d="M20 45.5C30 50 74 50 82.5 45 78 40 62 38.5 50 38.5S25 40.5 20 45.5Z" fill="#f3d8b4" {...line} strokeWidth="2" />
          <path d="M9 40C8.5 21.5 26 6 49 6 73.5 6 92 21 91.5 39 91 47.5 72 41.5 50.5 41.5S9.5 49 9 40Z" fill="#d6304f" {...line} />
          <path d="M37 15.5C38 10.5 46.5 9 51.5 12 56.5 15 55 22 48.5 23.5 42 24.5 36 21 37 15.5ZM15.5 33C15 27.5 20 23 25.5 25 30.5 27 31 34 26 36.5 21 38.5 16 38 15.5 33ZM69.5 25.5C70.5 20.5 77 19.5 81 23 85 27 85.5 33 81.5 34.5 76 36 68.5 31 69.5 25.5ZM48 33.5C48.5 30 55 29.5 57.5 32 59.5 34.5 57.5 37.5 53.5 37.5 50 37.5 47.5 36.5 48 33.5Z" fill="#fff8ee" />
          <path d="M15 27C18.5 19.5 25 14 32.5 11.5" {...soft} stroke="#f2788a" strokeWidth="2.8" />
        </Turn>
      ),
    },
    arms: { near: { at: [33, 60], art: <path d="M34 56.5C28 56.5 22.5 60.5 21.5 66 24 69.5 32 68 36 63Z" fill="#fff1da" {...line} /> }, far: { at: [73, 59], art: <path d="M72 56C78 56 82.5 59.5 83.5 64.5 81.5 68 75 67 71.5 62.5Z" fill="#f1d9b8" {...line} /> } },
    face: { eyes: [[46, 57.5], [63.5, 57.5]], mouth: [55.5, 62.8], cheeks: [[40.5, 64], [69, 63.5]], under: true },
  },
};
