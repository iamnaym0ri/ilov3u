// When the floating button may be seen: on the five sections themselves, with nothing lying over the page and nobody writing. And
// when a victory may be told: when it's seen, the app is in front, and the section stands.
import { useEffect, useState } from "react";
import { onStands } from "../../shared/glide.js";
import { openingShown } from "../../shared/opening/index.js";
import { coveredNow, watchCover } from "../companions/engine/cover.js";
import { writing } from "../pet/live/room.js";

const SECTION = /^\/world(\/(chat|mail|notes|letters|play|me))?\/?$/;
/** Is this address one of the five sections as it stands, no page of its own over it? */
export const onSection = (pathname) => SECTION.test(pathname);

const mine = () => document.querySelector(".fs-float");
const look = () => !coveredNow(mine()) && !writing() && !openingShown() && !document.querySelector(".jy, .app-lock") && !document.documentElement.classList.contains("edit-sheet-open");

/** True while nothing is in the way. `on`: somebody wants to know. */
export function useClear(on, pathname) {
  const [clear, setClear] = useState(false);
  useEffect(() => {
    if (!on) return setClear(false);
    let timer = 0;
    const check = () => setClear(look());
    // (Out of the way at once, back a moment later: one sheet often follows another.)
    const soon = () => {
      clearTimeout(timer);
      if (!look()) setClear(false);
      else timer = setTimeout(check, 260);
    };
    const stops = [watchCover(soon, mine), onStands(soon)];
    document.addEventListener("focusin", soon);
    document.addEventListener("focusout", soon);
    const again = setInterval(soon, 900);
    soon();
    return () => (clearTimeout(timer), clearInterval(again), stops.forEach((stop) => stop()), document.removeEventListener("focusin", soon), document.removeEventListener("focusout", soon));
  }, [on, pathname]);
  return clear && onSection(pathname);
}
