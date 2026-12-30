// "how it looks": light or dark, the app icon, and how lively everything is (round 8). All of it is this phone's own;
// how the page of the two of them looks is theirs together, on the page itself.
import { useEffect, useState } from "react";
import { APP_ICONS, appIconState, haptic } from "../../lib/native.js";
import { chosenScheme, setScheme } from "../../lib/scheme.js";
import { setTouches, touchesOn } from "../../lib/touches.js";
import { usePlayful } from "../../shared/play/PlayfulWorld.jsx";
import { Group, Row, Screen, SwitchRow } from "./parts.jsx";
import "./settings.css";

/** As settings' first page says it. */
export const SCHEME_NAMES = Object.freeze({ light: "light", dark: "dark", system: "like my phone" });

function useIconName() {
  const [name, setName] = useState(null);
  useEffect(() => {
    let live = true;
    appIconState()
      .then((state) => live && state.available && setName(APP_ICONS.find((icon) => icon.name === (state.current ?? null))?.label ?? null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return name;
}

/** A page of the app in small, in its light or its dark colours whichever of them the phone wears now. */
const Page = ({ dark, className }) => (
  <svg className={className} viewBox="0 0 76 116" aria-hidden="true" focusable="false" data-dark={dark || undefined}>
    <rect width="76" height="116" className="set-page__ground" />
    <rect x="10" y="15" width="30" height="6" rx="3" className="set-page__ink" />
    <rect x="8" y="30" width="60" height="28" rx="8" className="set-page__card" />
    <path d="M38 51.5c-5.6-3.6-8.2-6.4-7.7-9.7.4-2.600 3.100-3.600 5.200-2.400 1.100.6 1.900 1.500 2.500 2.500.6-1 1.400-1.900 2.500-2.500 2.100-1.200 4.800-.2 5.200 2.400.5 3.300-2.100 6.100-7.700 9.700Z" className="set-page__heart" />
    <rect x="8" y="64" width="60" height="26" rx="8" className="set-page__card" />
    <path d="M16 73h26M16 81h38" className="set-page__line" />
    <path d="M20 105h.01M38 105h.01M56 105h.01" className="set-page__dots" />
  </svg>
);

function LightOrDark() {
  const [choice, setChoice] = useState(() => chosenScheme());
  const pick = (next) => {
    if (next === choice) return;
    haptic("selection");
    setChoice(setScheme(next));
  };
  return (
    <section className="me-group" aria-label="light or dark">
      <h2 className="app-group-title">light or dark</h2>
      <div className="app-card set-looks" role="radiogroup" aria-label="light or dark">
        {["light", "dark", "system"].map((key) => (
          <button key={key} type="button" role="radio" aria-checked={choice === key} className="set-look" onClick={() => pick(key)}>
            <span className="set-look__page">
              <Page dark={key === "dark"} />
              {key === "system" && <Page dark className="set-look__half" />}
            </span>
            <span className="set-look__name">{SCHEME_NAMES[key]}</span>
          </button>
        ))}
      </div>
      <p className="me-group__note">only on this phone. your shrines and your chat keep the colours you gave them.</p>
    </section>
  );
}

export default function LookScreen() {
  const { paused, reduced, toggle } = usePlayful();
  const icon = useIconName();
  const [taps, setTaps] = useState(touchesOn);
  return (
    <Screen title="how it looks">
      <LightOrDark />
      <Group note={reduced ? "your iPhone has “reduce motion” on, so everything here rests too." : "off: nothing drifts, sways or blinks by itself. what you tap still answers."}>
        <Row to="/world/me/icon" icon="icon" tone="lilac" label="app icon" detail={icon ?? ""} />
        <SwitchRow icon="sparkle" tone="butter" label="little animations" checked={!paused && !reduced} disabled={reduced} onChange={() => toggle()} />
      </Group>
      <Group note="the small tap you feel when you press something. a thumb kiss always buzzes.">
        <SwitchRow icon="pulse" tone="pink" label="little taps" checked={taps} onChange={(on) => (setTaps(setTouches(on)), on && haptic("light"))} />
      </Group>
      <Group note="how the page of you two looks belongs to both of you: its title and the little scene behind it.">
        <Row to="/world/me?open=looks" icon="view" tone="sky" label="our page’s look" />
      </Group>
    </Screen>
  );
}
