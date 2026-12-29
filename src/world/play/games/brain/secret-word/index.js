import { WordIcon } from "../../_solo/icons.js";

export default {
  id: "secret-word",
  shelf: "brain",
  title: "secret word",
  blurb: "a word they picked for you, a guess at a time",
  Icon: WordIcon,
  load: () => import("./Game.jsx"),
  credit: "guess dictionary: the ENABLE2K word list (public domain); game and art original",
};
