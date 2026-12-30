// Any sticker's picture, by the name the catalogue has for it (server/content/stickers.js, luck.js, the games' stickers.js). The place
// is there at once, the picture drops into it as soon as it's painted; a name this phone doesn't know yet is a star.
import { Suspense, lazy } from "react";
import { FILE_OF, STICKER_ARTS } from "./names.js";

const Sticker = lazy(() => import("./Sticker.jsx"));
export { STICKER_ARTS };

export default function StickerArt({ art, size = 64, className = "" }) {
  const name = Object.hasOwn(FILE_OF, art) ? art : "star";
  return (
    <span className={`sticker-art ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <Suspense fallback={null}>
        <Sticker name={name} file={FILE_OF[name]} size={size} />
      </Suspense>
    </span>
  );
}
