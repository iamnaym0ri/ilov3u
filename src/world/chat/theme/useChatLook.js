import { useMemo } from "react";
import { useMediaUrl } from "../../../lib/chatMedia.js";
import { chatLook } from "./list.js";

/** Their photo background: a sealed media item (`media:<id>`), opened by the app itself. */
function useBackgroundFile(prefs) {
  const url = prefs?.background === "photo" ? (prefs?.backgroundUrl ?? null) : null;
  return useMemo(() => (url ? { url } : null), [url]);
}

/**
 * The .chat root's attributes for someone's prefs (theme/list.js chatLook), with partner A's photo
 * background opened and ready to show. Spread the result onto the element.
 */
export function useChatLook(prefs) {
  const file = useBackgroundFile(prefs);
  const photoUrl = useMediaUrl(file);
  return useMemo(() => {
    const look = chatLook(prefs);
    if (look["data-background"] !== "photo") return look;
    // Until the photo has opened (or if it can't), the theme's own background shows instead (a
    // theme of their own colours keeps its colours).
    if (!photoUrl) return { ...look, "data-background": "theme", style: Object.fromEntries(Object.entries(look.style).filter(([name]) => !/^--(chat-)?photo/.test(name))) };
    return { ...look, style: { ...look.style, "--chat-photo": `url("${photoUrl}")` } };
  }, [prefs, photoUrl]);
}
