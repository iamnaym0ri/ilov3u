import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useLock } from "../../lib/session.js";
import { usePrefs } from "../../lib/prefs.js";
import { useSurprises } from "../../lib/surprises.js";
import { APP_ICONS, appIconState, isNativeApp } from "../../lib/native.js";
import { usePlayful } from "../../shared/play/PlayfulWorld.jsx";
import { Credits } from "../../shared/WorldPrimitives.jsx";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { StickerBook } from "../play/Stickers.jsx";
import { usePlayState } from "../play/playState.js";
import MeetCard from "./MeetCard.jsx";
import DrawerCard from "./DrawerCard.jsx";
import { companionLabel } from "./CharacterScreen.jsx";
import { COMPANIONS_ON } from "../../../shared/companions.js";
import { Group, Row, Screen, SwitchRow } from "./parts.jsx";
import UsHome from "./us/UsHome.jsx";
import { AccountGroup } from "./AccountScreens.jsx";
import { useLiveOrPoll } from "../../lib/appLive.js";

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

function LockSheet({ open, onClose }) {
  const lock = useLock();
  const navigate = useNavigate();
  return (
    <EditSheet
      open={open}
      title="sign out?"
      onClose={onClose}
      saveLabel="Sign out"
      onSave={() => lock.mutateAsync().then(() => navigate("/"))}
    >
      <p className="me-sheet-text">
        {isNativeApp()
          ? "you’ll be signed out on this phone until you sign in again."
          : "you’ll be signed out on this device until you sign in again."}
      </p>
    </EditSheet>
  );
}

/** This person's settings, grouped like the iPhone's own, in lilac. The same for both of them. */
function MySettings() {
  const prefs = usePrefs();
  const surprises = useSurprises();
  const { paused, reduced, toggle } = usePlayful();
  const icon = useIconName();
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
        <Row to="/world/me/widgets" icon="widgets" tone="sky" label="home screen widgets" />
        <Row to="/world/me/stats" icon="sparkle" tone="peach" label="our stats" detail="this week · all time" />
      </Group>

      <Group title="your things">
        <Row to="/world/letters" icon="letter" tone="pink" label="letters & your birthday gift" />
        <Row to="/world/memories" icon="photo" tone="peach" label="our memories" />
        <Row onClick={() => setSheet("stickers")} icon="sticker" tone="mint" label="our sticker book" detail={stickers ? String(stickers) : ""} />
      </Group>

      <AccountGroup />

      <Group>
        <Row onClick={() => setCredits(true)} icon="palette" tone="peach" label="art & credits" more />
        <Row onClick={() => setSheet("lock")} icon="lock" tone="plum" label="sign out" danger />
      </Group>

      <footer className="me-foot">
        <span className="me-foot__line">a little world, entirely yours.</span>
        <span>made with love ♡ · {VERSION}</span>
      </footer>

      <LockSheet open={sheet === "lock"} onClose={() => setSheet(null)} />
      <StickerBook open={sheet === "stickers"} onClose={() => setSheet(null)} state={play.data} />
      {credits && <Credits onClose={() => setCredits(false)} />}
    </>
  );
}

/** The settings that used to sit under the profile card (us-profile v2 moved them behind one row). */
export function SettingsHome() {
  return (
    <Screen title="settings" subtitle="notifications, privacy, theme, plus">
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
