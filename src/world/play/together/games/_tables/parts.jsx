// The shared wood on the screen (drawn in wood.jsx): the shelf behind the two of them, the bead on their thread, the small table of a
// start page, the painted sign that says what to do.
import { memo } from "react";
import { Painted, Still, usePicture } from "../../../games/_solo/paint.jsx";
import { BeadArt, CounterArt, ShelfArt, SignArt, TABLE, TableArt } from "./wood.jsx";

const FREE = { width: null, height: null }; // (the CSS says how large)
export const night = () => document.documentElement.dataset.scheme === "dark";

/** The shelf as a background, its picture in `--bo-shelf`. */
export function useShelf() {
  const dark = night();
  const url = usePicture(`duo:shelf:${dark}`, <ShelfArt dark={dark} />, [0, 0, 480, 30], 480, { soon: true });
  return url ? { "--bo-shelf": `url("${url}")` } : undefined;
}
export const Bead = memo(function Bead() {
  return <Painted now id="duo:bead" box={[0, 0, 24, 24]} width={24} style={FREE}><BeadArt /></Painted>;
});
/** A start page's table: the picture lies under what the game shows on it. */
export const TableTop = memo(function TableTop({ kind }) {
  const dark = night();
  return <Still id={`duo:table:${kind}:${dark}`} box={TABLE.box} width={394} className="bo-table__wood" style={FREE}><TableArt dark={dark} kind={kind} /></Still>;
});
/** A sign round some words, any size: its picture in `--bo-sign`, cut in nine by sign.css. */
export function useSign(on = true) {
  const dark = night();
  const url = usePicture(on ? `duo:sign:${dark}` : null, <SignArt dark={dark} />, [0, 0, 120, 61], 120, { soon: true });
  return on && url ? { "--bo-sign": `url("${url}")`, "--bo-sign-wait": "none" } : undefined;
}
/** A counter from side to side: its picture in `--bo-counter` (480 by 150; the front edge from 112 to 132). */
export function useCounter() {
  const dark = night();
  const url = usePicture(`duo:counter:${dark}`, <CounterArt dark={dark} />, [0, 0, 480, 150], 480, { soon: true });
  return url ? { "--bo-counter": `url("${url}")` } : undefined;
}
