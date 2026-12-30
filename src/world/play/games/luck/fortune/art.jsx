// The little stall the fortunes come from, put on the screen: its awning, the window behind, the tin with the rolled slips, one slip.
// What's drawn is in stall.jsx.
import { memo } from "react";
import { Painted, Still, usePicture } from "../../_solo/paint.jsx";
import { AwningArt, BowArt, RollArt, RoundWindowArt, TiedArt, TinBackArt, TinFrontArt } from "./stall.jsx";
import "./stall.css";

const FREE = { width: null, height: null }; // (the CSS says how large)
const night = () => document.documentElement.dataset.scheme === "dark";
const TIN = { box: [0, 0, 180, 216], width: 190, style: FREE, now: true };

/** Under the header: a striped awning with a scalloped edge, as many stripes as the screen is wide. */
export const Awning = memo(function Awning() {
  const dark = night();
  const url = usePicture(`fortune:awning:${dark}`, <AwningArt dark={dark} />, [0, 0, 92, 62], 92);
  return <span className="bo-fo-awning" style={url ? { backgroundImage: `url("${url}")` } : undefined} aria-hidden="true" />;
});
/** The round window in the back wall. */
export const RoundWindow = memo(function RoundWindow() {
  const dark = night();
  return <Still id={`fortune:window:${dark}`} box={[0, 0, 240, 240]} width={240} className="bo-fo-window" style={FREE}><RoundWindowArt dark={dark} /></Still>;
});

/** A slip that has been read, folded and tied to the line. */
export const Tied = memo(function Tied({ tone = 0 }) {
  return <Painted id={`fortune:tied:${tone}`} box={[0, 0, 26, 54]} width={26} className="bo-fo-tied" style={FREE}><TiedArt tone={tone} /></Painted>;
});
/** A rolled slip, lying: the paper's own width. */
export const Roll = memo(function Roll() {
  return <Painted now id="fortune:roll" box={[0, 0, 300, 36]} width={300} className="bo-fo-roll__art" style={FREE}><RollArt /></Painted>;
});
export const Bow = memo(function Bow() {
  return <Painted now id="fortune:bow" box={[0, 0, 120, 84]} width={120} className="bo-fo-bow" style={FREE}><BowArt /></Painted>;
});

/** The tin's back: the lid with its hole. What climbs out stands between this and `TinFront`. */
export const TinBack = memo(function TinBack() {
  return <Painted {...TIN} id="fortune:tin:back" className="bo-fo-tin__back"><TinBackArt /></Painted>;
});
export const TinFront = memo(function TinFront() {
  return <Painted {...TIN} id="fortune:tin:front" className="bo-fo-tin__front"><TinFrontArt /></Painted>;
});
