import { BouquetIcon } from "../../_solo/icons.js";

// bouquet maker: pick flowers, a wrap, a ribbon and a card; tie it up for partner A's vase shelf. It took the
// sticker scenes' place on the artsy shelf (their stickers stay in partner A's collection).
export default {
  id: "bouquet",
  shelf: "artsy",
  order: 40,
  title: "bouquet maker",
  blurb: "pick flowers, wrap them, tie a bow",
  Icon: BouquetIcon,
  load: () => import("./Game.jsx"),
  credit: "bouquet maker: flowers, wraps and ribbons drawn for this app; gestures by @use-gesture (MIT)",
};
