// Settings without a space (#344 B1; the legal re-check's finding 1; Apple's guideline 5.1.1(v) and
// (i)): someone who hasn't paired yet, and everyone once a space's 7 days are over, sees only the
// pairing screen. Its quiet "settings" link opens this: you, devices, your data, delete account,
// people you've blocked, privacy, terms & help, and sign out. The screens are Us → Settings' own
// (AccountScreens.jsx), at the same addresses (/world/me/…), drawn here without the tabs. After the 7
// days, "your data" saves or deletes what's still on this phone.
import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router";
import { BlockedScreen, DataScreen, DeleteScreen, DevicesScreen, LegalScreen, YouScreen } from "../me/AccountScreens.jsx";
import { Piece } from "../me/Head.jsx";
import { Hands } from "../me/Hours.jsx";
import { Doors, Floor, Group, Row, Shelf } from "../me/parts.jsx";
import SignOutSheet from "../me/SignOutSheet.jsx";
import "../me/MeSection.css";

/** The list: the account's rows (Us → Settings → account, without space and report), then sign out. */
function SettingsList() {
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  return (
    <div className="app-screen me-screen gate-settings">
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={() => navigate("/world", { replace: true })}>
          pairing
        </button>
        <h1 className="app-section__title">settings</h1>
        <p className="app-section__subtitle">your account, your data, and our pages</p>
        <Piece name="/world/me/you">
          <Hands zone={Intl.DateTimeFormat().resolvedOptions().timeZone} />
        </Piece>
      </header>
      <Shelf />
      <div className="app-section__body set-chest">
        <Group title="account">
          <Row to="/world/me/you" icon="clock" tone="sky" label="you" hint="time zone and quiet hours" />
          <Row to="/world/me/devices" icon="devices" tone="sky" label="devices" />
          <Row to="/world/me/data" icon="box" tone="mint" label="your data" hint="save or delete what’s on this phone" />
          <Row to="/world/me/blocked" icon="block" tone="peach" label="people you’ve blocked" />
          <Row to="/world/me/delete" icon="bin" tone="plum" label="delete account" danger />
        </Group>
        <Group>
          <Row to="/world/me/legal" icon="paper" tone="lilac" label="privacy, terms & help" hint="contact us, and how things work" />
        </Group>
        <Group>
          <Row onClick={() => setSigningOut(true)} icon="door" tone="plum" label="sign out" danger />
        </Group>
        <Doors />
      </div>
      <Floor />
      <SignOutSheet open={signingOut} onClose={() => setSigningOut(false)} />
    </div>
  );
}

export default function GateSettings() {
  // The world's own frame and lilac scene, without its tabs.
  return (
    <div className="world lilac-scene gate-settings-frame" data-tab="me">
      <main className="world-content" id="world-main">
      <Routes>
        <Route path="me/settings" element={<SettingsList />} />
        <Route path="me/you" element={<YouScreen />} />
        <Route path="me/devices" element={<DevicesScreen />} />
        <Route path="me/data" element={<DataScreen />} />
        <Route path="me/delete" element={<DeleteScreen />} />
        <Route path="me/blocked" element={<BlockedScreen />} />
        <Route path="me/legal" element={<LegalScreen />} />
        <Route path="*" element={<Navigate to="/world/me/settings" replace />} />
      </Routes>
      </main>
    </div>
  );
}
