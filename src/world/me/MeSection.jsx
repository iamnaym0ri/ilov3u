import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useSearchParams } from "react-router";
import MeHome, { SettingsHome } from "./MeHome.jsx";
import CharacterScreen from "./CharacterScreen.jsx";
import { IconScreen, NotificationsScreen } from "./SettingsScreens.jsx";
import LookScreen from "./LookScreen.jsx";
import PrivacyScreen from "./PrivacyScreen.jsx";
import { WidgetsScreen } from "./WidgetsScreen.jsx";
import ScreenSettings from "../draw/ScreenSettings.jsx";
import StatsScreen from "./StatsScreen.jsx";
import { BlockedScreen, DataScreen, DeleteScreen, DevicesScreen, LegalScreen, RecoveryScreen, ReportScreen, SafetyScreen, SpaceScreen, YouScreen } from "./AccountScreens.jsx";
import { COMPANIONS_ON } from "../../../shared/companions.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import PlusSettings from "../plus/PlusPage.jsx";
import "./MeSection.css";

// lists/83: the settings page for plus, only while it is offered (off, the build leaves it out).
const PlusPage = PLUS_ON ? PlusSettings : null;
// Making room for photos and videos: only while there's a limit.
const RoomPage = LIMITS_ON && PLUS_ON ? lazy(() => import("../plus/RoomPage.jsx")) : null;
const SheetLab = import.meta.env.DEV ? lazy(() => import("./SheetLab.jsx")) : null;
const KeysLab = import.meta.env.DEV ? lazy(() => import("./KeysLab.jsx")) : null;
const StickerLab = import.meta.env.DEV ? lazy(() => import("./StickerLab.jsx")) : null;

// The app's last section, named after whoever is signed in. Partner A's: partner A's little world at a glance and partner A's settings. partner B's: the same (so partner B sees
// and tests partner A's side), plus partner B's desk. Each setting is a pushed screen at /world/me/<screen>.
export default function MeSection() {
  const [params] = useSearchParams();
  if (SheetLab && params.get("lab") === "sheet")
    return (
      <Suspense fallback={null}>
        <SheetLab />
      </Suspense>
    );
  if (KeysLab && params.get("lab") === "keys")
    return (
      <Suspense fallback={null}>
        <KeysLab />
      </Suspense>
    );
  if (StickerLab && params.get("lab") === "sticker")
    return (
      <Suspense fallback={null}>
        <StickerLab />
      </Suspense>
    );
  return (
    <Routes>
      <Route index element={<MeHome />} />
      <Route path="settings" element={<SettingsHome />} />
      {/* The countdown lives on the page itself (round 2): its old address, and the widget's, opens its sheet. */}
      <Route path="meet" element={<Navigate to="/world/me?open=meet" replace />} />
      <Route path="icon" element={<IconScreen />} />
      <Route path="companion" element={COMPANIONS_ON ? <CharacterScreen /> : <Navigate to="/world/me" replace />} />
      <Route path="notifications" element={<NotificationsScreen />} />
      <Route path="look" element={<LookScreen />} />
      <Route path="private" element={<PrivacyScreen />} />
      {/* Songs moved into the shrine (phase 5b): the old link lands on home. */}
      <Route path="songs" element={<Navigate to="/world" replace />} />
      <Route path="widgets" element={<WidgetsScreen />} />
      <Route path="drawings" element={<ScreenSettings />} />
      <Route path="stats" element={<StatsScreen />} />
      <Route path="you" element={<YouScreen />} />
      <Route path="devices" element={<DevicesScreen />} />
      <Route path="space" element={<SpaceScreen />} />
      <Route path="safety" element={<SafetyScreen />} />
      <Route path="recovery" element={<RecoveryScreen />} />
      <Route path="report" element={<ReportScreen />} />
      <Route path="data" element={<DataScreen />} />
      <Route path="legal" element={<LegalScreen />} />
      {PlusPage && <Route path="plus" element={<PlusPage />} />}
      {RoomPage && (
        <Route
          path="room"
          element={
            <Suspense fallback={null}>
              <RoomPage />
            </Suspense>
          }
        />
      )}
      <Route path="blocked" element={<BlockedScreen />} />
      <Route path="delete" element={<DeleteScreen />} />
      <Route path="*" element={<Navigate replace to="/world/me" />} />
    </Routes>
  );
}
