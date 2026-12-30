import { ColourClubIcon } from "../../_solo/icons.js";

// The colour club on the artsy shelf of the app's library: drops of paint into a heart of glass, until your half has their colour
// (Game.jsx). The website keeps its slider version (src/world/play/PaletteParty.jsx).
export default {
  id: "palette-party",
  shelf: "artsy",
  order: 10,
  title: "colour club",
  blurb: "drop by drop, match their colour",
  Icon: ColourClubIcon,
  load: () => import("./Game.jsx"),
  credit: "the colour club: our own game; paint mixing written for this app",
};
