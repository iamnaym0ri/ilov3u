// Its tiny bag: a red cloth with a knot, and what's in it (its ball or its yarn, a biscuit, a small picture of the two of them).
// Packed when it goes looking for them (leaving.js), and unpacked the day it comes home (Reunion.jsx).
import { INK } from "../body/draw.js";

const L = `stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"`;
/** Tied: the knot is at 18 7. */
export const BUNDLE = `<path d="M18 7.500C9 9.500 2.600 17 2.600 25.400c0 8 6.400 11.600 15.400 11.600s15.400-3.600 15.400-11.600C33.400 17 27 9.500 18 7.500Z" fill="#d94a63" ${L}/><path d="M9.600 17.400h.01M17 15.600h.01M25.600 18.400h.01M7.800 25.600h.01M15.200 23.600h.01M23 26h.01M29.200 25.800h.01M12.400 31.600h.01M20 32.800h.01M27.200 32h.01" stroke="#ffe3dc" stroke-width="3.200" stroke-linecap="round"/><path d="M17 8.500c-3 3.600-5 7-6 11M19 8.500c2.600 3.400 4.600 6.600 5.600 10" fill="none" stroke="#a82f49" stroke-width="1.700" stroke-linecap="round"/><path d="M17.400 7.400C13.400 7.800 8.600 6.600 6.200 3.200c4-2 9.400-.8 11.800 3.200M18.600 7.400c4 .4 8.800-.8 11.200-4.200-4-2-9.400-.8-11.800 3.200" fill="#ee7488" ${L}/><ellipse cx="18" cy="7.600" rx="3.500" ry="3" fill="#d94a63" ${L}/>`;
/** Open: the cloth on the ground, seen from low. */
export const CLOTH = `<path d="M3 13.600C5 8 17 5.400 34 5.400S64 8 66 13.600c-3-.6-5.600.2-8 2.200-3.200-1.400-6.600-1.200-10 .8-4.400-1.600-9-1.600-14 0-4.800-1.600-9.600-1.600-14 0-3.200-2-6.400-2.200-9.600-.8-2.200-2-4.600-2.800-7.400-2.200Z" fill="#d94a63" ${L}/><path d="M9.600 12C14 9.200 23 7.800 34 7.800S55 9.200 59.400 12" fill="none" stroke="#ee7488" stroke-width="2.200" stroke-linecap="round"/><path d="M16 12.800h.01M26 11.600h.01M36 13h.01M46 11.600h.01M54 13h.01" stroke="#ffe3dc" stroke-width="2.800" stroke-linecap="round"/>`;
const BONE = `<path d="M7.200 5.600C5.400 1.600.6 4 2.600 7.400.200 10.400 4.600 14 7 10.600L17 9.400c2.800 3.200 6.800-.6 4.600-3.600C23.200 2.400 18.400.4 17 4.400Z" fill="#e0a566" ${L}/><path d="M8.600 7.700l6.600-.8" stroke="#f3cd97" stroke-width="1.700" stroke-linecap="round"/>`;
const FISH = `<path d="M2.600 7.600C5.600 2.800 12 2 16.400 6l4.800-3.600c-.6 3.400-.6 6.400 0 9.800L16.400 9C12 13.200 5.600 12.400 2.600 7.600Z" fill="#e0a566" ${L}/><circle cx="7.200" cy="6.700" r="1.100" fill="${INK}"/><path d="M11 5.200c.8 1.600.8 3.200 0 4.800" fill="none" stroke="#b97a3f" stroke-width="1.500" stroke-linecap="round"/>`;
export const biscuit = (cat) => (cat ? FISH : BONE);
/** (As small as this it's two round heads and a heart; large, on the day it comes home, it's their own two little ones.) */
export const PICTURE = `<path d="M2 2h22v24H2Z" fill="#c98a50" ${L}/><path d="M5.400 5.400h15.200v17.200H5.400Z" fill="#fff3e2"/><path d="M5.400 22.600c0-9 7.600-9 7.600 0Z" fill="#8fc0ea"/><path d="M13 22.600c0-9 7.600-9 7.600 0Z" fill="#f3b3b9"/><circle cx="9.200" cy="14.600" r="3" fill="#8a5a3e"/><circle cx="16.800" cy="14.600" r="3" fill="#4a3130"/><path d="M13 10.400c-1.400-1-2.600-1.800-2.600-3 0-1.500 1.900-1.800 2.600-.5.700-1.300 2.600-1 2.600.5 0 1.200-1.200 2-2.600 3Z" fill="#e0475b"/><path d="M5.400 5.400h15.200v17.200H5.400Z" fill="none" ${L} stroke-width="1.600"/>`;

const picture = (inner, w, h) => {
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 5}" height="${h * 5}">${inner}</svg>`)}`;
  return img;
};
let bundle = null;
/** In its mouth, held by the knot; it swings with every step (`swing`: degrees). */
export function bagInMouth(ctx, x, y, dir, swing = 0) {
  bundle ??= picture(BUNDLE, 36, 39);
  if (!bundle.complete) return;
  ctx.save();
  ctx.translate(x + 1.5 * dir, y - 1);
  ctx.rotate((swing * Math.PI) / 180);
  ctx.drawImage(bundle, -15.3, -5.6, 30.6, 33.2);
  ctx.restore();
}
/** Ready before it's needed. */
export const bagReady = () => (typeof Image === "undefined" ? Promise.resolve() : ((bundle ??= picture(BUNDLE, 36, 39)), bundle.decode?.().catch(() => {}) ?? Promise.resolve()));
