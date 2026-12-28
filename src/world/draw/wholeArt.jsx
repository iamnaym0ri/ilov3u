// The pictures on the phone while the whole screen is switched on (WholeScreen.jsx): our own hand, one ink line. 200 wide, laid
// over the glass; the switch's fills it.
const LINE = { fill: "none", stroke: "#46152a", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };
const HEART = "M0 9C-9 3-12-2-10.5-6.5-9-11-3-11 0-6 3-11 9-11 10.5-6.5 12-2 9 3 0 9Z";

/** The helper: a round little one with a brush, hanging a drawing up. */
export const HelperArt = () => (
  <svg viewBox="0 0 200 200" className="whole-art" aria-hidden="true">
    <ellipse cx="100" cy="180" rx="50" ry="6" fill="#2a121c" opacity=".2" />
    <path d="M66 172c-2 6 1 9 8 9s10-3 9-9M117 172c-1 6 2 9 9 9s10-3 8-9" {...LINE} style={{ fill: "#f39a94" }} />
    <path d="M100 74c33 0 50 21 50 52 0 34-18 49-50 49s-50-15-50-49c0-31 17-52 50-52Z" {...LINE} style={{ fill: "#ffd9d3" }} />
    <path d="M100 74c-2-9 1-15 8-18" {...LINE} />
    <path d={HEART} transform="translate(114 50) scale(.78) rotate(14)" {...LINE} style={{ fill: "#e2435f" }} />
    <circle cx="82" cy="118" r="4" fill="#46152a" /><circle cx="118" cy="118" r="4" fill="#46152a" />
    <path d="M92 126c4 6 12 6 16 0" {...LINE} />
    <ellipse cx="71" cy="129" rx="7" ry="4.5" fill="#f08a92" opacity=".7" /><ellipse cx="129" cy="129" rx="7" ry="4.5" fill="#f08a92" opacity=".7" />
    <g transform="translate(152 84) rotate(12)">
      <rect x="-19" y="-28" width="38" height="56" rx="8" {...LINE} style={{ fill: "#fffaf4" }} />
      <path d={HEART} transform="translate(0 2) scale(.9)" {...LINE} style={{ fill: "#f7c63e" }} />
    </g>
    <path d="M147 136c8-3 11-10 10-19" {...LINE} />
    <path d="M53 136c-9-1-14-8-14-17" {...LINE} />
    <path d="M43 122 28 86" {...LINE} style={{ stroke: "#a66c4c", strokeWidth: 6 }} />
    <path d="M23 88c-5-9-4-17 0-24 6 5 11 12 10 20-3 4-6 5-10 4Z" {...LINE} style={{ fill: "#e2435f" }} />
  </svg>
);

/** iOS's own question, as a little card. */
export const QuestionArt = () => (
  <svg viewBox="0 0 200 200" className="whole-art whole-art--wide" aria-hidden="true">
    <rect x="22" y="30" width="156" height="140" rx="26" fill="#2a121c" opacity=".18" transform="translate(3 6)" />
    <rect x="22" y="30" width="156" height="140" rx="26" fill="#fffaf4" />
    <path d={HEART} transform="translate(100 64) scale(1.5)" {...LINE} style={{ fill: "#ffb9bd", strokeWidth: 2 }} />
    <path d="M62 93c12-2 24 1 38 0s26 1 38-1M76 106c16 1 32-1 48 0" {...LINE} style={{ stroke: "#d9bdb5", strokeWidth: 5 }} />
    <rect x="98" y="122" width="66" height="32" rx="16" fill="#c32344" />
    <text x="131" y="143" textAnchor="middle" fill="#fffaf4">allow</text>
    <path d="M46 138c10 1 24-1 36 0" {...LINE} style={{ stroke: "#d9bdb5", strokeWidth: 5 }} />
    <path d="M150 176c-3-8-7-14-10-21M140 155l-1 9M140 155l8 5" {...LINE} />
  </svg>
);

/** Shortcuts' screen for ours: the round arrow beside the trigger, and what's under it. */
export const SwitchArt = () => (
  <svg viewBox="0 0 200 433" preserveAspectRatio="xMidYMid slice" className="whole-art whole-art--all" aria-hidden="true">
    <rect width="200" height="433" fill="#fff6ef" />
    <path d="M60 62c26-2 54 2 80 0" {...LINE} style={{ stroke: "#d9bdb5", strokeWidth: 7 }} />
    <rect x="14" y="96" width="172" height="62" rx="19" fill="#ffe3df" />
    <rect x="25" y="108" width="38" height="38" rx="11" fill="#e2435f" />
    <path d="M44 116c-6 0-9 4-9 9v5l-3 5h24l-3-5v-5c0-5-3-9-9-9ZM41 139c1 2 5 2 6 0" {...LINE} style={{ stroke: "#fffaf4", strokeWidth: 2.4 }} />
    <path d="M75 120c16-1 32 1 46 0M75 134c10 1 20-1 30 0" {...LINE} style={{ stroke: "#c99c97", strokeWidth: 5 }} />
    <circle cx="156" cy="127" r="15" fill="#fffaf4" />
    <path d="M163 122a8.5 8.5 0 1 0 1 8M164 115v8h-8" {...LINE} style={{ strokeWidth: 2.6 }} />
    <path className="whole-art__ring" d="M156 104c16-1 25 9 25 23s-10 25-26 24-24-11-23-25 11-23 28-21" {...LINE} style={{ stroke: "#c32344" }} />
    <path d="M155 160c2 14-3 24-16 32M139 192l3-10M139 192l10-1" {...LINE} style={{ stroke: "#c32344" }} />
    <rect x="22" y="202" width="156" height="54" rx="20" fill="#2a121c" opacity=".12" transform="translate(2 4)" />
    <rect x="22" y="202" width="156" height="54" rx="20" fill="#fffefc" />
    <text x="34" y="234" style={{ fontSize: 14.5 }}>Automation</text>
    <rect x="131" y="217" width="38" height="24" rx="12" fill="#4cb87c" /><circle cx="157" cy="229" r="9.5" fill="#fffefc" />
    <path d="M40 292c40-2 82 2 120 0M40 312c30 2 56-1 82 0" {...LINE} style={{ stroke: "#f1ddd3", strokeWidth: 7 }} />
  </svg>
);
