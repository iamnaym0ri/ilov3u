import { ThreeRowIcon } from "../../_solo/icons.js";

export default {
  id: "three-in-a-row",
  shelf: "brain",
  title: "three in a row",
  blurb: "three flowers in a row before the leaves get there",
  Icon: ThreeRowIcon,
  load: () => import("./Game.jsx"),
  credit: "game, art and lines original (minimax play written for this game)",
};
