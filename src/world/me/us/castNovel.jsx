// The ones nobody else has: the ghost, the rice ball and the mushroom (round 3, finer in round 4), and the cup of bubble
// tea, the dumpling and the cloud (round 4). Drawn like everyone in cast.jsx: 100 by 92, the ground at 86, looking right.
import { Bit, INK, Turn, line, soft, thin } from "./castParts.jsx";

export const NOVEL = {
  ghost: {
    gait: "float",
    stride: 40,
    label: "small ghost",
    tail: {
      at: [36, 66],
      art: (
        <>
          <path d="M30 56C27 66 20 73 8.5 76.5 13 79 18.5 79 23 77.5 22 80.5 20 83 17.5 85 27 85.5 38 80 44 70Z" fill="#e6dcf8" {...line} />
          <path d="M19 76.5C25 74.5 30 70.5 33.5 65.5" {...soft} stroke="#cbbcec" strokeWidth="2.4" />
        </>
      ),
    },
    torso: {
      at: [52, 78],
      art: (
        <>
          <path d="M27 44C27 26 38 13 54 13 70 13 80.5 25.5 80.5 42 80.5 54 80 65 77.5 74.5 74 79.5 69.5 78.5 67 73 64 79.5 57.5 80.5 54 74.5 50 80.5 42.5 79.5 40.5 72.5 32.5 69.5 27 58 27 44Z" fill="#fffdff" {...line} />
          <path d="M30.5 50C32 60 36 67.5 42 70.5 43.5 75.5 47.5 77.5 50.5 74 45 66 40.5 57 40 45 39.8 35 42.5 25.5 48.5 18.5 36.5 22 29.5 34.5 30.5 50Z" fill="#eee7fb" />
          <path d="M66 18.5C70.5 21 74 25.5 75.5 31" {...soft} stroke="#fff" strokeWidth="2.8" />
        </>
      ),
    },
    arms: {
      near: { at: [42, 55], art: <path d="M46 51.5C39 48.5 31.5 50.5 29 56 30.5 61.5 39.5 62.5 46.5 59" fill="#fffdff" {...line} /> },
      far: {
        at: [78, 53],
        art: (
          <>
            <Bit n="lamp" o={[90, 54]}>
              <path d="M90 55.5V60" fill="none" {...line} strokeWidth="2" />
              <path d="M85.5 60.5H94.5L96.5 64.5V74C96.5 75.5 95.5 76.3 94 76.3H86C84.5 76.3 83.5 75.5 83.5 74V64.5Z" fill="#5a4a72" {...line} strokeWidth="2" />
              <path d="M86.3 65.7H93.7V73.2H86.3Z" fill="#ffd45e" />
              <path className="cr__flame" d="M90 66.2C92 68.5 92.3 72.6 90 72.7 87.7 72.6 88 68.5 90 66.2Z" fill="#fff8d6" />
            </Bit>
            <path d="M78.5 50C83.5 47.5 89 49 91.5 53.5 90.5 58.5 83.5 59.5 78 57Z" fill="#eee7fb" {...line} />
          </>
        ),
      },
    },
    face: { eyes: [[52, 40], [70.5, 40]], soul: true, smile: [61.8, 47.6, 3.2], cheeks: [[45.5, 47.5], [75.5, 47]] },
  },

  onigiri: {
    gait: "two",
    stride: 20,
    label: "rice ball",
    legs: [{ k: "bf", x: 57, fill: "#ece2d6", toe: "#ece2d6" }, { k: "bn", x: 42, fill: "#fffdf6", toe: "#fffdf6" }],
    torso: {
      at: [49, 82],
      art: (
        <>
          <path d="M39.5 21C43 13.5 47.5 10.5 52 10.5S61 13.5 64.5 20.5L81 55.5C86.5 67.5 82 78 69 79.5 57 81 43 81 31.5 79.5 18.5 78 14 68 19.5 56Z" fill="#fffdf6" {...line} />
          <path d="M20.4 64C21.5 73.5 27.5 76.9 34.3 77.3L35 70.8C28.5 71 23.5 68.8 20.4 64Z" fill="#efe5d8" />
          <path d="M36 57.5C44 60 62 60 71.5 57L74.5 79C66 80.5 42 81.2 33.5 79.7Z" fill="#35503f" {...line} />
          <path d="M39.5 63.5C40 69 39.5 73 39 77M48 65c.2 5 0 8.5-.2 13" {...soft} stroke="#5a7a63" strokeWidth="2.2" />
          <path d="M43.5 25.5l1.2-1.6M50 19.5l1.4-1M59 24l1.2 1.2M33.5 43.5l1-1.6M27 57.5l.8-1.7M75 50l.8 1.6M69.5 36.5l.8 1.6M52.5 30.5l1.6.2" {...soft} stroke="#e2d4c4" strokeWidth="3" />
          <Turn c="cr__sprig" o={[59, 11]}>
            <path d="M55 10.7C52.5 6 55 1.5 60 1 65 1 67 4.5 65.5 8 64 11.5 59.5 13 55 10.7Z" fill="#d6304f" {...line} strokeWidth="2" />
            <path d="M58.5 5c.8-1 1.9-1.3 3-1" {...soft} stroke="#ff9fae" strokeWidth="1.7" />
            <path d="M54.5 3.5C48.5 5 44-.2 44.5-5 50.5-6 55.5-2.5 57.5 2.5Z" fill="#79b566" {...line} strokeWidth="2" />
            <path d="M47.5-2.3 53.5 1" {...soft} stroke="#4f8a45" strokeWidth="1.6" />
          </Turn>
        </>
      ),
    },
    arms: { near: { at: [30, 54], art: <path d="M33 50C25.5 50 19 54.5 18 60.5 20.5 64 29.5 62.5 35 57.5" fill="#fffdf6" {...line} /> }, far: { at: [77, 53], art: <path d="M76 49.5C82 50 87 54 88 59 86 62.5 79 61.5 75.5 57Z" fill="#ece2d6" {...line} /> } },
    face: { eyes: [[48, 41], [66, 41]], soul: true, mouth: [57.5, 47], cheeks: [[42, 48], [71.5, 47.5]] },
  },

  mushroom: {
    gait: "two",
    stride: 18,
    label: "mushroom",
    legs: [{ k: "bf", x: 56, fill: "#d9bb95", toe: "#d9bb95" }, { k: "bn", x: 43, fill: "#f1d9b8", toe: "#f1d9b8" }],
    torso: {
      at: [49, 82],
      art: (
        <>
          <path d="M31 47C31 41 39 39 51 39S71 41 71.5 47C72 58 75.5 66 71.5 74 67 81 60 82 51 82S34.5 81 30.5 74 30.5 58 31 47Z" fill="#fff1da" {...line} />
          <path d="M33 67C33.5 74.5 39 78.8 48 79 44 75.5 39.5 71 38.5 63 37 64.5 35 66 33 67Z" fill="#f1dab7" />
        </>
      ),
    },
    head: {
      at: [50, 46],
      art: (
        <Turn c="cr__hat" o={[50, 44]}>
          <path d="M20 45.5C30 50 74 50 82.5 45 78 40 62 38.5 50 38.5S25 40.5 20 45.5Z" fill="#f3d8b4" {...line} strokeWidth="2" />
          <path d="M33 42.3l2.6 5M42 41l1.4 6.8M51 40.8V48M60 41l-1.4 6.8M69 42.3l-2.6 5" {...soft} stroke="#cfa77a" strokeWidth="1.6" />
          <path d="M9 40C8.5 21.5 26 6 49 6 73.5 6 92 21 91.5 39 91 47.5 72 41.5 50.5 41.5S9.5 49 9 40Z" fill="#d6304f" {...line} />
          <path d="M37 15.5C38 10.5 46.5 9 51.5 12 56.5 15 55 22 48.5 23.5 42 24.5 36 21 37 15.5ZM15.5 33C15 27.5 20 23 25.5 25 30.5 27 31 34 26 36.5 21 38.5 16 38 15.5 33ZM69.5 25.5C70.5 20.5 77 19.5 81 23 85 27 85.5 33 81.5 34.5 76 36 68.5 31 69.5 25.5ZM48 33.5C48.5 30 55 29.5 57.5 32 59.5 34.5 57.5 37.5 53.5 37.5 50 37.5 47.5 36.5 48 33.5Z" fill="#fff8ee" />
          <path d="M15 27C18.5 19.5 25 14 32.5 11.5" {...soft} stroke="#f2788a" strokeWidth="2.8" />
          <Bit n="bug" o={[64, 12]}>
            <path d="M59.5 11.3C59 6.5 62.5 3 67 3.5 71.5 4 74.3 7.5 73.8 12.6 69.3 10.6 64.5 10.2 59.5 11.3Z" fill="#ffc94d" {...line} strokeWidth="1.9" />
            <path d="M66.8 3.6 66.4 10.3M63 7.3h.01M70.6 8h.01" fill="none" {...line} strokeWidth="1.7" />
            <path d="M73.6 8.2C76.5 7.6 78.7 9.7 78 13.3L73.5 12.6Z" fill="#46152a" {...line} strokeWidth="1.5" />
          </Bit>
        </Turn>
      ),
    },
    arms: { near: { at: [33, 60], art: <path d="M36 56C28.5 56 22.5 60.5 21.5 66 24 69.5 32.5 68 37.5 63.5" fill="#fff1da" {...line} /> }, far: { at: [73, 59], art: <path d="M72 56C78 56 82.5 59.5 83.5 64.5 81.5 68 75 67 71.5 62.5Z" fill="#f1d9b8" {...line} /> } },
    face: { eyes: [[46, 58], [63.5, 58]], soul: true, mouth: [55.5, 63.8], cheeks: [[40, 65], [69, 64.5]], under: true },
  },

  boba: {
    gait: "two",
    stride: 18,
    label: "bubble tea",
    legs: [{ k: "bf", x: 57, fill: "#c98f63", toe: "#c98f63" }, { k: "bn", x: 44, fill: "#e8b98d", toe: "#e8b98d" }],
    torso: {
      at: [51, 82],
      art: (
        <>
          <Bit n="straw" o={[60, 22]}>
            <path d="M56.5 24L62.5-5 70-3.4 64.5 24Z" fill="#d6304f" {...line} />
            <path d="M61.7 11.5l6 3.6M63.5 3l5.8 3.5" {...soft} stroke="#ffd9d3" strokeWidth="2.4" />
          </Bit>
          <path d="M28 27L33 76C33.5 80 36 82 39.5 82H62.5C66 82 68.5 80 69 76L74 27Z" fill="#fff7ec" {...line} />
          <Bit n="tea" o={[51, 35]}>
            <path d="M30.4 35.5C36 32.8 41 37.6 47 35.2 53.5 32.6 59 37.5 65 35.2 67.5 34.3 69.8 34 71.6 34.8L67.4 75.8C67 79 65.2 80.6 62.3 80.6H39.7C36.8 80.6 35 79 34.6 75.8Z" fill="#dda878" />
          </Bit>
          <path d="M33.4 44L36.6 75" {...soft} stroke="#efc79c" strokeWidth="3" />
          <Bit n="pearl-a" o={[45, 76]}>
            <path d="M41.2 77.6a3.5 3.5 0 1 1 .01 0ZM48.8 70.6a3.5 3.5 0 1 1 .01 0ZM39.4 69.6a3.2 3.2 0 1 1 .01 0Z" fill="#5a2f2a" />
            <path d="M40 72.6l.8-.7M47.6 65.6l.8-.7" {...soft} stroke="#a26a56" strokeWidth="1.5" />
          </Bit>
          <Bit n="pearl-b" o={[57, 76]}>
            <path d="M49.8 78.6a3.4 3.4 0 1 1 .01 0ZM58.6 78a3.5 3.5 0 1 1 .01 0ZM63.4 71a3.3 3.3 0 1 1 .01 0ZM56.2 71.2a2.9 2.9 0 1 1 .01 0Z" fill="#5a2f2a" />
            <path d="M57.4 73l.8-.7M62.2 66.2l.8-.7" {...soft} stroke="#a26a56" strokeWidth="1.5" />
          </Bit>
          <path d="M28 27L33 76C33.5 80 36 82 39.5 82H62.5C66 82 68.5 80 69 76L74 27Z" fill="none" {...line} />
          <path d="M29.5 26C29.5 15.5 38.5 8.5 51 8.5S72.5 15.5 72.5 26Z" fill="#eaf4fb" fillOpacity=".82" {...line} />
          <path d="M34.5 21C36 16.5 39.5 13.6 44 12.4" {...soft} stroke="#fff" strokeWidth="2.6" />
          <path d="M26.5 24.5H75.5C77 24.5 78 25.4 78 26.8V28.2C78 29.6 77 30.5 75.5 30.5H26.5C25 30.5 24 29.6 24 28.2V26.8C24 25.4 25 24.5 26.5 24.5Z" fill="#fffdf8" {...line} />
        </>
      ),
    },
    arms: {
      near: { at: [33, 54], art: <path d="M34.5 50C27.5 50 21.5 54.5 20 60.5 22 64.5 30.5 63.5 35.5 57.5Z" fill="#fff7ec" {...line} /> },
      far: { at: [70, 53], art: <path d="M70.5 49.5C77 50 82 54 83.5 59.5 81.5 63.3 74 62.5 69.7 57Z" fill="#efdcc4" {...line} /> },
    },
    face: { eyes: [[44.5, 48.5], [62, 48.5]], soul: true, smile: [53.5, 54.6], cheeks: [[38.8, 55.5], [66.8, 55]], cheekFill: "#ec6a63" },
  },

  dumpling: {
    gait: "two",
    stride: 18,
    label: "dumpling",
    legs: [{ k: "bf", x: 60, fill: "#d8b27e", toe: "#d8b27e" }, { k: "bn", x: 43, fill: "#f3d9ab", toe: "#f3d9ab" }],
    torso: {
      at: [51, 82],
      art: (
        <>
          <Bit n="crest" o={[51, 40]}>
            <path d="M14.5 57C9.5 54.5 9 47.5 14.5 45.5 13 39.5 18.5 35 23.5 37 24.5 30.5 31.5 27.5 36.5 31 39.5 25.5 48 24.5 51.5 29 56 24.5 64 26 66.5 31.5 72 28.5 78.5 32 79 38 84.5 36.5 89 41.5 87.5 47 92 49.5 91.5 56 87 58Z" fill="#fff3d6" {...line} />
            <path d="M23.5 37C25.5 41 28 45 31 48.5M36.5 31C37.5 36 39 40.5 41 44.5M51.5 29C51.5 34 51.6 39 52 43.5M66.5 31.5C65.5 36 64 40.5 62 44.5M79 38C77 42 74.5 45.5 71.5 48.5" fill="none" {...thin} strokeWidth="1.8" />
          </Bit>
          <path d="M11 66C10.5 53 25 41.5 51 41.5S92 53 91 66C90 76.5 80.5 82 68 82H34C21.5 82 11.8 76.5 11 66Z" fill="#fff3d6" {...line} />
          <path d="M12.6 70.5C17 74 22 72.2 27 73.8 33.5 76 39 73.6 45.5 74.6 52 75.6 57.5 73.4 64 74.6 70 75.6 74.5 72.4 80 73.4 83.5 74 86.8 72.6 89.4 70.4 86.6 77.8 78.4 80.9 68 80.9H34C23.6 80.9 15.4 77.8 12.6 70.5Z" fill="#e2a052" />
          <path d="M30 78.3h.01M41 78.9h.01M53 78.4h.01M65 78.9h.01M75.5 77.4h.01" {...soft} stroke="#b8742f" strokeWidth="2.6" />
          <path d="M17 59.5C20.5 53.5 27 49.5 35 47.6" {...soft} stroke="#fffdf4" strokeWidth="3" />
          <Turn c="cr__sprig" o={[52, 28]}>
            <path d="M51 29.5C47.5 24 47.5 17 51 11 55 13.5 56.8 20 55.5 28.5Z" fill="#7dbb63" {...line} strokeWidth="2" />
            <path d="M55.5 28.5C57.5 21.5 62 17.5 68 16.5 68.5 22 65 27.5 58.5 30Z" fill="#a3d07f" {...line} strokeWidth="2" />
          </Turn>
        </>
      ),
    },
    arms: {
      near: { at: [21, 64], art: <path d="M25 59.5C16.5 58 9.5 61.5 7 67.5 9 72.3 18.5 72.5 26 67.5" fill="#fff3d6" {...line} /> },
      far: { at: [84, 63], art: <path d="M82 59C88.5 58.5 94 62 95.5 67.5 93.5 71.5 86.5 71 81.5 66.5Z" fill="#edd3a4" {...line} /> },
    },
    fx: (
      <g className="cr__steam" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M33 22C29.5 18.5 36 14.5 32.5 10" stroke={INK} strokeWidth="4.6" />
        <path d="M33 22C29.5 18.5 36 14.5 32.5 10" stroke="#fff" strokeWidth="2.3" />
        <path d="M74 23C70.5 19.5 77 15.5 73.5 11" stroke={INK} strokeWidth="4.6" />
        <path d="M74 23C70.5 19.5 77 15.5 73.5 11" stroke="#fff" strokeWidth="2.3" />
      </g>
    ),
    face: { eyes: [[43, 57.5], [62.5, 57.5]], soul: true, mouth: [53, 63.6], cheeks: [[36.5, 65], [68.5, 64.5]], cheekFill: "#f0846b" },
  },

  cloud: {
    gait: "float",
    stride: 42,
    label: "little cloud",
    back: (
      <Bit n="bow" o={[51, 56]}>
        <path d="M9 56C9 20 27 .5 51 .5S93 20 93 56L78 56C78 30 67 16 51 16S24 30 24 56Z" fill="#e2502f" {...line} />
        <path d="M17 56C17 25 31 8.5 51 8.5S85 25 85 56" {...soft} stroke="#ffc94d" strokeWidth="5" />
        <path d="M21.8 56C21.8 28 34 13.3 51 13.3S80.2 28 80.2 56" {...soft} stroke="#6fb0e2" strokeWidth="4.8" />
      </Bit>
    ),
    torso: {
      at: [51, 76],
      art: (
        <>
          <path d="M25 72.5C14 73.5 5.5 66 7.5 56 9 48.5 16 45 22.5 46.5 21.5 35.5 31 27.5 41.5 30.5 46 21 60 18.5 67 27.5 77 25.5 85 33 83.5 43 91.5 44 97 51 95 59.5 93 68.5 85 73 76.5 72 71.5 77.5 62 78 56.5 74 50.5 78.5 40.5 78.5 35.5 73.5 32 75 28 74.5 25 72.5Z" fill="#fff" {...line} />
          <path d="M10 60.5C11 67 17 70.5 24 69.8 27.5 72.5 31.5 72.3 35.2 70.3 40 75.5 50 75.5 55.5 70.5 61.5 75 70.5 74.5 75.5 69 84 70.3 91 66 92.6 58.5 88 64 80.5 65.2 75 62.5 69.5 67.5 60 67.5 55 63.5 48.5 68.5 40 67.5 36.5 63 29 66.5 18.5 67 10 60.5Z" fill="#d3e4f5" />
          <path d="M27 42.5C27.5 38 31.5 34.8 36.5 35M53 26.5C56 25 59.5 25.5 62 28" {...soft} stroke="#e6f0fa" strokeWidth="2.8" />
        </>
      ),
    },
    arms: {
      near: { at: [22, 60], art: <path d="M28 55C24 50.5 16.5 51 14 55.5 8 54.5 4 59.8 6.5 64.5 8.5 69.5 15.5 70.3 19 67.3 23 69 27.5 67 28.5 63" fill="#fff" {...line} /> },
      far: { at: [88, 56], art: <path d="M84 51C88 47.5 94 48.5 96 52.5 100.5 53 102.5 58 100 61.5 98 65 93 65 90.5 63 87.5 64 84 62.5 83 59.5Z" fill="#f1f7fd" {...line} /> },
    },
    fx: (
      <g className="cr__rain" stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M36 79C38 81.7 38.8 83.4 38.8 85 38.8 86.7 37.6 87.8 36 87.8S33.2 86.7 33.2 85C33.2 83.4 34 81.7 36 79Z" fill="#7fbbe8" />
        <path d="M52 81C54 83.7 54.8 85.4 54.8 87 54.8 88.7 53.6 89.8 52 89.8S49.2 88.7 49.2 87C49.2 85.4 50 83.7 52 81Z" fill="#7fbbe8" />
        <path d="M68 79C70 81.7 70.8 83.4 70.8 85 70.8 86.7 69.6 87.8 68 87.8S65.2 86.7 65.2 85C65.2 83.4 66 81.7 68 79Z" fill="#7fbbe8" />
      </g>
    ),
    face: { eyes: [[45, 48.5], [64, 48.5]], soul: true, smile: [54.5, 54.6], cheeks: [[38.5, 55.5], [69.8, 55]], cheekFill: "#f49aa4" },
  },
};
