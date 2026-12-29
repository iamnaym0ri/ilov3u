// A game opens out of the card that was tapped, and goes back into it: where that card is, for the
// sheet's two motions (together.css, `[data-duo-card]`). Opened any other way (a notification, a link),
// there's no card, and the sheet comes up from below as every other sheet does.
const NAMES = ["--duo-card-x", "--duo-card-y", "--duo-card-s"];

/** A tap on `element`: the sheet it opens starts there. */
export function openFrom(element) {
  const box = element?.getBoundingClientRect?.();
  if (!box?.width) return forgetCard();
  const root = document.documentElement;
  const { innerWidth: width, innerHeight: height } = window;
  root.style.setProperty(NAMES[0], `${Math.round(box.left + box.width / 2 - width / 2)}px`);
  root.style.setProperty(NAMES[1], `${Math.round(box.top + box.height / 2 - height / 2)}px`);
  root.style.setProperty(NAMES[2], String(Math.min(0.9, Math.max(0.12, Math.min(box.width / width, 0.55))).toFixed(3)));
  root.dataset.duoCard = "";
  return undefined;
}

export function forgetCard() {
  const root = document.documentElement;
  delete root.dataset.duoCard;
  for (const name of NAMES) root.style.removeProperty(name);
}
