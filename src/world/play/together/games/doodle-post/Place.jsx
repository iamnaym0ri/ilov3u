// Doodle post's place: the window over the desk is open, and outside is the garden with the lane to the letterbox. In the evening the
// moon is up and a window over there is lit. The desk itself stands in Game.jsx (it's as high as each step needs it).
export default function Place() {
  return (
    <svg className="doodle-view" viewBox="0 0 414 896" preserveAspectRatio="xMidYMax slice">
      <g className="doodle-view__stars">
        {[[52, 226], [118, 262], [176, 212], [246, 248], [368, 262], [392, 330], [28, 330]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.6 : 2.3} />
        ))}
        <path d="M352 402a27 27 0 1 0 25 38 21 21 0 0 1-25-38Z" />
      </g>
      <g className="doodle-view__cloud">
        <path d="M40 300c-14 0-22-8-22-17s8-16 18-16c3-13 14-20 27-20 14 0 24 8 27 20 12-1 21 6 21 17s-8 16-19 16Z" />
        <path d="M312 356c-11 0-18-6-18-14s7-13 15-13c3-10 12-16 22-16 12 0 20 7 22 16 10 0 17 5 17 14s-7 13-15 13Z" />
      </g>
      <path className="doodle-view__far" d="M-10 566C50 512 112 520 168 552S300 588 424 520V896H-10Z" />
      <path className="doodle-view__house" d="M186 548V518L209 498 232 518V548Z" />
      <path className="doodle-view__roof" d="M179 521 209 494 239 521 234 527 209 505 184 527Z" />
      <path className="doodle-view__pane" d="M202 522H216V537H202Z" />
      <path className="doodle-view__mid" d="M-10 604C84 560 168 566 250 590S372 600 424 574V896H-10Z" />
      <path className="doodle-view__lane" d="M338 562C322 578 352 588 330 606S246 632 262 660 206 730 150 896H330C330 800 300 700 312 660S366 606 352 584 350 566 346 562Z" />
      <path className="doodle-view__near" d="M-10 668C54 636 126 640 186 668 160 740 130 820 118 896H-10Z" />
      <g className="doodle-view__bush">
        <path d="M58 604c-14 0-24-8-24-18 0-9 7-15 15-16 1-12 10-19 21-19s19 6 21 16c11 0 19 7 19 17 0 12-10 20-23 20Z" />
        <path d="M184 590c-9 0-15-5-15-12s6-12 12-12c2-7 8-11 15-11 8 0 14 5 15 12 7 0 12 5 12 11 0 7-6 12-14 12Z" />
      </g>
      <g className="doodle-view__flower">
        {[[24, 700], [58, 726], [96, 688], [36, 768], [84, 762]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4.500" data-n={i % 2} />
        ))}
      </g>
    </svg>
  );
}
