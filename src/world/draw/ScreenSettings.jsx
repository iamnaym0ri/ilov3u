// Settings: "drawings on my screen" (request 503): the switch, the two screenshots the partner may draw
// over, and the wallpaper Shortcut with its one-minute guide.
import { useRef, useState } from "react";
import { useNames } from "../../lib/account.js";
import { useDrawnPrefs, useGiveScreen, useScreens, useSetDrawnPrefs } from "../../lib/drawnScreens.js";
import { haptic } from "../../lib/native.js";
import { useLocation } from "react-router";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { Group, Note, Row, Screen as UsScreen, SwitchRow } from "../me/parts.jsx";
import PhoneScreen from "./PhoneScreen.jsx";
import "../me/MeSection.css";
import "./screen.css";

/** Settings' own page (/world/me/drawings), or pushed from the sketchbook (/world/play?drawings=1): back goes there. */
function Screen(props) {
  const inPlay = useLocation().pathname.startsWith("/world/play");
  const back = useAppBack("/world/play");
  if (!inPlay) return <UsScreen {...props} />;
  return (
    <div className="app-screen me-screen">
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={back}>
          play
        </button>
        <h1 className="app-section__title" data-short={props.short}>{props.title}</h1>
        {props.subtitle && <p className="app-section__subtitle">{props.subtitle}</p>}
      </header>
      <div className="app-section__body">{props.children}</div>
    </div>
  );
}

const GUIDE = [
  "lock screen: touch and hold it, tap +, choose Photos and one plain photo (not a shuffle), and set it as a pair. iOS can only change a wallpaper made this way.",
  "open Apple’s Shortcuts app, tap Automation, then +, then App. choose an app or two you open often, “Is Opened”, and “Run Immediately”.",
  "add the ilov3u action “Our newest drawing on my wallpaper”.",
  "under it add “Set Wallpaper Photo”. give it the picture from the step before, choose Lock Screen, Home Screen or both, and turn “Show Preview” off (and “Crop to Subject”).",
  "press play once. iOS asks once whether it may, say Always Allow.",
];

function ScreenCard({ which, screen, onFile, onRemove, busy }) {
  const input = useRef(null);
  return (
    <div className="give-screen">
      <button type="button" className="give-screen__phone" disabled={busy} aria-label={screen ? `change your ${which} screen picture` : `add your ${which} screen picture`} onClick={() => input.current?.click()}>
        <PhoneScreen which={which} picture={screen?.url} />
        {!screen && <span className="give-screen__add">add yours</span>}
      </button>
      <p>{which} screen</p>
      {screen && (
        <button type="button" className="give-screen__off" disabled={busy} onClick={onRemove}>
          take it back
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </div>
  );
}

export default function ScreenSettings() {
  const { partner } = useNames();
  const prefs = useDrawnPrefs();
  const setPrefs = useSetDrawnPrefs();
  const screens = useScreens();
  const give = useGiveScreen();
  const [message, setMessage] = useState(null);
  const wallpaper = useRef(null);
  const state = prefs.data;
  const name = partner === "your partner" ? "your person" : partner;
  const run = (promise, words) =>
    promise.then(
      () => {
        haptic("success");
        setMessage(words);
      },
      (error) => setMessage(error?.message || "that didn’t work, try again?"),
    );

  if (state && !state.available)
    return (
      <Screen title="drawings on my screen" short="drawings">
        <Note>this lives in the newest ilov3u app on your iPhone ♡</Note>
      </Screen>
    );
  return (
    <Screen title="drawings on my screen" short="drawings" subtitle={`${name} can draw on your lock or home screen, and it lands right on it.`}>
      <Group note={`over whatever page you’re on in ilov3u${state?.lock ? ", and on your lock screen," : ""} until you wipe it off. your quiet hours count. off, they simply wait in our chat.`}>
        <SwitchRow icon="brush" tone="pink" label={`let ${name}’s drawings land here`} hint={state?.on ? "on ♡" : "off"} checked={Boolean(state?.on)} disabled={!state || setPrefs.isPending} onChange={(on) => run(setPrefs.mutateAsync({ on }), null)} />
      </Group>
      {state?.on && state.lock && !state.live && <Note>Live Activities are off for ilov3u in your iPhone’s Settings, so nothing can stay on the lock screen.</Note>}

      <h2 className="give-screens__title">what they draw on</h2>
      <div className="give-screens">
        {["lock", "home"].map((which) => (
          <ScreenCard
            key={which}
            which={which}
            screen={screens.data?.mine[which]}
            busy={give.isPending}
            onFile={(file) => run(give.mutateAsync({ which, file }), `${name} can draw on your real one now ♡`)}
            onRemove={() => run(give.mutateAsync({ which, file: null }), "taken back, on both phones")}
          />
        ))}
      </div>
      <Note>{give.isPending ? "one moment…" : message}</Note>
      <p className="me-group__note give-screens__note">{`a screenshot of each, if you like. they’re locked before they leave your phone, and only ${name} sees them. for the widget without paper, take the home one on an empty page.`}</p>

      {state?.wallpapers && <Group title="on my real wallpaper" note="iOS lets no app change a wallpaper, but Apple’s own Shortcuts app can. your photo stays on this phone.">
        <Row icon="photo" tone="lilac" label={state?.wallpaper ? "change my wallpaper photo" : "choose my wallpaper photo"} detail={state?.wallpaper ? "chosen ♡" : null} onClick={() => wallpaper.current?.click()} />
        {state?.wallpaper && <Row icon="photo" tone="plum" label="forget that photo" onClick={() => run(setPrefs.mutateAsync({ wallpaper: null }), "forgotten")} />}
      </Group>}
      <input
        ref={wallpaper}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const [file] = event.target.files;
          event.target.value = "";
          if (file) run(setPrefs.mutateAsync({ wallpaper: file }), "chosen ♡ now the steps below");
        }}
      />
      {state?.wallpapers && state.wallpaper && (
        <ol className="give-guide">
          {GUIDE.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
    </Screen>
  );
}
