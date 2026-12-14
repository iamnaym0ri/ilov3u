// Which scene this open gets, and what this phone remembers to choose it (index.js plays it).
// Only display choices, kept for the phone itself: nothing about anyone, and nothing is sent.
import { EVERYDAY, HERO, SCENES } from "./scenes.js";

const LAST = "ilov3u:opening-last";
const HERO_DUE = "ilov3u:opening-hero"; // "seen", or "next" once someone has signed in
const HOURS = "ilov3u:opening-hours"; // the last morning or night scene and its day: "morning 2026-12-13"

const phone = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private storage: any scene will do */
    }
  },
};

/** The scene for this open, remembered so the next one is different. `asked`: a scene by name (development). */
export function pickScene({ asked = null, now = new Date(), memory = phone, random = Math.random } = {}) {
  const named = SCENES.find((scene) => scene.id === asked);
  if (named) return named;
  if (memory.get(HERO_DUE) !== "seen") {
    memory.set(HERO_DUE, "seen");
    memory.set(LAST, HERO.id);
    return HERO;
  }
  const last = memory.get(LAST);
  const hour = now.getHours();
  // First thing in the morning, and first thing at night: that scene. After that it's one of the rest.
  const timely = EVERYDAY.find((scene) => scene.when?.(hour));
  const today = timely && `${timely.id} ${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  if (timely && timely.id !== last && memory.get(HOURS) !== today) {
    memory.set(HOURS, today);
    memory.set(LAST, timely.id);
    return timely;
  }
  const choices = EVERYDAY.filter((scene) => scene.id !== last && !scene.when);
  const scene = choices[Math.floor(random() * choices.length)] ?? choices[0];
  memory.set(LAST, scene.id);
  return scene;
}

/** Someone just signed in on this phone: the next open gets the hero scene again. */
export function heroNextOpen(memory = phone) {
  memory.set(HERO_DUE, "next");
}
