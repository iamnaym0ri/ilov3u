// The little stall the fortunes come from, drawn for this game: its awning and line, the tin with the rolled slips, one slip.
import { memo } from "react";
import "./stall.css";

/** Under the header: a striped awning with a scalloped edge. */
export const Awning = memo(function Awning() {
  const n = 9;
  return (
    <svg className="bo-fo-awning" viewBox="0 0 414 62" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const w = 414 / n;
        const x = i * w;
        return <path key={i} data-odd={i % 2 || undefined} d={`M${x} 6H${x + w}V38C${x + w} 58 ${x} 58 ${x} 38Z`} />;
      })}
      <path className="bo-fo-awning__shade" d="M0 32H414V38C414 38 0 38 0 38Z" />
      <rect className="bo-fo-awning__rail" x="-6" y="0" width="426" height="9" />
    </svg>
  );
});

/** A slip that has been read, folded and tied to the line. */
export const Tied = memo(function Tied({ tone = 0 }) {
  return (
    <svg className="bo-fo-tied" viewBox="0 0 26 54" data-tone={tone} aria-hidden="true">
      <path className="bo-fo-tied__paper" d="M10 9 6 47l6 4 3-38Z" />
      <path className="bo-fo-tied__paper" d="M15 9l5 34-6 5-4-36Z" />
      <path className="bo-fo-tied__knot" d="M5 5c5-3 11-3 16 0 2 3 1 8-2 10-4 1.500-8 1.500-12 0-3-2-4-7-2-10Z" />
      <path className="bo-fo-tied__line" d="M9 7.500c2 2 6 2 8 0" />
    </svg>
  );
});

/** A rolled slip, lying: the paper's own width. */
export const Roll = memo(function Roll() {
  return (
    <svg className="bo-fo-roll__art" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
      <rect className="bo-fo-roll__paper" x="5" y="2" width="290" height="32" rx="13" />
      <path className="bo-fo-roll__light" d="M20 9.500H280" />
      <path className="bo-fo-roll__edge" d="M20 26.500H280" />
      <ellipse className="bo-fo-roll__end" cx="9" cy="18" rx="7" ry="16" />
      <ellipse className="bo-fo-roll__end" cx="291" cy="18" rx="7" ry="16" />
      <path className="bo-fo-roll__curl" d="M9 26c-3 0-4-5-3-9s4-5 5-2 0 6-2 6M291 26c-3 0-4-5-3-9s4-5 5-2 0 6-2 6" />
    </svg>
  );
});

export const Bow = memo(function Bow() {
  return (
    <svg className="bo-fo-bow" viewBox="0 0 120 84" aria-hidden="true">
      <path className="bo-fo-bow__tail" d="M55 36 40 76l11-5 6 9 5-40M65 36l15 40-11-5-6 9-5-40" />
      <path className="bo-fo-bow__loop" d="M60 34C46 12 18 8 20 27c2 15 27 11 40 7ZM60 34c14-22 42-26 40-7-2 15-27 11-40 7Z" />
      <path className="bo-fo-bow__fold" d="M51 30c-6-5-13-7-19-7M69 30c6-5 13-7 19-7" />
      <rect className="bo-fo-bow__knot" x="51" y="25" width="18" height="18" rx="7" />
    </svg>
  );
});

/** The tin's back: the lid with its hole. What climbs out stands between this and `TinFront`. */
export const TinBack = memo(function TinBack() {
  return (
    <svg className="bo-fo-tin__back" viewBox="0 0 180 216" aria-hidden="true">
      <ellipse className="bo-ft-lid" cx="90" cy="40" rx="68" ry="20" />
      <ellipse className="bo-ft-lid__in" cx="90" cy="38" rx="54" ry="14" />
      <ellipse className="bo-ft-hole" cx="90" cy="38" rx="25" ry="8.500" />
    </svg>
  );
});
export const TinFront = memo(function TinFront() {
  return (
    <svg className="bo-fo-tin__front" viewBox="0 0 180 216" aria-hidden="true">
      <path className="bo-ft-body" d="M22 42c0 27 136 27 136 0l9 148c1 28-155 28-154 0Z" />
      <path className="bo-ft-dark" d="M136 57c12-4 21-9 22-15l9 148c0 9-14 15-34 18 6-48 7-100 3-151Z" />
      <path className="bo-ft-light" d="M34 66c-3 38-5 76-6 116" />
      <path className="bo-ft-band" d="M21 58c14 21 124 21 138 0M14 184c14 26 138 26 152 0" />
      <path className="bo-ft-label" d="M52 92c24 7 52 7 76 0l3 68c-26 8-56 8-82 0Z" />
      <path className="bo-ft-stitch" d="M58 99c22 5 42 5 64 0M55 154c22 6 48 6 70 0" />
      <path className="bo-ft-heart" d="M90 149c-15-10-22-17-22-26.500 0-6.500 5-11 11-11 5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 4.500 11 11 0 9.500-7 16.500-22 26.500Z" />
      <path className="bo-ft-lip" d="M22 42c2 13 38 20 68 20s66-7 68-20" />
    </svg>
  );
});
