// Where every baked piece of a frame sits, in percent of the mount (352 x 426). Written by the frames' atelier
// (design/shrine-v3/frames/atelier/meta-out.mjs) together with the pictures in public/frames; don't edit by hand.
// dye: a grey relief that takes the photo's colour; under: hangs behind the mount; spots: where the bulbs are.
export const FRAME_ART = Object.freeze({
  plain: { dye: true, parts: [
    { name: "tail-a", left: 2.84, top: 6.57, width: 9.09, ratio: 0.59, origin: [68.75,5.56], dye: "only" },
    { name: "tail-b", left: 8.52, top: 6.1, width: 13.64, ratio: 1.04, origin: [8.33,8.7], dye: "only" },
    { name: "bow", left: -1.14, top: 0.47, width: 20.45, ratio: 1.5, origin: [50,54.17], dye: "only" },
  ] },
  crochet: { dye: true, parts: [
    { name: "heart", left: 82.67, top: 99.06, width: 8.52, ratio: 0.68, origin: [50,4.55], dye: true, under: true },
    { name: "end", left: 9.09, top: 98.59, width: 5.68, ratio: 0.45, origin: [20,4.55], under: true },
  ] },
  ribbon: { dye: true, parts: [
    { name: "tail-a", left: 17.61, top: 0.23, width: 33.52, ratio: 1.48, origin: [94.92,10], dye: "only" },
    { name: "tail-b", left: 48.86, top: 0.23, width: 33.52, ratio: 1.48, origin: [5.08,10], dye: "only" },
    { name: "bow", left: 30.68, top: -7.28, width: 38.64, ratio: 1.84, origin: [50,54.05], dye: "only" },
  ] },
  "candle-lace": { dye: true, parts: [] },
  "gold-foil": { parts: [] },
  vine: { dye: true, parts: [
    { name: "bloom-0", left: -1.58, top: 91.45, width: 12.5, ratio: 1, origin: [50,50], dye: true },
    { name: "bloom-1", left: -1.56, top: 61.5, width: 8.52, ratio: 1, origin: [50,50], dye: true },
    { name: "bloom-2", left: 89.79, top: -1.19, width: 11.08, ratio: 1, origin: [50,50], dye: true },
    { name: "bloom-3", left: 3.21, top: -1.07, width: 7.39, ratio: 1, origin: [50,50], dye: true },
  ] },
  starry: { parts: [
    { name: "star-a", left: 77.39, top: 100, width: 5.45, ratio: 0.59, origin: [50,3.07] },
    { name: "star-b", left: 71.99, top: 99.53, width: 4.32, ratio: 0.62, origin: [50,4.07] },
    { name: "star-c", left: 83.81, top: 99.53, width: 4.55, ratio: 0.7, origin: [50,4.35] },
  ] },
  hearts: { dye: true, parts: [
    { name: "balloon-a", left: -2.7, top: 59.62, width: 9.94, ratio: 0.36, origin: [50,97.92] },
    { name: "balloon-b", left: 1.99, top: 61.27, width: 7.95, ratio: 0.39, origin: [50,97.18] },
    { name: "balloon-c", left: 93.04, top: 63.38, width: 8.81, ratio: 0.36, origin: [50,97.67] },
  ] },
  pearls: { parts: [
    { name: "drop", left: 46.59, top: 100, width: 6.82, ratio: 0.8, origin: [50,6.67] },
  ] },
  "fairy-lights": { parts: [], spots: [[1.68,89.11,146],[7.19,76.13,34],[0.4,62.63,157],[5.26,49.51,20],[2.87,36.64,152],[5.99,23.64,27],[-0.06,10.4,154],[10.57,4.93,83],[26.31,6.36,83],[42.02,7.07,91],[58.18,7.07,83],[74.46,6.34,79],[89.69,4.95,89],[100.14,10.23,22],[94.09,23.4,152],[97.27,36.31,19],[95.14,49.88,141],[99.38,62.93,34],[92.95,75.99,142],[98.44,88.87,28],[89.29,97.39,101],[73.89,94.04,-92],[57.78,99.04,94],[41.65,94.86,-101],[25.82,98.26,96],[10.8,93.26,-78]] },
  petals: { dye: true, parts: [
    { name: "bloom-0", left: 15.77, top: -0.12, width: 9.94, ratio: 1, origin: [50,50], dye: true },
    { name: "bloom-1", left: 28.84, top: 0.35, width: 9.38, ratio: 1, origin: [50,50], dye: true },
    { name: "bloom-2", left: -4.12, top: 24.06, width: 8.81, ratio: 1, origin: [50,50], dye: true },
  ] },
});
