// The chat header's lab (#270; development and flow builds only, like the companion and game labs):
// the real header view at 375 pt with sample data, so the flow can photograph a short and a very long
// name, streak 0 and 128, each presence, large text and a chosen look, in light and dark
// (?scheme=dark). ?tip=1 draws each streak's bubble open (#277). The photo is a drawn sample, never a real one.
import { useLocation } from "react-router";
import { ChatHeaderView } from "./header.jsx";
import "./theme/index.js";
import "./Chat.css";
import "./HeaderLab.css";

const SAMPLE_PHOTO =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7c9dc"/><stop offset="1" stop-color="#fbd6c4"/></linearGradient></defs><rect width="80" height="80" fill="url(#g)"/><circle cx="40" cy="32" r="14" fill="#fff8fb"/><path d="M14 80c3-17 14-25 26-25s23 8 26 25Z" fill="#fff8fb"/></svg>',
  );

const LONG = "Bartholomew-Maximilian Featherstonehaugh";

export const HEADER_SAMPLES = [
  { label: "short name · streak 0 · no photo", name: "Sam", streak: 0, state: "active", picture: null },
  { label: "short name · streak 128", name: "Sam", streak: 128, state: "typing", picture: SAMPLE_PHOTO },
  { label: "very long name · streak 128", name: LONG, streak: 128, state: "sleep", picture: SAMPLE_PHOTO },
  { label: "very long name · streak 0", name: LONG, streak: 0, state: "inactive", picture: null },
  { label: "very long name · streak 128 · large text", name: LONG, streak: 128, state: "active", picture: SAMPLE_PHOTO, large: true },
  { label: "a chosen look (denim & stitches) · streak 7", name: "Sam", streak: 7, state: "active", picture: SAMPLE_PHOTO, theme: "denim" },
];

export default function HeaderLab() {
  const noop = () => {};
  // A new link to the lab keeps it mounted: the bubbles follow ?tip from the router, each frame anew.
  const tip = new URLSearchParams(useLocation().search).has("tip");
  return (
    <div className="header-lab">
      {HEADER_SAMPLES.map(({ label, theme = "lilac", large, ...props }) => (
        <figure key={`${label}|${tip}`} className="header-lab__frame" data-large={large || undefined}>
          <figcaption>{label}</figcaption>
          <div className="chat-themed header-lab__chat" data-theme={theme}>
            <ChatHeaderView {...props} app onOpenUs={noop} onOpenDesign={noop} onOpenE2E={noop} streakTipOpen={tip} />
          </div>
        </figure>
      ))}
    </div>
  );
}
