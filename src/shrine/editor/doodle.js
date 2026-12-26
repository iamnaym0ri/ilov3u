// The doodle that stands faintly on a new drawing's paper until the first line is drawn: two birds on a branch, in the
// app's own compact strokes (shared/duo/drawing.js), as a finger would make them.
import { encodeStroke } from "../../../shared/duo/drawing.js";

const line = (ink, size, points) => encodeStroke({ ink, size, gapMs: 120, points: points.map(([x, y], i) => [Math.round(x), Math.round(y), i * 30]) });
const arc = (cx, cy, rx, ry, from, to, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a) + Math.sin(i * 2.3) * 4, cy + ry * Math.sin(a) + Math.cos(i * 1.7) * 4];
  });
export const DOODLE = Object.freeze([
  line(5, 1, [[110, 742], [300, 728], [520, 742], [720, 726], [890, 744]]),
  line(0, 0, arc(350, 580, 120, 124, -20, 335, 22)),
  line(0, 0, arc(330, 600, 58, 52, 20, 190, 10)),
  line(4, 1, [[468, 556], [502, 574], [466, 590]]),
  line(0, 1, [[402, 540]]),
  line(1, 0, arc(642, 562, 128, 140, 200, 555, 22)),
  line(1, 0, arc(668, 590, 60, 56, -10, 160, 10)),
  line(4, 1, [[516, 540], [484, 556], [518, 572]]),
  line(0, 1, [[588, 516]]),
  line(0, 0, [[330, 706], [326, 734]]),
  line(0, 0, [[376, 704], [378, 732]]),
  line(1, 0, [[620, 704], [616, 732]]),
  line(1, 0, [[668, 702], [672, 730]]),
  line(1, 1, [[498, 372], [452, 322], [424, 272], [452, 236], [494, 262], [536, 230], [570, 268], [544, 322], [498, 372]]),
]);
