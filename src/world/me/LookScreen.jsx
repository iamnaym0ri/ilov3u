// "how it looks": light or dark, the app icon, and how lively everything is (round 8). All of it is this phone's own;
// how the page of the two of them looks is theirs together, on the page itself.
import { useEffect, useState } from "react";
import { APP_ICONS, appIconState, haptic } from "../../lib/native.js";
import { chosenScheme, setScheme } from "../../lib/scheme.js";
import { setTouches, touchesOn } from "../../lib/touches.js";
import { usePlayful } from "../../shared/play/PlayfulWorld.jsx";
import { usePageScheme } from "../../shrine/stage/useScene.js";
import { Painted } from "../play/games/_solo/paint.jsx";
import { LOOK, LittlePage } from "./drawn/looks.jsx";
import { Group, GroupTitle, Row, Screen, SwitchRow } from "./parts.jsx";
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

/** This page in small, by day or by night (drawn/looks.jsx). */
const Page = ({ dark = false, className }) => (
  <span className={className}>
    <Painted id={`set:look:${dark}`} box={LOOK} width={92}>
      <LittlePage dark={dark} />
    </Painted>
  </span>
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
      <GroupTitle>light or dark</GroupTitle>
      <div className="app-card set-looks" role="radiogroup" aria-label="light or dark">
        {["light", "dark", "system"].map((key) => (
          <button key={key} type="button" role="radio" aria-checked={choice === key} className="set-look" onClick={() => pick(key)}>
            <span className="set-look__page">
              <Page dark={key === "dark"} />
              {key === "system" && <Page dark className="set-look__half" />}
            </span>
            <span className="set-look__name">
              <i />
              {SCHEME_NAMES[key]}
            </span>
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
  const lit = usePageScheme() === "dark"; // (the lamp goes on as it gets dark)
  return (
    <Screen title="how it looks" subtitle="on this phone, for your eyes" artData={{ lit }}>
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
