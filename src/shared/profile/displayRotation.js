import { PHOTO_CAPTIONS } from "./praise.js";

export const DISPLAY_START_DAY = "2026-01-01";
export const CAPTION_INTERVAL_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const start = Date.parse(`${DISPLAY_START_DAY}T00:00:00Z`);
// The source app's own photos did not come over: until partner A picks a photo, the stage shows a
// neutral placeholder.
export const DISPLAY_PHOTOS = [
  { id: "placeholder", src: "/icons/placeholder.svg", width: 512, height: 512, alt: "A placeholder picture." },
];

export function displayRotation(now = Date.now(), avatarUrl = null) {
  const elapsed = Math.max(0, now - start);
  const day = Math.floor(elapsed / DAY_MS);
  const tick = Math.floor(elapsed / CAPTION_INTERVAL_MS);
  const photo = avatarUrl ? { id: "custom", src: avatarUrl, alt: "your photo", width: 828, height: 848 } : DISPLAY_PHOTOS[Math.floor(day / 2) % DISPLAY_PHOTOS.length];
  // A coprime stride spaces similar topics; pose-specific praise only follows its own image,
  // and a photo marked ownPraiseOnly keeps to the praise written for it rather than the general captions.
  let praise;
  for (let offset = 0; offset < PHOTO_CAPTIONS.length; offset++) {
    const candidate = PHOTO_CAPTIONS[(tick * 37 + offset) % PHOTO_CAPTIONS.length];
    const fits = photo.ownPraiseOnly ? candidate.photo === photo.id : !candidate.photo || candidate.photo === photo.id;
    if (fits) { praise = candidate; break; }
  }
  const nextAt = now < start ? start : start + (tick + 1) * CAPTION_INTERVAL_MS;
  return { photo, praise, tick, nextAt };
}
