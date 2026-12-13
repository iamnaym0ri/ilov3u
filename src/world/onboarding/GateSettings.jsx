// Settings without a space (#344 B1; the legal re-check's finding 1; Apple's guideline 5.1.1(v) and
// (i)): someone who hasn't paired yet, and everyone once a space's 7 days are over, sees only the
// pairing screen. Its quiet "settings" link opens this: you, devices, your data, delete account,
// people you've blocked, privacy, terms & help, and sign out. The screens are Us → Settings' own
// (AccountScreens.jsx), at the same addresses (/world/me/…), drawn here without the tabs. After the 7
// days, "your data" saves or deletes what's still on this phone.
import { useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router";
import { BlockedScreen, DataScreen, DeleteScreen, DevicesScreen, LegalScreen, YouScreen } from "../me/AccountScreens.jsx";
import { Group, Row } from "../me/parts.jsx";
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
      </header>
      <div className="app-section__body">
        <Group title="account">
          <Row to="/world/me/you" icon="calendar" tone="lilac" label="you" hint="time zone, quiet hours, notifications" />
          <Row to="/world/me/devices" icon="phones" tone="sky" label="devices" />
          <Row to="/world/me/data" icon="bookmark" tone="mint" label="your data" hint="save or delete what’s on this phone" />
          <Row to="/world/me/blocked" icon="heart" tone="pink" label="people you’ve blocked" />
          <Row to="/world/me/delete" icon="lock" tone="plum" label="delete account" danger />
        </Group>
        <Group>
          <Row to="/world/me/legal" icon="letter" tone="lilac" label="privacy, terms & help" hint="contact us, and how things work" />
        </Group>
        <Group>
          <Row onClick={() => setSigningOut(true)} icon="lock" tone="plum" label="sign out" danger />
        </Group>
      </div>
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
