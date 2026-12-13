import Icon from "./Icon.jsx";

export default {
  id: "secret-word",
  shelf: "brain",
  title: "secret word",
  blurb: "a word they picked for you: grow it a guess at a time",
  Icon,
  load: () => import("./Game.jsx"),
  credit: "guess dictionary: the ENABLE2K word list (public domain); game and art original",
};
