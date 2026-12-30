import { RedThreadIcon } from "../../_solo/icons.js";

export default {
  id: "red-thread",
  shelf: "brain",
  title: "red thread",
  blurb: "tie the pairs together, leave no pin bare",
  Icon: RedThreadIcon,
  load: () => import("./Game.jsx"),
  credit: "red thread: our own game (a number-link puzzle; the generator, the counter that proves one answer, the drawings and the plucked strings are written for it)",
};
