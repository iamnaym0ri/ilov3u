// What stands in our pencil case (Dock.jsx), drawn as the things they are, each known by its tip: the love pen with its gold
// nib, a round brush, a pencil, a marker, a crayon and the rubber. They wear the colour in the hand: `--ink`, and from it
// the lit and the shaded side (dock.css). One light, from above left. All of them 60 units wide, the tip at the top.
// Below them the small things of the upper row: the stencil, the pot of paint, the stamp, the papers.

const Defs = ({ id }) => (
  <defs>
    {/* round things: lit on the left, a glint, then into their own shade, and a little light back from the cloth */}
    <linearGradient id={`${id}-round`}>
      <stop offset="0" stopColor="#4a1030" stopOpacity="0.2" /><stop offset="0.12" stopColor="#fff" stopOpacity="0.16" /><stop offset="0.27" stopColor="#fff" stopOpacity="0.62" /><stop offset="0.42" stopColor="#fff" stopOpacity="0.06" />
      <stop offset="0.66" stopColor="#4a1030" stopOpacity="0.12" /><stop offset="0.9" stopColor="#3a0c38" stopOpacity="0.42" /><stop offset="1" stopColor="#4a1030" stopOpacity="0.26" />
    </linearGradient>
    <linearGradient id={`${id}-gold`}><stop offset="0" stopColor="#d99a3d" /><stop offset="0.28" stopColor="#fff0bd" /><stop offset="0.52" stopColor="#f2c566" /><stop offset="1" stopColor="#a9631f" /></linearGradient>
    <linearGradient id={`${id}-tin`}><stop offset="0" stopColor="#a9a3b8" /><stop offset="0.26" stopColor="#ffffff" /><stop offset="0.5" stopColor="#d3cfdd" /><stop offset="0.82" stopColor="#8d86a3" /><stop offset="1" stopColor="#b6b0c4" /></linearGradient>
  </defs>
);
const Tool = ({ id, children }) => (
  <svg className="ez-art" viewBox="0 0 60 150" aria-hidden="true">
    <Defs id={id} />
    {children}
  </svg>
);

const LovePen = ({ id, soft = false }) => (
  <Tool id={id}>
    {/* the barrel, in the colour */}
    <path d="M18.500 67h23c1.500 0 2 1 2 2.500V150h-27V69.500c0-1.500.5-2.500 2-2.500Z" fill="var(--ink)" stroke="var(--ink-line)" />
    <path d="M18.500 67h23c1.500 0 2 1 2 2.500V150h-27V69.500c0-1.500.5-2.500 2-2.500Z" fill={`url(#${id}-round)`} />
    <path d="M30 101c-3.800-2.600-6-4.700-6-7.300 0-3.700 4.600-4.600 6-1.300 1.400-3.300 6-2.400 6 1.300 0 2.600-2.200 4.700-6 7.300Z" fill="#fff6e6" opacity="0.92" />
    {/* its gold ring, and where the fingers hold it */}
    <path d="M22 44h16l3.200 18.500H18.800Z" fill="var(--ink-deep)" stroke="var(--ink-line)" />
    <path d="M22 44h16l3.200 18.500H18.800Z" fill={`url(#${id}-round)`} opacity="0.8" />
    <path d="M17.400 61.500h25.200v6.200H17.400Z" fill={`url(#${id}-gold)`} stroke="#8a4d1a" strokeWidth="0.7" />
    <path d="M17.600 64.300h24.800" stroke="#8a4d1a" strokeWidth="0.6" opacity="0.7" />
    {/* the nib: gold, a slit, a heart where others have a hole, and its point wet */}
    <path d={soft ? "M30 4.500c3.400 5 9.300 13 9.700 23.500L37.600 44H22.400L20.300 28C20.700 17.500 26.600 9.500 30 4.500Z" : "M30 2.500c2.600 6.500 8.700 14.500 9.400 25.500L37.400 44H22.600L20.600 28C21.300 17 27.400 9 30 2.500Z"} fill={`url(#${id}-gold)`} stroke="#8a4d1a" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M23.500 40.500c.5-6-.8-11 .8-16.500" fill="none" stroke="#fffbe6" strokeWidth="1.300" strokeLinecap="round" opacity="0.85" />
    <path d={soft ? "M30 4.500c2 3 4.800 7 6.900 11.700-3.600 3.200-10.200 3.200-13.800 0C25.200 11.500 28 7.500 30 4.500Z" : "M30 2.500c1.600 4 4.300 8 6.200 12.700-3.400 2.900-9 2.900-12.400 0C25.700 10.500 28.400 6.500 30 2.500Z"} fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.8" strokeLinejoin="round" />
    <path d="M27.600 13.200c.4-2.200 1.200-4 2.200-6" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity="0.7" />
    <path d="M30 17.500V27" stroke="#8a4d1a" strokeWidth="0.9" strokeLinecap="round" />
    <path d="M30 34c-3-2-4.600-3.500-4.600-5.500 0-2.900 3.600-3.500 4.600-1 1-2.500 4.600-1.900 4.600 1 0 2-1.600 3.500-4.600 5.500Z" fill="#7a3a16" />
  </Tool>
);

const Brush = ({ id }) => (
  <Tool id={id}>
    {/* the handle: dusk blue lacquer, swelling below the metal */}
    <path d="M23.500 66h13c3.500 13 6 24 6 40l-1 44h-23l-1-44c0-16 2.500-27 6-40Z" fill="#6480b4" stroke="#2f406f" />
    <path d="M23.500 66h13c3.500 13 6 24 6 40l-1 44h-23l-1-44c0-16 2.500-27 6-40Z" fill={`url(#${id}-round)`} />
    <path d="M20.700 82c6 1.900 12.600 1.900 18.600 0l1 4.200c-6.500 2-14.100 2-20.600 0Z" fill="#fff1dc" opacity="0.92" />
    {/* the hairs, wet with paint, a few of them showing dry above the metal */}
    <path d="M24.500 46C22.600 37 17 31 18.500 20.500 19.700 12.500 26.500 9 30.800 1.500c2 7.500 10.200 11 11 19.500.9 10-4.500 16-6.300 25Z" fill="#b57a4c" stroke="#6d3d22" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M26.500 45c-.8-4-1.700-6.500-3-9.500M30 45.500V36M33.500 45c.8-4 1.700-6.500 3-9.500" fill="none" stroke="#6d3d22" strokeWidth="0.7" strokeLinecap="round" />
    <path d="M20.800 33.500C18.700 29.500 17.900 25.500 18.500 20.500 19.700 12.500 26.500 9 30.800 1.500c2 7.500 10.200 11 11 19.500.4 5-.6 8.700-2.400 12.300-1.800 2.600-3.600.3-5 2.600-1.600 2.500-3.200-1.300-4.900.8-1.900 2.200-3-1.700-4.700-1.200-2 .6-3-.6-4-2Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M33 9c4.500 4.500 7 8 7.200 13 .2 4-.7 7-2 9.700-1.800.8-2.300.6-3.400 2.200 2.900-8.400 3-16-1.800-24.900Z" fill="var(--ink-deep)" opacity="0.62" />
    <path d="M22.300 24.500c-.3-5.500 3.500-8.500 6.200-12" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" opacity="0.72" />
    <path d="M23 29.300v.4" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    {/* the metal, pressed twice */}
    <path d="M23.500 45h13l2 21.500h-17Z" fill={`url(#${id}-tin)`} stroke="#5d5676" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M22.700 52.500c4.800 1.400 9.800 1.400 14.600 0M22.300 57c5 1.500 10.400 1.500 15.400 0" fill="none" stroke="#5d5676" strokeWidth="0.8" />
    <path d="M22.700 53.600c4.800 1.400 9.800 1.400 14.600 0M22.300 58.100c5 1.500 10.400 1.500 15.400 0" fill="none" stroke="#fff" strokeWidth="0.7" opacity="0.8" />
  </Tool>
);

const Pencil = ({ id }) => (
  <Tool id={id}>
    {/* six sides, three of them seen, each with its own light */}
    <path d="M15.500 48h29V150h-29Z" fill="var(--ink)" />
    <path d="M15.500 47.500c2-3.600 5.500-3.600 7.500-.5V150h-7.500Z" fill="var(--ink-lit)" />
    <path d="M37 47c2-3.100 5.500-3.100 7.500.5V150H37Z" fill="var(--ink-deep)" />
    <path d="M25.500 52V150" stroke="#fff" strokeWidth="1.600" opacity="0.42" />
    <path d="M23 47V150M37 47V150" stroke="var(--ink-line)" strokeWidth="0.5" opacity="0.55" />
    {/* the wood, cut to a point: its edge runs in and out where the sides meet */}
    <path d="M25.400 19.500h9.200l9.900 28c-2-3.600-5.500-3.600-7.500-.5-2.500 4.300-11.500 4.300-14 0-2-3.100-5.500-3.100-7.500.5Z" fill="#f2cf9c" stroke="#9a5f35" strokeWidth="0.8" strokeLinejoin="round" />
    <path d="M25.400 19.500h3.300L23 47c-2-3.100-5.500-3.100-7.500.5Z" fill="#fbe7c5" />
    <path d="M32.400 19.500h2.200l9.900 28c-2-3.600-5.500-3.600-7.500-.5Z" fill="#d9a56d" />
    <path d="M28.300 27c-.4 6-1.400 11.500-2.600 17M31.200 24c.3 7.500.9 14 2 20.500M34.300 31c.7 4.300 1.600 8 2.800 11.500" fill="none" stroke="#b98149" strokeWidth="0.6" strokeLinecap="round" opacity="0.75" />
    <path d="M15.500 48V150M44.500 48V150" stroke="var(--ink-line)" strokeWidth="1" />
    {/* the lead */}
    <path d="M30 3c1.700 4.500 3.400 10.500 4.900 17-2.600 2.200-7.200 2.200-9.800 0C26.600 13.500 28.300 7.500 30 3Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.8" strokeLinejoin="round" />
    <path d="M27.900 17c.3-3 .9-6 1.700-9" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity="0.7" />
  </Tool>
);

const Marker = ({ id }) => (
  <Tool id={id}>
    {/* the barrel: cream, a band in the colour */}
    <path d="M13.500 55c0-2.500 1-3.500 3-3.500h27c2 0 3 1 3 3.500V150h-33Z" fill="#fff4e4" stroke="#7c5a55" />
    <path d="M13.500 66h33v17h-33Z" fill="var(--ink)" />
    <path d="M13.500 66h33M13.500 83h33" stroke="var(--ink-line)" strokeWidth="0.7" />
    <path d="M13.500 55c0-2.500 1-3.500 3-3.500h27c2 0 3 1 3 3.500V150h-33Z" fill={`url(#${id}-round)`} />
    <path d="M22 100c3-6 5.500-6 7-2s4 4 6.500-.5 4-4 5.500-2" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    {/* the collar, stepped */}
    <path d="M18 38.500h24l3 13H15Z" fill="var(--ink-deep)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M18 38.500h24l3 13H15Z" fill={`url(#${id}-round)`} />
    <path d="M20.500 28h19l1.500 10.500H19Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M20.500 28h19l1.500 10.500H19Z" fill={`url(#${id}-round)`} />
    {/* the felt: cut slantwise, soaked */}
    <path d="M23.200 15.500 34.600 5.200c1.200-1 2.600-.4 2.600 1.200V28H22.800V16.700c0-.5.1-.9.4-1.200Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M23.200 15.500 34.600 5.200c.9-.8 1.900-.6 2.400.2L26.400 15.700c-.6.6-.8 1-.8 1.900V28h-2.800V16.700c0-.5.1-.9.4-1.200Z" fill="var(--ink-lit)" />
    <path d="M33.500 13V26M30 17v9" stroke="var(--ink-line)" strokeWidth="0.6" strokeLinecap="round" opacity="0.5" />
  </Tool>
);

const Crayon = ({ id }) => (
  <Tool id={id}>
    {/* wax: a blunt cone that has been used, then a step */}
    <path d="M17 38.500h26V52H17Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" />
    <path d="M17 38.500h26V52H17Z" fill={`url(#${id}-round)`} />
    <path d="M20.500 38.500 25 13.500c.6-3.400 2-5 4-5.600 2.700-.8 5.200.4 6.200 4l4.300 26.600Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M31.500 8.300c1.800.2 3.100 1.400 3.700 3.600l4.300 26.600h-7.300c1.800-11 1.700-21-.7-30.200Z" fill="var(--ink-deep)" opacity="0.6" />
    <path d="M24 35.500 27.300 15" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" opacity="0.6" />
    <path d="M26 10.800c1.500-1.500 5-2.200 7.200-.4-1.600 2-5.400 2.300-7.200.4Z" fill="var(--ink-lit)" />
    {/* its paper, torn back a little, with the two waves every crayon has */}
    <path d="M14.500 52.500c2.500-2 4.500.5 7-.8s4 1.200 6.500.2 4.500-1.500 7-.2 4.500-1.300 6.500 0 2.500-.2 4 1V150h-31Z" fill="var(--ink-lit)" stroke="var(--ink-line)" strokeLinejoin="round" />
    <path d="M14.500 62c5.200-3.500 10.300 3.500 15.500 0s10.300 3.500 15.500 0v5c-5.200 3.500-10.300-3.500-15.500 0s-10.300-3.500-15.500 0ZM14.500 104c5.200-3.500 10.300 3.500 15.500 0s10.300 3.500 15.500 0v5c-5.200 3.500-10.300-3.500-15.500 0s-10.300-3.500-15.500 0Z" fill="var(--ink-line)" opacity="0.8" />
    <path d="M30 95.500c-5-3.400-7.800-6-7.800-9.500 0-4.800 6-6 7.800-1.700 1.800-4.300 7.800-3.100 7.800 1.700 0 3.500-2.800 6.100-7.800 9.500Z" fill="var(--ink-line)" opacity="0.8" />
    <path d="M14.500 52.500c2.500-2 4.500.5 7-.8s4 1.200 6.500.2 4.500-1.500 7-.2 4.500-1.300 6.500 0 2.500-.2 4 1V150h-31Z" fill={`url(#${id}-round)`} />
  </Tool>
);

const Rubber = ({ id }) => (
  <Tool id={id}>
    {/* cream, one corner worn round, a smudge of what it took away */}
    <path d="M13 24.500c0-7 4.500-12 12-13.600 8-1.700 16-.4 19.500 3.600 2 2.300 2.500 5 2.500 9V60H13Z" fill="#fff3e6" stroke="#8d5a5c" strokeLinejoin="round" />
    <path d="M37 11.800c3.300.4 6 1.300 7.500 2.700 2 2.300 2.500 5 2.500 9V60h-9.500c1.800-16 2-33-.5-48.200Z" fill="#eec7bd" />
    <path d="M17.500 42V25.500c0-5 3-8.300 7.700-9.600" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" />
    <path d="M24 14.800c4-1.700 9.500-2 14-.6-3.200 2.200-10 2.900-14 .6Z" fill="var(--ink)" opacity="0.3" />
    {/* its sleeve: dusk blue, a cream band, a heart */}
    <path d="M11.500 43.500c12 2.400 25 2.400 37 0V150h-37Z" fill="#6480b4" stroke="#2f406f" strokeLinejoin="round" />
    <path d="M11.500 53c12 2.400 25 2.400 37 0v22c-12 2.400-25 2.400-37 0Z" fill="#fff4e4" />
    <path d="M30 72.200c-5-3.300-7.600-5.700-7.600-9 0-4.600 5.800-5.800 7.600-1.600 1.800-4.200 7.600-3 7.600 1.600 0 3.300-2.600 5.700-7.600 9Z" fill="#d5304f" />
    <path d="M11.500 43.500c12 2.400 25 2.400 37 0V150h-37Z" fill={`url(#${id}-round)`} opacity="0.75" />
  </Tool>
);

const ALL = { ink: LovePen, pen: Brush, pencil: Pencil, marker: Marker, crayon: Crayon, eraser: Rubber };
/** One of them: `tool` as the strokes name it; `soft`: the love pen with the broad nib. */
export default function ToolArt({ tool, soft = false }) {
  const Art = ALL[tool] ?? LovePen;
  return <Art id={`ezt-${tool}${soft ? "s" : ""}`} soft={soft} />;
}

// ---------- the small things of the upper row, 40 × 40 ----------
const small = { viewBox: "0 0 40 40", "aria-hidden": true, className: "ez-thing__art" };
/** A drawing stencil: see-through lilac, a heart, a star and a ring cut out of it. */
export const StencilArt = () => (
  <svg {...small}>
    <defs><linearGradient id="ezs-a" x2="1" y2="1"><stop offset="0" stopColor="#e6d6fb" /><stop offset="0.55" stopColor="#c7a9ee" /><stop offset="1" stopColor="#a582d8" /></linearGradient></defs>
    <g transform="rotate(-9 20 20)" strokeLinejoin="round">
      <path d="M6.500 10.800h27a2.600 2.600 0 0 1 2.600 2.600v15.800a2.600 2.600 0 0 1-2.600 2.600h-27a2.600 2.600 0 0 1-2.600-2.600V13.400a2.600 2.600 0 0 1 2.600-2.600Z" fill="#5d3a8a" opacity="0.2" transform="translate(1 1.800)" />
      <path fillRule="evenodd" d="M6.500 9h27a2.600 2.600 0 0 1 2.600 2.600v15.800a2.600 2.600 0 0 1-2.600 2.600h-27a2.600 2.600 0 0 1-2.600-2.600V11.600A2.600 2.600 0 0 1 6.500 9Zm7 15.700c4.200-2.800 6.300-4.900 6.300-7.700 0-3.900-4.900-4.800-6.300-1.300-1.400-3.500-6.300-2.600-6.300 1.300 0 2.800 2.100 4.900 6.300 7.700ZM28 21.200a4.300 4.300 0 1 0 0-8.600 4.300 4.300 0 0 0 0 8.600ZM21.500 27h11.700v-2.200H21.500Z" fill="url(#ezs-a)" stroke="#6b479c" strokeWidth="1" />
      <path d="M6 11.200h22" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity="0.8" />
      <path d="M8 16.600c.4-1.600 1.800-2.400 3.300-1.900M24.600 15a4 4 0 0 1 2.600-1.900" fill="none" stroke="#4e2f7c" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" />
    </g>
  </svg>
);
/** An enamel pot tipping over: what fills a shape. It wears the colour in the hand. */
export const PotArt = () => (
  <svg {...small}>
    <defs><linearGradient id="ezp-a"><stop offset="0" stopColor="#fff" /><stop offset="0.45" stopColor="#fdf0df" /><stop offset="1" stopColor="#d9b6a6" /></linearGradient></defs>
    <path d="M6.300 16.500C3.200 18.600 2.400 24 3.200 31c.5 3.500 5 3.500 5.300.2.300-3.600-.7-8.200 2.500-11.200Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
    <path d="M4.900 23c-.2 2.500-.2 4.700.1 6.800" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity="0.65" />
    <g transform="rotate(-38 22 20)" strokeLinejoin="round">
      <path d="M11 11.500h22.500l-2 18.300c-.2 1.600-1.200 2.400-2.800 2.400H15.800c-1.600 0-2.600-.8-2.800-2.400Z" fill="url(#ezp-a)" stroke="#8d5a5c" strokeWidth="1" />
      <path d="M12.300 23.400h19.900l-.4 3.300H12.700Z" fill="#d5304f" />
      <ellipse cx="22.300" cy="11.500" rx="11.300" ry="3.500" fill="var(--ink)" stroke="#8d5a5c" strokeWidth="1" />
      <path d="M14.500 10.700c2.500-1.300 6-1.700 9-1.500" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity="0.65" />
      <path d="M11.300 13C7.500 21.500 14 27.500 21 26.500M33.200 13" fill="none" stroke="#6f6a80" strokeWidth="1.200" />
    </g>
  </svg>
);
/** A wooden stamp with a heart to hold it by. */
export const StampArt = () => (
  <svg {...small}>
    <defs><linearGradient id="ezw-a"><stop offset="0" stopColor="#f0c08a" /><stop offset="0.5" stopColor="#d99b5f" /><stop offset="1" stopColor="#a8683a" /></linearGradient></defs>
    <path d="M5.500 34.500h29" stroke="#7a2a3a" strokeWidth="2.200" strokeLinecap="round" opacity="0.18" />
    <path d="M17 17.500h6l1.600 8.500h-9.200Z" fill="url(#ezw-a)" stroke="#7a4524" strokeWidth="1" strokeLinejoin="round" />
    <path d="M20 19.200C12.700 14.800 9 11.300 9 7.300c0-5.700 7.900-7.100 11-2 3.100-5.100 11-3.700 11 2 0 4-3.700 7.500-11 11.900Z" fill="#d5304f" stroke="#8c1432" strokeWidth="1" strokeLinejoin="round" />
    <path d="M20 19.200c3.900-5.700 5.600-10.400 5-15.800 3 .2 6 1.600 6 3.900 0 4-3.700 7.500-11 11.900Z" fill="#9c1a35" opacity="0.5" />
    <path d="M11.700 8c0-2 1-3.200 2.800-3.500" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" opacity="0.8" />
    <path d="M8.500 25.500h23a2 2 0 0 1 2 2v3h-27v-3a2 2 0 0 1 2-2Z" fill="url(#ezw-a)" stroke="#7a4524" strokeWidth="1" strokeLinejoin="round" />
    <path d="M9 27.300h15" stroke="#ffe6c2" strokeWidth="1.100" strokeLinecap="round" />
    <path d="M7.500 30.500h25v3h-25Z" fill="var(--ink)" stroke="var(--ink-line)" strokeWidth="0.9" strokeLinejoin="round" />
  </svg>
);
/** Our papers, a few sheets of them. */
export const PapersArt = () => (
  <svg {...small}>
    <g strokeLinejoin="round" strokeWidth="0.9">
      <path d="M14.500 8.500 33 11l-3 22.500-18.500-2.500Z" fill="#cfe0f3" stroke="#51719a" />
      <path d="M10 8h19v23H10Z" fill="#ffd9d6" stroke="#a3495a" transform="rotate(1 20 20)" />
      <path d="m7.500 9.500 19-2.300 1.700 14.300-4.700 7.800-13.300 1.700Z" fill="#fffaf0" stroke="#8d5a5c" />
      <path d="m28.200 21.500-5.300.7.600 7.100Z" fill="#ecd5bd" stroke="#8d5a5c" />
      <path d="m11 14.200 12-1.500M11.500 18.200l12-1.500M12 22.200l7-.9" stroke="#e3a9a4" strokeWidth="1.200" strokeLinecap="round" />
    </g>
  </svg>
);
/** The paint box, open: what holds every paint, and the mixing. */
export const PaintboxArt = () => (
  <svg {...small}>
    <path d="M6 20.500 9 6.800C9.300 5.600 10 5 11.300 5h17.400c1.300 0 2 .6 2.300 1.800l3 13.700Z" fill="#fff4e4" stroke="#7a2438" strokeWidth="1.100" strokeLinejoin="round" />
    <path d="M12 8h7l-.7 4.200h-7.100ZM21.200 8h7l.9 4.200h-7.200ZM10.700 14.200h7.200l-.7 4.200H9.900ZM22.200 14.200h7.200l1 4.200h-7.500Z" fill="#f3dcc9" stroke="#cfa38f" strokeWidth="0.700" strokeLinejoin="round" />
    <path d="M4.500 20.500h31V31a3 3 0 0 1-3 3h-25a3 3 0 0 1-3-3Z" fill="#c2243f" stroke="#7a1228" strokeWidth="1.100" strokeLinejoin="round" />
    <path d="M7.200 22.700h25.600v7.600H7.200Z" fill="#fff4e4" stroke="#7a1228" strokeWidth="0.700" />
    <g stroke="#46152a" strokeOpacity="0.35" strokeWidth="0.600">
      <rect x="8.400" y="23.900" width="4.200" height="5.200" rx="1.200" fill="#f0649a" /><rect x="13.200" y="23.900" width="4.200" height="5.200" rx="1.200" fill="#f7c63e" /><rect x="18" y="23.900" width="4.200" height="5.200" rx="1.200" fill="#4cb87c" /><rect x="22.800" y="23.900" width="4.200" height="5.200" rx="1.200" fill="#4fa3ea" /><rect x="27.600" y="23.900" width="4.200" height="5.200" rx="1.200" fill="#8a63d2" />
    </g>
  </svg>
);
