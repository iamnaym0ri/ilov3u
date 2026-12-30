// A meadow; when the game begins a striped blanket lies on it, seen from above, and the plates are dealt onto that.
import { Painted, usePicture } from "../../../games/_solo/paint.jsx";
import { LawnArt } from "../paper-boats/pond-art.jsx";
import { DaisiesArt, useRug } from "./china.jsx";
import "./place.css";

const side = { width: null, height: null };
const calm = () => document.documentElement.dataset.scheme === "dark";

export default function Picnic({ state }) {
  const dark = calm(), lawn = usePicture(`oic:lawn:${dark}`, <LawnArt dark={dark} />, [0, 0, 296, 380], 296, { soon: true });
  return (
    <div className="bo-pic" data-out={state !== "lobby" || undefined} style={{ ...useRug(), ...(lawn && { "--bo-pic-lawn": `url("${lawn}")` }) }}>
      <div className="bo-pic__grass" />
      <div className="bo-pic__blanket">
        <span className="bo-pic__fringe" />
      </div>
      <Painted id={`oic:daisies:l:${dark}`} box={[0, 0, 44, 96]} width={44} className="bo-pic__daisies bo-pic__daisies--l" style={side}><DaisiesArt dark={dark} bug /></Painted>
      <Painted id={`oic:daisies:r:${dark}`} box={[0, 0, 44, 96]} width={44} className="bo-pic__daisies bo-pic__daisies--r" style={side}><DaisiesArt dark={dark} /></Painted>
    </div>
  );
}
