import Icon from "./Icon.jsx";

export default {
  id: "three-in-a-row",
  shelf: "brain",
  title: "three in a row",
  blurb: "blossoms against buddy’s sprigs",
  Icon,
  load: () => import("./Game.jsx"),
  credit: "game, art and lines original (minimax play written for this game)",
};
