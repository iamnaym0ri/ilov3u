import { drop, jar, jarLid } from "../../../games/artsy/palette-party/clubArt.js";
import { Thing } from "../../../games/artsy/palette-party/Paint.jsx";

// A jar of paint with a cloth over its lid, tied on with a red thread. Opening: the thread slips,
// the lid hops off to the side and a drop jumps out. The label carries the colour's name.
const ALL = "0 0 340 400", LID = jarLid();
export default function ColourGift({ colour = "#c9a8f5", name, open }) {
  return (
    <span className="mk-jar" data-open={open || undefined}>
      <Thing box={ALL} of={jar(colour)} />
      <Thing className="mk-jar__drop" box={ALL} of={`<g transform="translate(143 36) scale(3)">${drop(colour, "jar")}</g>`} />
      <Thing className="mk-jar__lid" box={ALL} of={LID} />
      <span className="mk-jar__label">{name || "?"}</span>
    </span>
  );
}
