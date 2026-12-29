// The ones from the sea and its shore (round 7), drawn like everyone in cast.jsx: 100 by 92, the ground at 86, looking right.
import { Bit, HEART, INK, Turn, line, soft, thin } from "./castParts.jsx";

export const SEA = {
  otter: {
    gait: "two",
    stride: 24,
    label: "otter",
    legs: [{ k: "bf", x: 60, web: true, fill: "#6b4636" }, { k: "bn", x: 44, web: true, fill: "#855a43" }],
    tail: {
      at: [38, 76],
      art: (
        <>
          <path d="M44 68C36 71.5 26 72.5 17 69 11 66.8 6 68 5 72 4.3 76 8.5 79 14 80.5 25 83.5 37 83 46 79Z" fill="#a1704f" {...line} />
          <path d="M14 75.5C22 78 30.5 78.2 38.5 76" {...soft} stroke="#7f5440" strokeWidth="2.4" />
        </>
      ),
    },
    torso: {
      at: [52, 82],
      art: (
        <>
          <path d="M41 48C34.5 55.5 32 65.5 34 74 36 81.5 44.5 83 53 83S70 81.5 72 74C74 65.5 71.5 55.5 65 48Z" fill="#a1704f" {...line} />
          <path d="M55 52C48.5 58.5 46 68.5 49 76.3 51.5 81 65 81 68 76.3 71 68.5 69.5 58.5 64.5 52Z" fill="#f7e3c8" />
          <path d="M38 71C37.5 65.5 39 60.5 42 56.5" {...soft} stroke="#c79670" strokeWidth="2.7" />
        </>
      ),
    },
    head: {
      at: [54, 53],
      art: (
        <>
          <Turn c="cr__ear" o={[76, 25]}>
            <path d="M71.5 24C71.5 18.5 76 15.5 80 17.5 84 20 83.5 26 79.5 28.5Z" fill="#855a43" {...line} />
          </Turn>
          <Turn c="cr__ear cr__ear--b" o={[38, 27]}>
            <path d="M34 31C29 28.5 28 22 32 19 36.5 16 41.5 19 42.5 24.5Z" fill="#a1704f" {...line} />
            <path d="M35.5 27.5c-1.6-1.3-1.6-3.7-.2-4.7 1.5-1 3.2-.2 4 1.4Z" fill="#6b4636" />
          </Turn>
          <path d="M31.5 38C31.5 25.5 41 16.5 55.5 16.5S79.5 25.5 79.5 38C79.5 49.5 69.5 56.5 55.5 56.5S31.5 49.5 31.5 38Z" fill="#a1704f" {...line} />
          <path d="M37 44.5C38.5 38.5 45.5 36.5 51.5 38.5 55.5 40 57.5 40 61.5 38.5 67.5 36.5 74.5 38.5 76 44.5 74.5 51 66.5 55.2 56 55.2S38.5 51 37 44.5Z" fill="#f7e3c8" />
          <path d="M37 32C39 26 43.5 21.8 49.5 20" {...soft} stroke="#c79670" strokeWidth="2.8" />
          <path d="M44.5 47.5l-9.5-1.5M44.5 50l-8.5 1.8M71.5 47l9-1.8M71.5 49.5l8 1.4" {...soft} stroke={INK} strokeWidth="1.1" opacity=".5" />
        </>
      ),
    },
    arms: {
      far: {
        at: [65, 56],
        art: <path d="M63 53.5C70 55 74.5 59 75.5 64.5 74.5 68.5 70 69.5 66 67.5L59.5 64.5" fill="#855a43" {...line} />,
      },
      near: {
        at: [43, 57],
        art: (
          <>
            <path d={HEART} transform="translate(56 66.5) rotate(-4) scale(1.9)" fill="#d6304f" stroke={INK} strokeWidth="1.15" strokeLinejoin="round" />
            <path d="M51.5 61.5c.5-1.3 1.5-2 2.8-2" {...soft} stroke="#ff9fae" strokeWidth="1.9" />
            <path d="M46 54C38.5 56 34 61.5 34.5 67.5 37 71.5 43 72 49.5 69.5 52 68 51.5 64 48.5 64 45.5 64.5 44 64.5 43.5 63.5" fill="#a1704f" {...line} />
          </>
        ),
      },
    },
    face: { eyes: [[46, 35.5], [66, 35.5]], soul: true, nose: [56.5, 41.5], noseBig: true, mouth: [56.5, 46.3], cheeks: [[40, 45.5], [73, 45.3]], cheekFill: "#f08a72" },
  },

  seal: {
    gait: "hop",
    stride: 26,
    label: "seal pup",
    legs: [
      { k: "ff", x: 0, at: [66, 72], foot: "M62 70C68 73 74.5 78.5 78.5 83.5 78 86.3 74.5 86.3 71 85.7 65 84.7 60 82 57.5 78Z", fill: "#c3cbdf" },
      { k: "fn", x: 0, at: [52, 72], foot: "M46.5 69C46 76 47.5 81.5 51.5 85.3 54.5 87 60 86.5 64.5 85.5 66 84.5 65.5 83 64 82 59.5 79.5 57.5 75.5 57.5 70.5", fill: "#e4e9f4" },
    ],
    tail: {
      at: [17, 74],
      art: (
        <>
          <path d="M21 71C15 70.5 9.5 66 7.5 59.5 11.5 58.5 15.5 60 18 63 18.5 58.5 21.5 55.5 25.5 54.5 27.5 60 27 66.5 24.5 71Z" fill="#c3cbdf" {...line} />
          <path d="M12.5 62.5C14.5 64.5 16.5 66.5 18 68.8M23.5 59.5C23.5 62.5 23 65.5 22 68.3" fill="none" {...thin} opacity=".6" />
        </>
      ),
    },
    torso: {
      at: [46, 84],
      art: (
        <>
          <path d="M14 73C17.5 66.5 27 60.5 38 56 46 52.5 52 49 60 48.5 71 48.5 76.5 57.5 75 67 73.5 77.5 65 85.5 52 85.8L27 86C17.5 86 11 80 14 73Z" fill="#f3f5fb" {...line} />
          <path d="M16 78.5C24 82 40 82.5 52 80.5 62 78.5 70 73.5 74 67 73.5 77.5 65 84.6 52 84.7L27 84.9C21 84.9 17 82.5 16 78.5Z" fill="#d3daea" />
          <path d="M30 63.5h.01M37.5 61.5h.01M33 69.5h.01M26 70.5h.01" {...soft} stroke="#c3cbdf" strokeWidth="3.6" />
        </>
      ),
    },
    head: {
      at: [60, 60],
      art: (
        <>
          <path d="M41.5 40.5C41.5 28 51 20 65.5 20S89.5 28 89.5 40.5C89.5 53.5 80 61.5 65.5 61.5S41.5 53.5 41.5 40.5Z" fill="#f3f5fb" {...line} />
          <path d="M45.5 47C48.5 54 55.5 58.7 64 58.9" {...soft} stroke="#d3daea" strokeWidth="2.8" />
          <path d="M47.5 34C50 28 55 24.3 61 23.5" {...soft} stroke="#fff" strokeWidth="2.8" />
          <path d="M57 28.5q2-1.3 4-.2M75.5 28.3q2-1.1 4 .2" {...soft} stroke="#aab4cc" strokeWidth="2.2" />
          <path d="M59.5 51.5l-9.5-.5M60 54l-8.5 2.5M84 51l9-1.5M83.5 53.5l8 1.6" {...soft} stroke={INK} strokeWidth="1.1" opacity=".5" />
        </>
      ),
    },
    face: { eyes: [[57.5, 41], [79.5, 41]], soul: true, nose: [69.5, 46.5], noseBig: true, mouth: [69.5, 51.3], cheeks: [[51, 49], [85.5, 48.5]] },
  },

  octopus: {
    gait: "two",
    stride: 22,
    label: "octopus",
    lap: false,
    legs: [{ k: "bf", x: 61, foot: "curl", fill: "#d95f56", toe: "#d95f56" }, { k: "bn", x: 43, foot: "curl", fill: "#f2826e", toe: "#f2826e" }],
    back: (
      <>
        <Bit n="limb-far" o={[70, 60]}>
          <path d="M66 55C76 57 80.5 64 80.5 71.5 80.5 80 92 80.5 92.5 73 92.7 68.5 87.5 67.5 86.5 71.5" fill="none" {...line} strokeWidth="10" />
          <path d="M66 55C76 57 80.5 64 80.5 71.5 80.5 80 92 80.5 92.5 73 92.7 68.5 87.5 67.5 86.5 71.5" {...soft} stroke="#d95f56" strokeWidth="5.6" />
        </Bit>
        <Bit n="limb" o={[34, 62]}>
          <path d="M39 57C28.5 59 24.5 66 24.5 73 24.5 80.5 12.5 81 12 73.5 11.8 69 17 68 18 72" fill="none" {...line} strokeWidth="10.5" />
          <path d="M39 57C28.5 59 24.5 66 24.5 73 24.5 80.5 12.5 81 12 73.5 11.8 69 17 68 18 72" {...soft} stroke="#f2826e" strokeWidth="6.1" />
        </Bit>
      </>
    ),
    torso: {
      at: [52, 82],
      art: (
        <>
          <path d="M34 58C24 50.5 19.5 40.5 22 30 25.5 17 37.5 9 52.5 9S79.5 17 83 30C85.5 40.5 81 50.5 71 58 70.5 65 73 71 75 75.5 76.5 80 72 83.5 67.5 81.5 64.5 80 63.3 77 61.5 74.5 59.5 78.5 56.5 81.5 52.5 81.5S45.5 78.5 43.5 74.5C41.7 77 40.5 80 37.5 81.5 33 83.5 28.5 80 30 75.5 32 71 34.5 65 34 58Z" fill="#f2826e" {...line} />
          <path d="M28 33C31 23.5 38 17 47 14.7" {...soft} stroke="#ffb7a1" strokeWidth="3.2" />
          <path d="M66.5 17.5h.01M72.5 23h.01M65 24.5h.01" {...soft} stroke="#d95f56" strokeWidth="4.2" />
          <path d="M46 60C49.5 62 55.5 62 59 60M43.5 73C44.5 70.5 45 68 45 65.5M61.5 73C60.5 70.5 60 68 60 65.5" {...soft} stroke="#d95f56" strokeWidth="2.4" />
          <path d="M35.5 76.5h.01M52.5 76h.01M69.5 76.5h.01M38 69.5h.01M52.5 69.5h.01M67 69.5h.01" {...soft} stroke="#ffd2bf" strokeWidth="3.3" />
        </>
      ),
    },
    arms: {
      near: { at: [30, 53], art: <><path d="M32 48.5C24 46 14 46.5 9 52.5 6 57.5 10.5 62.5 15 60 20 57 26.5 57.5 34 59.5" fill="#f2826e" {...line} /><path d="M15 55.5h.01M21.5 53.3h.01" {...soft} stroke="#ffd2bf" strokeWidth="2.9" /></> },
      far: { at: [75, 52], art: <path d="M73.5 47.5C81.5 45.5 91 46 96 52 99 57 94.5 62 90 59.5 85 56.5 79 57 71.5 58.5Z" fill="#d95f56" {...line} /> },
    },
    face: { eyes: [[42.5, 38], [63.5, 38]], soul: true, smile: [53.3, 45.7, 3.6], cheeks: [[35.5, 46], [70.8, 45.7]], cheekFill: "#d6304f" },
  },

  turtle: {
    gait: "four",
    stride: 19,
    low: true,
    label: "little turtle",
    legs: [
      { k: "bf", x: 36, top: 73, w: 9, fill: "#6fa66c", toe: "#6fa66c" },
      { k: "ff", x: 60, top: 73, w: 9, fill: "#6fa66c", toe: "#6fa66c" },
      { k: "bn", x: 26, top: 72, w: 10.5, fill: "#97cd8c", toe: "#97cd8c" },
      { k: "fn", x: 51, top: 72, w: 10.5, fill: "#97cd8c", toe: "#97cd8c" },
    ],
    tail: { at: [16, 74], art: <path d="M19 69C13.5 70 9 73.5 6 78.5 11 80 16.5 79.5 20.5 77Z" fill="#97cd8c" {...line} /> },
    torso: {
      at: [34, 78],
      art: (
        <>
          <path d="M56 74C58 65 61 58 66 52L81 59C78.5 65 76 70 72 75.5Z" fill="#83bd7c" {...line} />
          <path d="M14 68C12.5 46 24.5 33.5 40 33.5S67.5 46 66.5 68Z" fill="#d98f4e" {...line} />
          <path d="M33 43.5H47L53 54 47 65H33L27 54ZM33 43.5L29.5 36M47 43.5L50.5 36M53 54H64.5M27 54H15.5M33 65L31 71M47 65L49 71" fill="#eeb06c" stroke="#a5602f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19.5 51.5C22 45 26 40.5 31 38.3" {...soft} stroke="#f7cc95" strokeWidth="2.8" />
          <path d="M14 68C12.5 46 24.5 33.5 40 33.5S67.5 46 66.5 68" fill="none" {...line} />
          <path d="M13.5 65.5H67.5C71.5 65.5 72.5 72.5 68.5 74 61 77 20 77 12.5 74 8.5 72.5 9.5 65.5 13.5 65.5Z" fill="#f6dca6" {...line} />
          <path d="M22 71.3C34 72.6 47 72.6 59 71.3" {...soft} stroke="#dcb873" strokeWidth="2.2" />
        </>
      ),
    },
    head: {
      at: [70, 68],
      art: (
        <>
          <path d="M53.5 48.5C53.5 37 62.5 29.5 74.5 29.5S95.5 37 95.5 48.5 86.5 67 75 67S53.5 60 53.5 48.5Z" fill="#97cd8c" {...line} />
          <path d="M58 54.5C60.5 60.5 66.5 64.3 74 64.5" {...soft} stroke="#6fa66c" strokeWidth="2.7" />
          <path d="M59.5 42.5C61.5 37.5 65.5 34 71 33" {...soft} stroke="#c6e8ba" strokeWidth="2.8" />
          <path d="M80 34.5h.01M85.5 38h.01M79.5 39.5h.01" {...soft} stroke="#6fa66c" strokeWidth="3.3" />
        </>
      ),
    },
    face: { eyes: [[67, 48.5], [86, 48.5]], soul: true, smile: [77.5, 55.5, 4], cheeks: [[61.5, 56], [90, 55.5]], cheekFill: "#f0817a" },
  },

  whale: {
    gait: "float",
    stride: 44,
    label: "little whale",
    down: 0,
    base: (
      <Bit n="wave" o={[50, 86]}>
        <path d="M3 86C3 78 9.5 75 15.5 77.5 21 80 26 79.5 31 77 37.5 73.5 45 74 50.5 77 57 80.5 64 80 69 76.5 75 72.5 83 72 88.5 75.5 93 78.5 95.5 82 96.5 86" fill="#9ad3e4" {...line} />
      </Bit>
    ),
    tail: {
      at: [26, 62],
      art: (
        <>
          <path d="M18.5 47.5C10 48 3 43.5 1.5 35 8.5 32.5 15.5 34.5 19.5 40 20 32 25 26 32.5 24.5 35.5 33 32.5 42 25 47Z" fill="#6b93d1" {...line} />
          <path d="M40 78C25 77 15.5 63 17.5 46.5L26.5 46C27.5 53 32.5 57.5 40 57Z" fill="#6b93d1" {...line} />
          <path d="M22 54C23.5 61 28 66.5 34 69" {...soft} stroke="#9bbbe8" strokeWidth="2.6" />
        </>
      ),
    },
    torso: {
      at: [58, 82],
      art: (
        <>
          <path d="M31 60C31 41.5 44 30.5 62 30.5 80.5 30.5 93.5 42 93.5 58.5 93.5 75 80 84.5 62 84.5 43 84.5 31 76 31 60Z" fill="#6b93d1" {...line} />
          <path d="M44 72.5C53 66.5 78 67.5 93 60 92.5 75.5 79.5 83.3 62 83.3 53 83.3 45.5 81.3 40 77.5 40 75.5 41.5 74 44 72.5Z" fill="#f3f8fd" />
          <path d="M56 74.5C58 76.5 60 79 61 82M66.5 73.5C68.5 75.5 70 78.3 70.8 81.3M77 71.5C78.5 73.5 79.5 76 80 78.5" {...soft} stroke="#b7cde8" strokeWidth="2.1" />
          <path d="M36.5 53C39 43.5 46 37.3 55.5 35.5" {...soft} stroke="#9bbbe8" strokeWidth="3" />
          <path d="M31 60C31 41.5 44 30.5 62 30.5 80.5 30.5 93.5 42 93.5 58.5 93.5 75 80 84.5 62 84.5" fill="none" {...line} />
        </>
      ),
    },
    head: { at: [62, 34] },
    arms: {
      near: { at: [48, 71], art: <path d="M53 67.5C46 66.5 38.5 69 34 75 37.5 79.5 46.5 79.8 54 75.5Z" fill="#547cbb" {...line} /> },
    },
    fx: (
      <>
        <Bit n="spout" o={[63, 30]}>
          <path d="M63 28.5C63.5 21.5 61.5 16 56 14.5 50.5 13.5 48 17.5 49.5 21.5M63 28.5C62.5 20.5 65 14 71 12.5 77 11.5 79.5 16 77.5 20.5" fill="none" {...line} strokeWidth="6.6" />
          <path d="M63 28.5C63.5 21.5 61.5 16 56 14.5 50.5 13.5 48 17.5 49.5 21.5M63 28.5C62.5 20.5 65 14 71 12.5 77 11.5 79.5 16 77.5 20.5" {...soft} stroke="#c9ecf7" strokeWidth="2.8" />
        </Bit>
        <Bit n="foam" o={[50, 86]}>
          <path d="M7 86C9.5 81.5 15 80 20 82.5 25 85 30 84.5 34.5 82 40 79 47 79.5 51.5 82.3 56.5 85 62 84.5 66.5 82.3 72 79.5 79 80 83.5 83 85.5 84.2 87 85 89 86" fill="#c9ecf7" {...line} />
        </Bit>
      </>
    ),
    face: { eyes: [[57, 55], [81, 54.5]], soul: true, smile: [69.5, 61.5, 4.2], cheeks: [[49.8, 61.8], [87.5, 61.3]], cheekFill: "#f28a94" },
  },

  jellyfish: {
    gait: "float",
    stride: 36,
    label: "jellyfish",
    down: 5,
    tail: {
      at: [50, 54],
      art: (
        <>
          <path d="M34 54C30.5 61 38 66 34 72.5 31.5 77 34 80.5 32 84M67 54C70.5 61 63 66 67.5 72.5 70 77 67.5 80 70 83.5M50.5 55C46.5 62 54.5 67 50.5 74 48.5 78 51 81 50 85" fill="none" {...line} strokeWidth="6.8" />
          <path d="M34 54C30.5 61 38 66 34 72.5 31.5 77 34 80.5 32 84M67 54C70.5 61 63 66 67.5 72.5 70 77 67.5 80 70 83.5M50.5 55C46.5 62 54.5 67 50.5 74 48.5 78 51 81 50 85" {...soft} stroke="#f0a9c0" strokeWidth="2.9" />
          <path d="M42 54C37.5 60 46 64.5 42.5 71 40.5 74.5 42.5 77 41.5 79.5M59 54C63 60 55 64.5 58.5 71 60.5 74.5 58.5 77 60 79.5" fill="none" {...line} strokeWidth="8.6" />
          <path d="M42 54C37.5 60 46 64.5 42.5 71 40.5 74.5 42.5 77 41.5 79.5M59 54C63 60 55 64.5 58.5 71 60.5 74.5 58.5 77 60 79.5" {...soft} stroke="#dccdf7" strokeWidth="4.4" />
        </>
      ),
    },
    torso: {
      at: [50, 60],
      art: (
        <>
          <path d="M16 49C13 25 29 8 50.5 8S88 25 85 49C85.5 54.5 80 57.5 76 54.5 73.5 59.5 66.5 60 63.5 55.5 60.5 60.5 53.5 61 50.5 56 47.5 61 40.5 60.5 37.5 55.5 34.5 60 27.5 59.5 25 54.5 21 57.5 15.5 54.5 16 49Z" fill="#cbb7f2" {...line} />
          <path d="M18.5 47.5C32 53.5 69 53.5 82.5 47.5 84.5 52 80.5 55.5 76 52 73 57.5 66.5 57.5 63.5 53 60.5 58 53.5 58.5 50.5 53.5 47.5 58.5 40.5 58 37.5 53 34.5 57.5 28 57.5 25 52 20.5 55.5 16.5 52 18.5 47.5Z" fill="#a78fdc" opacity=".7" />
          <path d="M23.5 33.5C26 23 33 15.8 42.5 13.5" {...soft} stroke="#efe6ff" strokeWidth="3.4" />
          <path d="M62.5 15.5h.01M69 20.5h.01M61 22h.01" {...soft} stroke="#efe6ff" strokeWidth="4" />
        </>
      ),
    },
    arms: {
      near: { at: [23, 54], art: <><path d="M23 54.5C17.5 60 24.5 64.5 20.5 70.5 18.7 73.5 20 75.5 19 78" fill="none" {...line} strokeWidth="8" /><path d="M23 54.5C17.5 60 24.5 64.5 20.5 70.5 18.7 73.5 20 75.5 19 78" {...soft} stroke="#dccdf7" strokeWidth="3.8" /></> },
    },
    face: { eyes: [[43, 36], [64, 36]], soul: true, smile: [53.8, 43, 3.2], cheeks: [[35.8, 43.5], [71.2, 43]], cheekFill: "#f0719a" },
  },

  crab: {
    gait: "two",
    stride: 22,
    label: "crab",
    lap: false,
    legs: [
      { k: "bf", x: 64, foot: "points", fill: "#c9432f", toe: "#c9432f" },
      { k: "bn", x: 36, foot: "points", fill: "#e8613f", toe: "#e8613f" },
    ],
    back: (
      <path d="M41 45C40 39.5 40.5 35.5 42.5 31.5M60.5 44.5C60.5 39 61.5 35 64 31.5" fill="none" {...line} strokeWidth="4.6" />
    ),
    torso: {
      at: [50, 82],
      art: (
        <>
          <path d="M42.5 20.5a7.6 7.8 0 1 1-.01 0ZM64.5 20.5a7.6 7.8 0 1 1-.01 0Z" fill="#f0704a" {...line} />
          <path d="M14.5 61C14.5 49 29 41 50 41S86 49 86 61C86 72.5 71 80.5 50.5 80.5S14.5 72.5 14.5 61Z" fill="#f0704a" {...line} />
          <path d="M19 68.5C27 75 38 78 50.5 78S74 75 82 68.5" {...soft} stroke="#c9432f" strokeWidth="3" opacity=".7" />
          <path d="M20.5 56C24.5 50 32 46.3 41 45" {...soft} stroke="#ffab86" strokeWidth="3" />
          <path d="M68.5 47.5h.01M75 51.5h.01" {...soft} stroke="#c9432f" strokeWidth="3.8" />
        </>
      ),
    },
    arms: {
      near: {
        at: [22, 58],
        art: (
          <>
            <path d="M22 65.5C13 65 7.5 58 7.3 48L15 47C15.5 52.5 19 56 25 56.5" fill="#f0704a" {...line} />
            <path d="M12.5 49C3.5 48 .5 38 5.5 30.5 7.5 27.5 10.5 26 13.5 26L13.5 36 19.5 28C24.5 32.5 25 41 21 45.5 18.7 48 15.7 49.3 12.5 49Z" fill="#f0704a" {...line} />
            <path d="M6.5 40C6.3 36.5 7.5 33.5 9.5 31.5" {...soft} stroke="#ffab86" strokeWidth="2.4" />
          </>
        ),
      },
      far: {
        at: [79, 57],
        art: (
          <>
            <path d="M77.5 59C84 58 88.5 53.5 89.5 47" fill="none" {...line} strokeWidth="8" />
            <path d="M77.5 59C84 58 88.5 53.5 89.5 47" {...soft} stroke="#c9432f" strokeWidth="3.7" />
            <path d="M88 48.5C96.5 47.5 99.5 38.5 95 31.5 93 28.7 90.3 27.3 87.5 27.3L87.5 36.5 82 29.2C77.5 33.5 77 41 80.5 45.2 82.5 47.5 85 48.7 88 48.5Z" fill="#dc5438" {...line} />
          </>
        ),
      },
    },
    face: { eyes: [[42.5, 28], [64.5, 28]], soul: true, smile: [51, 58.5, 5], cheeks: [[34.5, 59.5], [68, 59]], cheekFill: "#d6304f" },
  },
};
