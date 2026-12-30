// Tea at the window: the window with its curtains and a garden behind it, the sill the two of them sit on.
import { memo } from "react";
import "./things.css";

export const TeaWindow = memo(function TeaWindow() {
  return (
    <svg className="cups-window" viewBox="0 0 300 214" aria-hidden="true">
      <rect className="bo-cw-frame" x="38" y="8" width="224" height="194" rx="12" />
      <g>
        <rect className="bo-cw-sky" x="50" y="20" width="200" height="176" rx="4" />
        <circle className="bo-cw-sun" cx="206" cy="56" r="17" />
        <path className="bo-cw-cloud" d="M78 66c0-9 12-12 17-5 5-9 21-6 21 4 9 0 9 12 0 12H80c-10 0-10-11-2-11Z" />
        <path className="bo-cw-hill" d="M50 150c40-26 78-24 108-8 30-16 62-14 92 0v54H50Z" />
        <path className="bo-cw-hill bo-cw-hill--near" d="M50 172c50-16 140-16 200-2v26H50Z" />
        <path className="bo-cw-trunk" d="M88 158v-22" />
        <path className="bo-cw-tree" d="M88 142c-15 0-23-9-21-20 2-8 8-9 9-15 3-9 21-9 24 0 1 6 8 7 9 15 2 11-6 20-21 20Z" />
        <path className="bo-cw-bloom" d="M80 118v.1M96 124v.1M88 108v.1M182 166v.1M200 170v.1M216 164v.1M150 176v.1" />
      </g>
      <path className="bo-cw-bars" d="M150 20v176M50 104h200" />
      <path className="bo-cw-bars bo-cw-bars--in" d="M150 20v176M50 104h200" />
      <g className="bo-cw-curtain">
        <path className="bo-cw-cloth" d="M30 10h72c2 44-10 84-44 100 8 24 6 58 2 92H30Z" />
        <path className="bo-cw-fold" d="M50 14c0 40-2 66-8 88M74 14c-2 38-10 62-22 84M42 124c4 24 4 50 2 74" />
        <path className="bo-cw-tie" d="M30 104c12 6 22 6 30 4" />
      </g>
      <g className="bo-cw-curtain" transform="translate(300 0) scale(-1 1)">
        <path className="bo-cw-cloth" d="M30 10h72c2 44-10 84-44 100 8 24 6 58 2 92H30Z" />
        <path className="bo-cw-fold" d="M50 14c0 40-2 66-8 88M74 14c-2 38-10 62-22 84M42 124c4 24 4 50 2 74" />
        <path className="bo-cw-tie" d="M30 104c12 6 22 6 30 4" />
      </g>
      <path className="bo-cw-rod" d="M16 10h268" />
      <path className="bo-cw-rod bo-cw-rod--in" d="M16 10h268" />
      <circle className="bo-cw-knob" cx="14" cy="10" r="7" />
      <circle className="bo-cw-knob" cx="286" cy="10" r="7" />
      <rect className="bo-cw-sill" x="6" y="198" width="288" height="15" rx="6" />
    </svg>
  );
});

/** What else stands on the table: a jug, a plate with two biscuits. */
export const TeaThings = memo(function TeaThings() {
  return (
    <>
      <svg className="cups-jug" viewBox="0 0 70 76" aria-hidden="true">
        <path className="bo-cj-grip" d="M50 26c18-4 18 26 0 26" />
        <path className="bo-cj-body" d="M14 14c12 5 24 5 34-2 1 8 0 14 4 22 6 14 2 34-20 34S4 50 10 36c4-8 5-14 4-22Z" />
        <path className="bo-cj-band" d="M9 46c14 6 30 6 44 0" />
        <path className="bo-cj-milk" d="M16 15c10 4 22 4 30-1" />
      </svg>
      <svg className="cups-plate" viewBox="0 0 96 50" aria-hidden="true">
        <ellipse className="bo-cp-under" cx="48" cy="32" rx="45" ry="15" />
        <ellipse className="bo-cp-plate" cx="48" cy="28" rx="45" ry="15" />
        <ellipse className="bo-cp-in" cx="48" cy="28" rx="30" ry="9" />
        <path className="bo-cp-bite" d="M24 24c0-11 9-14 16-12s13 8 11 15-9 8-15 7-12-3-12-10Z" />
        <path className="bo-cp-bite" d="M50 26c-1-10 8-15 15-13s12 7 10 14-8 7-13 7-11-1-12-8Z" />
        <path className="bo-cp-dots" d="M34 20v.1M42 25v.1M33 28v.1M60 20v.1M67 25v.1M59 28v.1" />
      </svg>
    </>
  );
});
