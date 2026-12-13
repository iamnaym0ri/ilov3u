import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { isAppShell } from "../../lib/native.js";
import { usePrefs } from "../../lib/prefs.js";
import { usePublicProfile } from "../../lib/profile.js";
import { useBirthdayWords } from "../../lib/birthday.js";
import { watchCover } from "./engine/cover.js";
import { COMPANIONS_ON } from "../../../shared/companions.js";

// The engine is its own chunk: the website never downloads it.
const Stage = lazy(() => import("./engine/Stage.jsx"));

/** Dev pages with stages (or full-screen games) of their own: nobody else on them. */
const OWN_STAGE = /^\/world\/(companion-lab|game-lab)(\/|$)/;

// Where the companions are mounted. The website has none. In the app, the picked companion lives on
// every page: one stage for the whole app shell, mounted once and kept across tabs, so it keeps its
// spot, its stay and what it was doing; each page's own layout gives it its levels.
export default function CompanionHost() {
  // Off until the real characters come (#268 fix 7: shared/companions.js COMPANIONS_ON).
  if (!COMPANIONS_ON || !isAppShell()) return null;
  return <AppCompanions />;
}

/**
 * This person's companion: their own pick, from their sealed `status` item (phase 5c; usePrefs in
 * src/lib/days.js). The engine never writes prefs (stay spots live on each phone).
 */
function useCompanionPick() {
  const prefs = usePrefs();
  return prefs.isPending ? null : (prefs.data?.companion ?? "_placeholder");
}

/** True while a sheet, pop-up, viewer or game is open over the page (engine/cover.js). */
function useCovered() {
  const [covered, setCovered] = useState(false);
  useEffect(() => watchCover(setCovered, () => document.querySelector("[data-companion-stage]")), []);
  return covered;
}

function AppCompanions() {
  const { pathname } = useLocation();
  const pick = useCompanionPick();
  const profile = usePublicProfile();
  // A birthday is greeted from the person's own sealed profile item, on this phone (phase 5d).
  const birthday = useBirthdayWords();
  const covered = useCovered();
  const control = useRef(null);
  // Dev only: the running stage for scripts (the lab has its own, window.__companionStage).
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    const timer = setInterval(() => (window.__companionApp = control.current), 500);
    return () => clearInterval(timer);
  }, []);
  if (!pick || pick === "none") return null;
  return (
    <Suspense fallback={null}>
      <Stage
        hostId={pick}
        active={!covered && !OWN_STAGE.test(pathname)}
        page={pathname}
        controlRef={control}
        name={profile.data?.name ?? ""}
        birthday={birthday.mine.isBirthday}
      />
    </Suspense>
  );
}
