import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { usePrefs } from "../../lib/prefs.js";
import { useSurprises } from "../../lib/surprises.js";
import { APP_ICONS, appIconState } from "../../lib/native.js";
import { usePlayful } from "../../shared/play/PlayfulWorld.jsx";
import { Credits } from "../../shared/WorldPrimitives.jsx";
import { StickerBook } from "../play/Stickers.jsx";
import { usePlayState } from "../play/playState.js";
import MeetCard from "./MeetCard.jsx";
import DrawerCard from "./DrawerCard.jsx";
import { companionLabel } from "./CharacterScreen.jsx";
import { COMPANIONS_ON } from "../../../shared/companions.js";
import { Group, Row, Screen, SwitchRow } from "./parts.jsx";
import UsHome from "./us/UsHome.jsx";
import { AccountGroup, PageRows } from "./AccountScreens.jsx";
import SignOutSheet from "./SignOutSheet.jsx";
import { useLiveOrPoll } from "../../lib/appLive.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { RoomRow } from "../plus/room.jsx";
import { askHow } from "../../shared/music/how.js";
import { useListens } from "../../shared/music/listen.js";
import { SERVICE_NAMES } from "../../shared/music/ways.js";

/* global __APP_BUNDLE_VERSION__ */
const VERSION = typeof __APP_BUNDLE_VERSION__ === "string" ? __APP_BUNDLE_VERSION__ : "dev";

// Old settings links (/world/settings#surprises, now /world/me#surprises) open their screen. Only
// screens that exist (phase 6c: the public page, sharing and faves anchors went with their rows).
const ANCHORS = {
  surprises: "notifications",
  "app-icon": "icon",
  widget: "widgets",
};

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

const NOTIFY_DETAIL = { on: "on", off: "off", denied: "off", checking: "", unavailable: "" };

/** This person's settings, grouped like the iPhone's own, in lilac. The same for both of them. */
function MySettings() {
  const prefs = usePrefs();
  const surprises = useSurprises();
  const { paused, reduced, toggle } = usePlayful();
  const icon = useIconName();
  const listens = useListens();
  const [sheet, setSheet] = useState(null);
  const [credits, setCredits] = useState(false);
  const companion = prefs.data ? companionLabel(prefs.data.companion) : "";
  // The sticker book the two of them share (games and the little drawer give them out): it lives here
  // since play's header lost its button.
  const play = usePlayState();
  const stickers = play.data?.collected?.length ?? 0;

  return (
    <>
      <Group title="your app">
        {PLUS_ON && <Row to="/world/me/plus" icon="sparkle" tone="butter" label="ilov3u plus" />}
        {LIMITS_ON && PLUS_ON && <RoomRow />}
        <Row to="/world/me/icon" icon="icon" tone="lilac" label="app icon" detail={icon ?? ""} />
        {COMPANIONS_ON && <Row to="/world/me/companion" icon="friend" tone="mint" label="your companion" detail={companion} />}
        <Row to="/world/me/notifications" icon="bell" tone="pink" label="notifications" detail={NOTIFY_DETAIL[surprises.state] ?? ""} />
        <SwitchRow
          icon="sparkle"
          tone="butter"
          label="little animations"
          hint={reduced ? "your iPhone has reduce motion on" : paused ? "everything’s resting" : "the ribbon and little things drift about"}
          checked={!paused && !reduced}
          disabled={reduced}
          onChange={() => toggle()}
        />
        <Row onClick={() => askHow()} icon="music" tone="lilac" label="how you listen" detail={SERVICE_NAMES[listens] ?? ""} more />
        <Row to="/world/me/widgets" icon="widgets" tone="sky" label="home screen widgets" />
        <Row to="/world/me/drawings" icon="brush" tone="pink" label="drawings on my phone" />
        <Row to="/world/me/stats" icon="chart" tone="peach" label="our stats" detail="this week · all time" />
      </Group>

      <Group title="your things">
        <Row to="/world/letters" icon="letter" tone="pink" label="letters & your birthday gift" />
        <Row to="/world/memories" icon="photo" tone="peach" label="our memories" />
        <Row onClick={() => setSheet("stickers")} icon="sticker" tone="mint" label="our sticker book" detail={stickers ? String(stickers) : ""} />
      </Group>

      <AccountGroup />

      <Group>
        <Row onClick={() => setCredits(true)} icon="palette" tone="peach" label="art & credits" more />
        <Row onClick={() => setSheet("lock")} icon="door" tone="plum" label="sign out" danger />
      </Group>

      <footer className="me-foot">
        <span className="me-foot__line">a little world, entirely yours.</span>
        <span>made with love ♡ · {VERSION}</span>
      </footer>

      <SignOutSheet open={sheet === "lock"} onClose={() => setSheet(null)} />
      <StickerBook open={sheet === "stickers"} onClose={() => setSheet(null)} state={play.data} />
      {credits && <Credits onClose={() => setCredits(false)} />}
    </>
  );
}

/** The settings that used to sit under the profile card (us-profile v2 moved them behind one row). */
export function SettingsHome() {
  return (
    <Screen title="settings" subtitle={PLUS_ON ? "notifications, privacy, theme, plus" : "notifications, privacy, theme"}>
      <DrawerCard />
      <MySettings />
    </Screen>
  );
}

/** Until we meet (the countdown and distance), behind the Us tab's "next hug" ticket. */
export function MeetScreen() {
  useLiveOrPoll();
  return (
    <Screen title="next hug" subtitle="it counts down on both your phones">
      <MeetCard />
      {/* lists/100 B (LEGAL-IN-APP.md section 3): distance, explained in the policy's section 5. */}
      <PageRows links={[{ name: "privacy", section: 5, label: "how distance works" }]} />
    </Screen>
  );
}

export default function MeHome() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const screen = ANCHORS[location.hash.slice(1)];
    if (screen) navigate(`/world/me/${screen}`, { replace: true });
  }, [location.hash, navigate]);

  return <UsHome />;
}
