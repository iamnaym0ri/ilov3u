// Nothing here yet, in letters and in notes: each its own small drawing with a little life (home.css), one line, and one
// way to begin.
const line = (stroke, strokeWidth = 1.9) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";

function Empty({ art, words, action, onWrite }) {
  return (
    <div className="mail-none">
      {art}
      <p className="mail-none__words">{words}</p>
      <button type="button" className="mail-none__go" onClick={onWrite}>
        {action}
      </button>
    </div>
  );
}

/** A letterbox by the road with its door open, and the bird that lives on it. */
const Letterbox = () => (
  <svg className="none-art none-art--box" viewBox="0 0 200 138" width="200" height="138" aria-hidden="true" focusable="false">
    <path d="M22 130Q60 121 104 127T182 128" {...line("var(--none-grass)", 2.4)} />
    <path d="M44 128q-2-9-7-12M44 128q0-10 5-15M156 129q-1-8-5-10M156 129q1-10 7-13" {...line("var(--none-grass)", 2.2)} />
    <path d="M92 84h14v46H92Z" fill="var(--none-wood)" stroke="var(--none-dark)" strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M97 92v32M101.5 96v26" {...line("var(--none-dark)", 1.1)} opacity=".35" />
    <path d="M66 42H124C143 42 153 54 153 68V88H66Z" fill="var(--none-red)" />
    <path d="M70 47H122C136 47 144 54 146 62" {...line("#ffb3bb", 2.6)} opacity=".8" />
    <path d="M66 42H124C143 42 153 54 153 68V88H66" {...line("var(--none-dark)")} />
    <path d="M66 42C81 42 90 53 90 66V88H42V66C42 53 51 42 66 42Z" fill="var(--none-inside)" stroke="var(--none-dark)" strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M42 88H90L86 101a5 5 0 0 1-5 3.5H51a5 5 0 0 1-5-3.5Z" fill="var(--none-red2)" stroke="var(--none-dark)" strokeWidth="1.9" strokeLinejoin="round" />
    <path d={HEART} transform="translate(66 96) scale(.62)" fill="#fff3ee" />
    {/* the flag: up when there's post */}
    <g className="none-art__flag">
      <path d="M128 66V40" {...line("var(--none-dark)", 2.6)} />
      <path d="M128 40H143L138.5 46.5 143 53H128Z" fill="var(--none-gold)" stroke="var(--none-dark)" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="128" cy="66" r="3" fill="var(--none-dark)" />
    </g>
    <g className="none-art__bird">
      <path d="M100 41v-4M106 41v-4" {...line("var(--none-dark)", 1.5)} />
      <path d="M88 26C87 15 97 8 106 11 113 13 117 19 117 24L131 27C129 34 119 39 107 38 97 38 89 34 88 26Z" fill="var(--none-bird)" stroke="var(--none-dark)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M91 30C96 37 107 38 113 34 108 26 97 24 91 30Z" fill="var(--none-belly)" />
      <path d="M108 22C115 20 122 23 126 28 119 32 111 31 108 22Z" fill="var(--none-wing)" stroke="var(--none-dark)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M88.5 22 82 25 89 27.5Z" fill="var(--none-gold)" stroke="var(--none-dark)" strokeWidth="1.4" strokeLinejoin="round" />
      <g className="none-art__eye">
        <circle cx="96.5" cy="20.5" r="1.9" fill="var(--none-dark)" />
      </g>
      <path d="M99.5 25.5h2.5" stroke="#ff97a6" strokeWidth="3" strokeLinecap="round" />
    </g>
  </svg>
);

/** Two pegs on one red thread, with nothing to hold but each other's company. */
const Peg = ({ body, shade, x, side }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-9-14Q-9-20-3-20H3Q9-20 9-14V30Q9 36 4 36L2 22H-2L-4 36Q-9 36-9 30Z" fill={body} stroke="var(--none-dark)" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M9-14V30Q9 36 4 36L3 28 4-16 6-19Q9-18 9-14Z" fill={shade} />
    <path d="M-9-14Q-9-20-3-20H3Q9-20 9-14V30Q9 36 4 36L2 22H-2L-4 36Q-9 36-9 30Z" {...line("var(--none-dark)", 1.8)} />
    <g className="none-art__look" data-side={side}>
      <circle cx="-3.5" cy="2" r="1.7" fill="var(--none-dark)" />
      <circle cx="4" cy="2" r="1.7" fill="var(--none-dark)" />
      <path d="M-1.7 5.5q2 2 4 0" {...line("var(--none-dark)", 1.5)} />
    </g>
    <path d="M-7 6h1.5M6.5 6h1" stroke="#ff8d9d" strokeWidth="2.8" strokeLinecap="round" />
  </g>
);
const Line = () => (
  <svg className="none-art none-art--line" viewBox="0 0 200 112" width="200" height="112" aria-hidden="true" focusable="false">
    <path d="M10 18Q100 58 190 18" {...line("var(--mat-ruby)", 2.2)} />
    <circle cx="10" cy="18" r="3.6" fill="var(--none-gold)" stroke="var(--none-dark)" strokeWidth="1.6" />
    <circle cx="190" cy="18" r="3.6" fill="var(--none-gold)" stroke="var(--none-dark)" strokeWidth="1.6" />
    <g transform="translate(78 38) rotate(5)">
      <g className="none-art__sway">
        <Peg x={0} body="#b79be0" shade="#9c7dcb" side="right" />
      </g>
    </g>
    <g transform="translate(122 38) rotate(-5)">
      <g className="none-art__sway none-art__sway--late">
        <Peg x={0} body="#f0758a" shade="#d9556d" side="left" />
      </g>
    </g>
    <g className="none-art__heart">
      <path d="M100 38V84" {...line("var(--mat-ruby)", 1.6)} />
      <path d={HEART} transform="translate(100 88) scale(1.05)" fill="var(--mat-ruby)" />
    </g>
  </svg>
);

const their = (name) => name.toLowerCase();
export const NoLetters = ({ name, onWrite }) => <Empty art={<Letterbox />} words={`no letters yet. somebody has to be first, and ${their(name)} would keep it forever.`} action="write the first letter" onWrite={onWrite} />;
export const NoNotes = ({ name, onWrite }) => <Empty art={<Line />} words={`nothing on the line yet. three words are plenty to make ${their(name)} smile.`} action="leave a little note" onWrite={onWrite} />;
