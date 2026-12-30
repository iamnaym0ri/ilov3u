// Tea at the window: the window with its curtains and a garden behind it, the sill the two of them sit on. Drawn in porcelain.jsx.
import { memo } from "react";
import { Still } from "../../_solo/paint.jsx";
import { JugArt, PlateArt, WindowArt } from "./porcelain.jsx";
import "./things.css";

const FREE = { width: null, height: null };
export const TeaWindow = memo(function TeaWindow() {
  const dark = document.documentElement.dataset.scheme === "dark";
  return <Still id={`tea:window:${dark}`} box={[0, 0, 300, 214]} width={300} className="cups-window" style={FREE}><WindowArt dark={dark} /></Still>;
});

/** What else stands on the table: a jug, a plate with two biscuits. */
export const TeaThings = memo(function TeaThings() {
  return (
    <>
      <Still id="tea:jug" box={[0, 0, 70, 76]} width={70} className="cups-jug" style={FREE}><JugArt /></Still>
      <Still id="tea:plate" box={[0, 0, 96, 50]} width={96} className="cups-plate" style={FREE}><PlateArt /></Still>
    </>
  );
});
