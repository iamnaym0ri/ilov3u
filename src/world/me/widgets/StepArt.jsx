// The three small pictures of "how to add them": the same drawn phone in each, held at the bottom by the picture's edge.
const PINK = "#f6b9bd", LILAC = "#cfb8f0", BUTTER = "#f9dc93", BLUE = "#bcd3ee", MINT = "#bfe0b8", RED = "#cf2f4b", LINE = "#6b3a48";
const HEART = "M0 4.600C-5.3 1.1-6.7-2.2-5.4-4.4-4-6.6-1.1-6 0-3.8 1.1-6 4-6.6 5.4-4.4 6.7-2.2 5.3 1.1 0 4.600Z";

const Phone = ({ children }) => (
  <>
    <path d="M22 96V22a12 12 0 0 1 12-12h52a12 12 0 0 1 12 12v74" fill="#fffaf5" stroke={LINE} strokeWidth="2.2" />
    <path d="M52 16.500h16" stroke={LINE} strokeWidth="3.4" strokeLinecap="round" />
    {children}
  </>
);
const App = ({ x, y, tone }) => <rect x={x} y={y} width="13" height="13" rx="4" fill={tone} />;
/** A finger from below, its tip on (x, y). */
const Finger = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-6.5 4a6.5 6.5 0 0 1 13 0V40h-13Z" fill="#fbd3bd" stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
    <path d="M-3.2 4.200a3.2 3.2 0 0 1 6.4 0v2.600h-6.400Z" fill="#fff0e6" />
  </g>
);

const STEPS = [
  // touch and hold an empty spot
  <Phone key="1">
    <App x={30} y={27} tone={PINK} /><App x={46.5} y={27} tone={LILAC} /><App x={63} y={27} tone={BUTTER} />
    <App x={30} y={43.5} tone={BLUE} />
    <circle cx="70" cy="60" r="13" fill={RED} opacity=".12" /><circle cx="70" cy="60" r="8.5" fill={RED} opacity=".18" />
    <Finger x={70} y={57} />
  </Phone>,
  // edit, add widget
  <Phone key="2">
    <rect x="29" y="23" width="24" height="12" rx="6" fill={RED} />
    <path d="M35 29h12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="29" y="39" width="54" height="30" rx="7" fill="#fff" stroke="#e3b9b4" strokeWidth="1.4" />
    <path d="M37 47.500v7M33.5 51h7" stroke={RED} strokeWidth="2.2" strokeLinecap="round" /><path d="M46 51h26" stroke={LINE} strokeWidth="2.4" strokeLinecap="round" />
    <path d="M36 61h30" stroke="#dcc4c4" strokeWidth="2.4" strokeLinecap="round" />
    <Finger x={62} y={54} />
  </Phone>,
  // look for ilov3u, take one
  <Phone key="3">
    <rect x="29" y="23" width="62" height="12" rx="6" fill="#f6e3dc" />
    <g fill="none" stroke={LINE} strokeWidth="1.8" strokeLinecap="round"><circle cx="35.5" cy="28.6" r="2.6" /><path d="M37.5 30.600l1.8 1.8" /></g>
    <path d="M44 29h20" stroke={LINE} strokeWidth="2.4" strokeLinecap="round" />
    <rect x="34" y="41" width="52" height="40" rx="10" fill="#fff" stroke="#eab6b8" strokeWidth="1.6" />
    <rect x="39" y="46" width="19.5" height="14" rx="4.5" fill="#ffd3da" /><rect x="61.5" y="46" width="19.5" height="14" rx="4.5" fill="#fde3cf" />
    <rect x="39" y="63" width="19.5" height="14" rx="4.5" fill="#dcdffa" /><rect x="61.5" y="63" width="19.5" height="14" rx="4.5" fill={MINT} />
    <path d={HEART} transform="translate(48.750 53.6) scale(.8)" fill={RED} /><path d={HEART} transform="translate(71.250 53.6) scale(.8)" fill="#ee8a4a" />
    <path d={HEART} transform="translate(48.750 70.6) scale(.8)" fill="#5d6bd8" /><path d={HEART} transform="translate(71.250 70.6) scale(.8)" fill="#5f9d5a" />
  </Phone>,
];

export const StepArt = ({ step }) => (
  <svg className="wg-step__art" viewBox="0 0 120 96" aria-hidden="true">
    {STEPS[step]}
  </svg>
);
