// The post office of doodle post, drawn: stamps, the postmark, the airmail envelope, their letterbox at the gate, and the thread with
// its two pegs that holds the paper. All flat, light from above left, each outlined in a deep tone of its own.

const HEART = "M0 9C-6.500 4.800-10 1-10-3-10-6.200-7.700-8.400-5-8.400-2.700-8.400-.9-7.200 0-5.300.9-7.200 2.700-8.400 5-8.400 7.700-8.400 10-6.200 10-3 10 1 6.500 4.800 0 9Z";

/** The edge of a stamp: little bites all round. */
function bites(w, h, r = 2.6) {
  const across = Math.round(w / (r * 3.2)), down = Math.round(h / (r * 3.2));
  const dx = w / across, dy = h / down;
  const side = (n, ux, uy, step) => Array.from({ length: n }, () => `l${ux * (step / 2 - r)} ${uy * (step / 2 - r)}a${r} ${r} 0 0 0 ${ux * 2 * r} ${uy * 2 * r}l${ux * (step / 2 - r)} ${uy * (step / 2 - r)}`).join("");
  return `M2 2${side(across, 1, 0, dx)}${side(down, 0, 1, dy)}${side(across, -1, 0, dx)}${side(down, 0, -1, dy)}Z`;
}
const EDGE = bites(52, 60);
const SPOTS = { 1: [[28, 33, 1.12]], 2: [[20, 27, 0.78], [36, 38, 0.78]], 3: [[28, 22, 0.66], [18, 40, 0.66], [38, 40, 0.66]] };

/** A stamp with as many hearts as the word is worth. */
export function Stamp({ tier = "easy", hearts = 1, className = "" }) {
  return (
    <svg className={`doodle-stamp ${className}`.trim()} data-tier={tier} viewBox="0 0 56 64" aria-hidden="true">
      <path className="doodle-stamp__edge" d={EDGE} />
      <rect className="doodle-stamp__field" x="8" y="8" width="40" height="48" rx="2.500" />
      <path className="doodle-stamp__hill" d="M8 47C18 38 30 38 48 46V53.500A2.500 2.500 0 0 1 45.500 56H10.500A2.500 2.500 0 0 1 8 53.500Z" />
      {SPOTS[hearts].map(([x, y, s], i) => (
        <path key={i} className="doodle-stamp__heart" transform={`translate(${x} ${y}) scale(${s})`} d={HEART} />
      ))}
    </svg>
  );
}

/** The postmark: a ring with a heart in it and its waves. */
export function Postmark({ className = "" }) {
  return (
    <svg className={`doodle-mark ${className}`.trim()} viewBox="0 0 122 60" aria-hidden="true">
      <circle cx="30" cy="30" r="26" />
      <circle cx="30" cy="30" r="19.500" strokeWidth="1.800" />
      <path d={HEART} transform="translate(30 31) scale(.95)" />
      {[15, 25, 35, 45].map((y) => (
        <path key={y} d={`M${y === 15 || y === 45 ? 54 : 58} ${y}c8-6 13 6 21 0s13 6 21 0 10 3 15 1`} />
      ))}
    </svg>
  );
}

/** An airmail envelope from behind, in two layers: what lies in it stands between them (`part`: "back" with the open flap, "front", or "shut": the whole of it). */
export function Envelope({ part, className = "" }) {
  return (
    <svg className={`doodle-env doodle-env--${part} ${className}`.trim()} viewBox="0 0 220 160" aria-hidden="true">
      {part !== "front" && (
        <>
          <path className="doodle-env__inside" d="M8 44H212V146A8 8 0 0 1 204 154H16A8 8 0 0 1 8 146Z" />
          <g className="doodle-env__open">
            <path className="doodle-env__lining" d="M10 46 102 4.500Q110 1 118 4.500L210 46Z" />
          </g>
        </>
      )}
      {part !== "back" && (
        <>
          <path className="doodle-env__paper" d="M8 46 102 112Q110 118 118 112L212 46V146A8 8 0 0 1 204 154H16A8 8 0 0 1 8 146Z" />
          <path className="doodle-env__shade" d="M12 151 98 91Q110 83 122 91L208 151" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} className={i % 2 ? "doodle-env__blue" : "doodle-env__red"} d={`M${22 + i * 24} 153l7-11h11l-7 11Z`} />
          ))}
          <g className="doodle-env__shut">
            <path className="doodle-env__paper doodle-env__flap" d="M8 46 102 104Q110 109 118 104L212 46Q211 42 206 42H14Q9 42 8 46Z" />
            <path className="doodle-env__seal" d={HEART} transform="translate(110 96) scale(1.500)" />
          </g>
        </>
      )}
    </svg>
  );
}

/** Their letterbox: the flag is up when there's post in it. */
export function Letterbox({ name, up = false, full = false, className = "" }) {
  return (
    <span className={`doodle-box ${className}`.trim()} data-up={up || undefined} data-full={full || undefined} aria-hidden="true">
      <svg viewBox="0 0 170 210">
        <path className="doodle-box__post" d="M78 118H100V210H78Z" />
        <path className="doodle-box__postside" d="M92 118H100V210H92Z" />
        <path className="doodle-box__arm" d="M56 118H124L116 128H64Z" />
        <g className="doodle-box__letter">
          <path className="doodle-env__paper" d="M4 58 58 50V96L4 104Z" />
          <path className="doodle-env__shade" d="M4 58 32 80 58 50" />
          <path className="doodle-stamp__heart" d={HEART} transform="translate(31 80) scale(.62)" />
        </g>
        <path className="doodle-box__body" d="M46 30H120C142 30 154 46 154 66V120H46Z" />
        <path className="doodle-box__glow" d="M60 36H120C132 36 140 41 144 48H60Z" />
        <path className="doodle-box__low" d="M46 108H154V120H46Z" />
        <path className="doodle-box__face" d="M20 120V64C20 44 31 30 47 30S74 44 74 64V120Z" />
        <path className="doodle-box__door" d="M28 120V66C28 50 36 39 47 39S66 50 66 66V120Z" />
        <circle className="doodle-box__knob" cx="47" cy="70" r="4" />
        <g className="doodle-box__flag">
          <path className="doodle-box__pole" d="M128 84V34" />
          <path className="doodle-box__cloth" d="M128 32H154L148 41 154 50H128Z" />
        </g>
        <circle className="doodle-box__pin" cx="128" cy="84" r="4.500" />
      </svg>
      <b>{name}</b>
    </span>
  );
}

export const Peg = () => (
  <svg className="doodle-peg" viewBox="0 0 18 34" aria-hidden="true">
    <path d="M3 3.500Q3 1.500 5 1.500H13Q15 1.500 15 3.500L14 30Q13.900 32.500 11.500 32.500H6.500Q4.100 32.500 4 30Z" />
    <path d="M3.500 13.500H14.500" />
  </svg>
);
/** The thread from side to side, and the pegs that hold a paper's edge on it (`pegs`: how many). */
export function Pegs({ pegs = 2 }) {
  return (
    <span className="doodle-pegs" aria-hidden="true">
      <svg className="doodle-pegs__thread" viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M0 3Q50 15 100 3" />
      </svg>
      {Array.from({ length: pegs }, (_, i) => (
        <Peg key={i} />
      ))}
    </span>
  );
}
