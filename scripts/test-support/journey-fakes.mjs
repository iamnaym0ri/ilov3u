// Stand-ins for journey.js's imports (journey-hooks.mjs): a stage that only says what it was asked,
// words that don't animate, and no opening on screen.
export const afterOpeningLeft = () => null;
export const appReady = async () => {};
export const outQ = (p) => p;
export const track = () => () => 0;
export const bake = () => ({ finished: Promise.resolve() });
export const SET = { w: 200 };
export const ACTS = {};
export const plain = (title) => String(title ?? "");
export const rise = () => {};
export const writeWords = () => {};
export function makeStage() {
  const node = new globalThis.FakeElement("stage");
  return { node, lens: new globalThis.FakeElement("lens"), place() {}, play() {}, stop() {}, tell() {}, go() {} };
}
