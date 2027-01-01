// Opening "moving in", the tour and "what's what" from anywhere (the settings, the list), as with the pet's sheet.
const hear = (name) => (fn) => {
  const on = () => fn();
  window.addEventListener(name, on);
  return () => window.removeEventListener(name, on);
};
const [LIST, TOUR, WHATS] = ["ilov3u:moving-in", "ilov3u:tour", "ilov3u:whats-what"];
export const openFirsts = () => window.dispatchEvent(new CustomEvent(LIST));
export const onOpenFirsts = hear(LIST);
export const startTour = () => window.dispatchEvent(new CustomEvent(TOUR));
export const onStartTour = hear(TOUR);
export const openWhats = () => window.dispatchEvent(new CustomEvent(WHATS));
export const onOpenWhats = hear(WHATS);
