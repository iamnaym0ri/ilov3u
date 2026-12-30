// Beside the canvas in paper plane: the two of them at their windows (only their own drawings can be
// anybody's little one), and a slip at the bottom that says how far the letter has come.
import { useMemo, useState } from "react";
import { Little } from "../../_solo/Solo.jsx";
import { SPRITES } from "./art.js";
import "./plane.css";

let drawings = 0;
const Drawn = ({ name, width }) => {
  const [svg, w, h] = SPRITES[name];
  // Each one has gradients of its own: several stand on the page at once.
  const [own] = useState(() => `ppl${++drawings}-`);
  const inside = useMemo(() => ({ __html: svg.replace(/ id="/g, ` id="${own}`).replace(/url\(#/g, `url(#${own}`) }), [svg, own]);
  return <svg viewBox={`0 0 ${w} ${h}`} width={width} height={(width * h) / w} aria-hidden="true" dangerouslySetInnerHTML={inside} />;
};

function Window({ who, doing = "wait", paper = 0, spot, put }) {
  const glad = doing === "read" || doing === "reach" || doing === "wave";
  // Whoever waits looks to where the letter comes from.
  const waits = doing === "wait" || doing === "reach";
  return (
    <div className="ppl-window" ref={put(who)} style={spot ? { transform: spot } : undefined}>
      <div className="ppl-clip">
        <div className="ppl-body" data-do={doing}>
          <Little who={who} size={82} mood={glad ? "happy" : "awake"} flip={waits} wave={doing === "wave"} />
        </div>
      </div>
      {(doing === "hold" || doing === "throw") && (
        <span className="ppl-held" data-do={doing}>
          <Drawn name={`plane${paper}0`} width={64} />
        </span>
      )}
      {doing === "read" && (
        <span className="ppl-held" data-do="read">
          <Drawn name="letter" width={46} />
        </span>
      )}
    </div>
  );
}

export default function Scene({ said, refs }) {
  const put = (name) => (node) => {
    refs.current[name] = node;
  };
  const paper = said.paper ?? 0;
  return (
    <div className="ppl-scene" aria-hidden="true">
      <Window who="me" doing={said.me ?? "hold"} paper={paper} spot={said.spot} put={put} />
      <Window who="them" doing={said.them} paper={paper} put={put} />
      <div className="ppl-slip">
        <Little who="me" size={30} sit still />
        <span className="ppl-way">
          <i ref={put("mark")}>
            <span data-back={said.from === "them" || undefined}>
              <Drawn name={`plane${paper}0`} width={25} />
            </span>
          </i>
        </span>
        <Little who="them" size={30} sit still flip />
      </div>
    </div>
  );
}
