import { Suspense, lazy, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Route, Routes, useNavigate } from "react-router";
import { useSession } from "../lib/session.js";
import PageLoader from "../shared/PageLoader.jsx";
import UnlockSheet from "../shared/UnlockSheet.jsx";
import WorldShell from "./WorldShell.jsx";
import AccountGate from "./onboarding/AccountGate.jsx";
import AlreadyPaired from "./onboarding/AlreadyPaired.jsx";
// The shrine is home (phase 5b): src/shrine/ProfilePage.jsx.
import ShrineHome from "../shrine/ProfilePage.jsx";
import { prepareAhead } from "../lib/ahead.js";
import { restoreSession, sessionTokens } from "../lib/api.js";
import { tabOf } from "../lib/appLinks.js";
import { isAppShell } from "../lib/native.js";
import { carriedLast } from "./first/kept.js";
import "../styles/japanese-fonts.css";

/** A page's file: once it's here (prepareAhead fetches the tabs' own) the page is put up with no empty moment first. */
function page(load) {
  let there = null;
  const fetchIt = () => load().then((file) => ((there = file.default), file));
  const Later = lazy(fetchIt);
  function Page(props) {
    const [Now] = useState(() => there ?? Later); // (the same one for as long as it stands)
    return <Now {...props} />;
  }
  return Object.assign(Page, { fetchIt });
}
const LettersPage = lazy(() => import("./letters/LettersPage.jsx"));
const StudioPage = lazy(() => import("./studio/StudioPage.jsx"));
const SettingsPage = lazy(() => import("./settings/SettingsPage.jsx"));
const NotesPage = lazy(() => import("./notes/NotesPage.jsx"));
const ChatPage = page(() => import("./chat/ChatPage.jsx"));
// The app's five sections: home, chat, play, notes & letters, and
// the last one named after whoever is signed in.
const MailSection = page(() => import("./mail/MailSection.jsx"));
const PlaySection = page(() => import("./play/PlaySection.jsx"));
const MeSection = page(() => import("./me/MeSection.jsx"));
const tabPages = [ChatPage, MailSection, PlaySection, MeSection].map((one) => one.fetchIt);
// The faces the sections are written in, each with the signs they use. The rounded face lies in 126 files a weight, and a \u2665 or a pair of
// scissors is in another one than the letters: each that came only with its section had the iPhone work out the whole page again, at every
// step, until it was there (round 16: play alone stood still for over a second).
const ROUND = '"M PLUS Rounded 1c"';
const HANDS = [["400 16px Gaegu"], ["700 16px Gaegu"], ["400 16px Allura"], [`400 16px ${ROUND}`, "\u2661\u2665\u2702"], [`500 16px ${ROUND}`, "\u2661\u2702"], [`700 16px ${ROUND}`, "\u2661\u2606\u2702"], [`800 16px ${ROUND}`, "\u2702"], ['400 16px "Chat Heart"', "\u2661"]];
// What the sections fetch by themselves as soon as they're put up: the questions on play, the pet; and the list of "moving in", for who
// still has its button.
const movingIn = () => restoreSession().then(() => carriedLast(sessionTokens()?.userId) && import("./first/MovingIn.jsx"));
const withThem = [() => import("./play/ask/AskSection.jsx"), () => import("./pet/PetLayer.jsx"), movingIn];
/**
 * All five sections' files, styles included, and the faces their words are written in, or what has come of them after a second and a
 * half. The app waits for this before anything is drawn (src/main.jsx): each that comes later has the phone work out the whole page again.
 */
export const sectionsHere = () => {
  const faces = HANDS.map(([hand, signs = ""]) => globalThis.document?.fonts?.load?.(hand, `a\u2019${signs}`).catch(() => {}));
  return Promise.race([Promise.all([...[...tabPages, ...withThem].map((load) => load().catch(() => {})), ...faces]), new Promise((go) => setTimeout(go, 1500))]);
};
// Opened straight in a section (a notification, a link): its file comes along with this one, not only once the world stands.
if (isAppShell()) ({ chat: ChatPage, mail: MailSection, play: PlaySection, me: MeSection })[tabOf(globalThis.location?.pathname ?? "")]?.fetchIt().catch(() => {});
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

// The world's pages. In the app each tab keeps its own (KeptTabs.jsx); on the website they follow one
// another in the shell.
const pages = (
  <>
    <Route index element={<ShrineHome />} />
    <Route path="letters" element={lazyPage(LettersPage)} />
    <Route path="studio" element={lazyPage(StudioPage)} />
    <Route path="settings" element={lazyPage(SettingsPage)} />
    <Route path="notes" element={lazyPage(NotesPage)} />
    <Route path="chat" element={lazyPage(ChatPage)} />
    <Route path="memories" element={<Navigate to="/world/me?shelf=all#memories" replace />} />
    <Route path="mail" element={lazyPage(MailSection)} />
    <Route path="play" element={lazyPage(PlaySection)} />
    <Route path="me/*" element={lazyPage(MeSection)} />
    {CompanionLab && <Route path="companion-lab" element={lazyPage(CompanionLab)} />}
    {GameLab && <Route path="game-lab" element={lazyPage(GameLab)} />}
    {HeaderLab && <Route path="header-lab" element={lazyPage(HeaderLab)} />}
    {AlbumLab && <Route path="album-lab" element={lazyPage(AlbumLab)} />}
    {UsLab && <Route path="us-lab" element={lazyPage(UsLab)} />}
    <Route path="*" element={<ShrineHome />} />
  </>
);

export default function World() {
  const session = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inSpace = Boolean(session.data?.space);
  useEffect(() => (inSpace && isAppShell() ? prepareAhead(queryClient, tabPages) : undefined), [inSpace, queryClient]);

  if (session.isPending) return <PageLoader />;
  if (!session.data?.me) {
    return (
      <div className="world-locked">
        <UnlockSheet open onClose={() => navigate("/")} />
      </div>
    );
  }

  const app = isAppShell();
  return (
    <AccountGate session={session.data}>
      <Routes>
        <Route path="pair" element={<AlreadyPaired />} />
        {app ? (
          <Route path="*" element={<WorldShell pages={pages} />} />
        ) : (
          <Route element={<WorldShell />}>{pages}</Route>
        )}
      </Routes>
    </AccountGate>
  );
}
