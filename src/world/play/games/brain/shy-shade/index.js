import { ShadeIcon } from "../../_solo/icons.js";

export default {
  id: "shy-shade",
  shelf: "brain",
  title: "shy shade",
  blurb: "one swatch is a whisper different",
  Icon: ShadeIcon,
  load: () => import("./Game.jsx"),
  credit: "Oklab colour conversion by Björn Ottosson (public domain); game and art original",
};
