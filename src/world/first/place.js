// The card's place on the page (me/FinishSetup.jsx). It lies in the page, over the shrine and over Us, so coming and going it would
// push everything: it only does either while nobody sees it. Until then an empty place of the same height stays where it was.
import { useEffect, useState } from "react";
import { openingShown } from "../../shared/opening/index.js";

/** The page is only just being put up, or the opening still covers it. */
const born = typeof performance === "undefined" ? 0 : performance.now();
const young = () => performance.now() - born < 900 || openingShown() || Boolean(document.querySelector(".jy"));

/** Whether the place is there. `want`: there's something to show; `path`: another page comes anyway; `covered`: a sheet lies over it all. */
export function usePlace(want, { path, covered }) {
  const [at, setAt] = useState({ want, path });
  if (at.path !== path) setAt({ want, path });
  const there = at.path === path ? at.want : want;
  useEffect(() => {
    if (there === want) return undefined;
    const look = () => (covered || document.hidden || young()) && setAt({ want, path });
    look();
    const timer = setInterval(look, 300);
    document.addEventListener("visibilitychange", look);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", look));
  }, [there, want, covered, path]);
  return there;
}
