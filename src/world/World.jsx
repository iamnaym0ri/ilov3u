import { Suspense, lazy } from "react";
import { Route, Routes, useNavigate } from "react-router";
import { dropInviteLink } from "../lib/pairLink.js";
import { useSession } from "../lib/session.js";
import PageLoader from "../shared/PageLoader.jsx";
import UnlockSheet from "../shared/UnlockSheet.jsx";
import WorldShell from "./WorldShell.jsx";
import AccountGate, { Screen } from "./onboarding/AccountGate.jsx";
// The shrine is home (phase 5b): src/shrine/ProfilePage.jsx.
import ShrineHome from "../shrine/ProfilePage.jsx";
import { isAppShell } from "../lib/native.js";
import "../styles/japanese-fonts.css";

const LettersPage = lazy(() => import("./letters/LettersPage.jsx"));
const StudioPage = lazy(() => import("./studio/StudioPage.jsx"));
const SettingsPage = lazy(() => import("./settings/SettingsPage.jsx"));
const NotesPage = lazy(() => import("./notes/NotesPage.jsx"));
const ChatPage = lazy(() => import("./chat/ChatPage.jsx"));
const MemoriesPage = lazy(() => import("./chat/MemoriesPage.jsx"));
// The app's five sections: home, chat, play, notes & letters, and
// the last one named after whoever is signed in.
const MailSection = lazy(() => import("./mail/MailSection.jsx"));
const PlaySection = lazy(() => import("./play/PlaySection.jsx"));
const MeSection = lazy(() => import("./me/MeSection.jsx"));
// Dev-only labs for building characters and games.
const CompanionLab = import.meta.env.DEV ? lazy(() => import("./companions/Lab.jsx")) : null;
const GameLab = import.meta.env.DEV ? lazy(() => import("./play/games/GameLab.jsx")) : null;
const HeaderLab = import.meta.env.DEV ? lazy(() => import("./chat/HeaderLab.jsx")) : null;
const AlbumLab = import.meta.env.DEV ? lazy(() => import("./chat/AlbumLab.jsx")) : null;
const UsLab = import.meta.env.DEV ? lazy(() => import("./me/us/UsLab.jsx")) : null;

const lazyPage = (Page) => (
  <Suspense fallback={<PageLoader />}>
    <Page />
  </Suspense>
);

export default function World() {
  const session = useSession();
  const navigate = useNavigate();

  if (session.isPending) return <PageLoader />;
  if (!session.data?.me) {
    return (
      <div className="world-locked">
        <UnlockSheet open onClose={() => navigate("/")} />
      </div>
    );
  }

  const Home = ShrineHome;
  return (
    <AccountGate session={session.data}>
      <Routes>
      <Route path="pair" element={<AlreadyPaired />} />
      <Route element={<WorldShell />}>
        <Route index element={<Home />} />
        <Route path="letters" element={lazyPage(LettersPage)} />
        <Route path="studio" element={lazyPage(StudioPage)} />
        <Route path="settings" element={lazyPage(SettingsPage)} />
        <Route path="notes" element={lazyPage(NotesPage)} />
        <Route path="chat" element={lazyPage(ChatPage)} />
        <Route path="memories" element={lazyPage(MemoriesPage)} />
        <Route path="mail" element={lazyPage(MailSection)} />
        <Route path="play" element={lazyPage(PlaySection)} />
        <Route path="me/*" element={lazyPage(MeSection)} />
        {CompanionLab && <Route path="companion-lab" element={lazyPage(CompanionLab)} />}
        {GameLab && <Route path="game-lab" element={lazyPage(GameLab)} />}
        {HeaderLab && <Route path="header-lab" element={lazyPage(HeaderLab)} />}
        {AlbumLab && <Route path="album-lab" element={lazyPage(AlbumLab)} />}
        {UsLab && <Route path="us-lab" element={lazyPage(UsLab)} />}
        <Route path="*" element={<Home />} />
      </Route>
      </Routes>
    </AccountGate>
  );
}

/** An invite link opened by someone already in a space: it's dropped, and they're told why. */
function AlreadyPaired() {
  const navigate = useNavigate();
  return (
    <Screen title="You’re already in a space" line="An invite only works for someone between spaces. To join another, leave this one first in Settings → Space.">
      <div className="app-signin__form">
        <button
          type="button"
          className="app-signin__go"
          onClick={() => {
            dropInviteLink();
            navigate("/world", { replace: true });
          }}
        >
          OK
        </button>
      </div>
    </Screen>
  );
}
