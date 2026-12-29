// Who the little ones are (round 3): each drawn as itself, from the side with its face half towards you, on a sheet of
// 100 by 92 with the ground at 86, looking right. critters.jsx puts the parts together and critters.css moves them. The
// animals are here, the ones from the old stories in castTales.jsx, the ones nobody else has in castNovel.jsx; round 7 brought
// the wood (castWoods.jsx), the sea (castSea.jsx) and the sweet ones (castSweet.jsx).
//
// What a kind says of itself:
//   gait    "four" (four feet), "hop" (bunny, dragon), "two" (upright on two feet) or "float"
//   stride  how far one round of its steps carries it, in the drawing's own units; critters.css moves a standing
//           foot back by exactly its share of that, so on moving ground no foot slides
//   legs    { k: which, x: middle, top, w, fill }: "bf" and "ff" are the far ones (drawn behind), "bn", "fn" the near
//   tail, torso, head: { at: what it turns around, art }; ear parts wear `cr__ear`, whose own turning point is `o`
//   face    eyes [[x, y], [x, y]], nose and mouth where they belong
//   and, where a kind has them: `base` (what it rides on), `back` (wings), `fx` (sparks, rain, steam), `lap` (the feet
//   someone who floats has when they sit)
import { INK, Rope, Turn, line, soft, thin } from "./castParts.jsx";
import { NOVEL } from "./castNovel.jsx";
import { SWEET } from "./castSweet.jsx";
import { TALES } from "./castTales.jsx";
import { SEA } from "./castSea.jsx";
import { WOODS } from "./castWoods.jsx";
export { INK, line };

const cat = (c) => ({
  gait: "four",
  stride: 30,
  legs: [
    { k: "bf", x: 37, top: 64, w: 9, fill: c.shade, toe: c.toe },
    { k: "ff", x: 65, top: 62, w: 9, fill: c.shade, toe: c.toe },
    { k: "bn", x: 27, top: 63, w: 10, fill: c.skin, toe: c.sock },
    { k: "fn", x: 56, top: 62, w: 9.5, fill: c.skin, toe: c.sock },
  ],
});

const ANIMALS = {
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
    face: { eyes: [[60, 39.5], [80, 39.5]], soul: true, nose: [71.5, 45.5], mouth: [71.5, 48.4], cheeks: [[53, 46.5], [85, 46]] },
  },

  midnight: {
    ...cat({ skin: "#5d4d74", shade: "#473a5c", sock: "#5d4d74", toe: "#473a5c" }),
    label: "midnight cat",
    stride: 32,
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
    face: { eyes: [[60.5, 47], [80.5, 47]], soul: true, nose: [72, 52.3], noseFill: "#ef8a9c", mouth: [72, 55.2], teeth: true, cheeks: [[54, 54], [85, 53.5]] },
  },

  bear: {
    gait: "four",
    stride: 36,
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
    face: { eyes: [[61, 39.5], [82, 39.5]], soul: true, brows: true, nose: [75.5, 46], noseBig: true, mouth: [75.5, 50.8], cheeks: [[54, 47.5], [87, 45.5]], cheekFill: "#e8705f" },
  },

  panda: {
    gait: "four",
    stride: 34,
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
    stride: 32,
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
    face: { eyes: [[61.5, 40], [80, 39]], soul: true, lash: true, nose: [96, 46.5], mouthAt: "M75.5 52.2q3.6 2.2 7.6-.8", cheeks: [[52.5, 48], [86, 48.5]] },
  },

  penguin: {
    gait: "two",
    stride: 23,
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
    face: { eyes: [[50.5, 32], [69, 32]], soul: true, beak: "M56 36.5C59 33.7 65 33.7 68 36.5 66.5 40.5 64 42.7 62 42.7S57.5 40.5 56 36.5Z", beakLine: "M57 37.3c3 1.3 7 1.3 10 0", beakFill: "#f6a83f", cheeks: [[46.5, 39.5], [72.5, 39]] },
  },

  duck: {
    gait: "two",
    stride: 21,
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
    face: { eyes: [[52, 32], [71.5, 32]], soul: true, beak: "M59.5 38C61.5 34.5 68 33.5 73 35 79 35 84.5 37 84.5 40.3 84 44.5 76 46 69.5 45.5 63.5 45.2 59 42.5 59.5 38Z", beakLine: "M61 40.3C67 42.5 76 42.5 83 40", beakFill: "#f2933b", cheeks: [[46.5, 40.5]], cheekFill: "#f58a5e" },
  },

  axolotl: {
    gait: "four",
    stride: 22,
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
    face: { eyes: [[56, 47.5], [83, 47.5]], soul: true, mouthAt: "M62.5 51.5C65.5 57 75.5 57 78.5 51.5", cheeks: [[52, 54.5], [86.5, 54]], cheekFill: "#ee6f8f" },
  },

  capybara: {
    gait: "four",
    stride: 28,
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

};

/** The three shelves of the sheet they're picked from (CritterSheet.jsx), and everyone by their key. */
export const SHELVES = [
  { key: "animals", label: "animals", kinds: Object.keys(ANIMALS) },
  { key: "woods", label: "in the woods", kinds: Object.keys(WOODS) },
  { key: "sea", label: "by the sea", kinds: Object.keys(SEA) },
  { key: "tales", label: "from old stories", kinds: Object.keys(TALES) },
  { key: "novel", label: "one of a kind", kinds: Object.keys(NOVEL) },
  { key: "sweet", label: "sweet little things", kinds: Object.keys(SWEET) },
];
// (New ones go at the end: when somebody blinks comes from their place in the list.)
export const CAST = { ...ANIMALS, ...TALES, ...NOVEL, ...WOODS, ...SEA, ...SWEET };
