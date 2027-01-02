import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { PERSIST_MAX_AGE, persistOptions } from "./lib/persist.js";
import { forgetSession, sessionKey, sessionReallyEnded } from "./lib/session.js";
import { MotionConfig } from "motion/react";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/motion.css";
import "./styles/palette.css";
import "./styles/base.css";
import "./styles/world-design.css";
import { MusicProvider } from "./shared/music/MusicRoom.jsx";
import { PlayfulProvider } from "./shared/play/PlayfulWorld.jsx";
import { DailyStyleProvider } from "./shared/DailyStyle.jsx";
import "./styles/strawpage.css";
import "./styles/daily-style.css";
import "./styles/feeling-corner.css";
import "./styles/in-app.css";
import PageLoader from "./shared/PageLoader.jsx";
import Guard from "./shared/guard/Guard.jsx";
import { isNativeApp, isAppShell, setBarText } from "./lib/native.js";
import { opensOnInk, startOpening } from "./shared/opening/index.js";
import { startScheme } from "./lib/scheme.js";
import { startStill } from "./lib/still.js";
import { startKeyboardSlide } from "./lib/keyboardSlide.js";
import { comeBack } from "./lib/here.js";
import AppEntry from "./shared/opening/AppEntry.jsx";
// A love note's canvas is in the first bundle: one tap from a widget is ink, with nothing to load.
import DrawPage from "./world/draw/DrawPage.jsx";

// The same run of the app, its page loaded again: back where they were, without the opening scene (lib/here.js).
const back = isAppShell() ? comeBack() : null;

// Opened cold by a love-note link (a widget, the Control: ios/App/App/MainViewController.swift
// launchPath): the page starts on the canvas, so it's the first thing drawn (request 491).
// (It stands on the page for as long as the app runs: loaded again, it counts no more.)
if (!back && typeof window !== "undefined" && typeof window.__ILOV3U_LAUNCH__ === "string" && opensOnInk(window.__ILOV3U_LAUNCH__)) {
  window.history.replaceState(null, "", window.__ILOV3U_LAUNCH__);
}

// The UI tests' still mode (lib/still.js; only when the Debug app was started for them), before
// anything asks about motion.
startStill();
startKeyboardSlide();
// Light, or the dark preview this phone chose (lib/scheme.js), before the first paint.
startScheme({ onBars: setBarText });

// The private world is its own chunk. In the app its other sections' files come with it, while the opening plays: a style sheet that
// comes once the shrine is drawn makes the phone work out everything on the page again, and that was the longest stop there was, a few
// seconds after every start (round 16).
const World = lazy(async () => {
  const file = await import("./world/World.jsx");
  if (isAppShell()) await file.sectionsHere();
  return file;
});
// Only inside the ilov3u iPhone app: Face ID, native notifications. Browsers never load it.
const NativeApp = isNativeApp() ? lazy(() => import("./shared/NativeApp.jsx")) : null;
// Lets the app-only styles (styles/in-app.css) apply before the first paint.
if (NativeApp) document.documentElement.classList.add("in-app");
// The app doesn't zoom (Capacitor turns pinching off), but a double-tap still zoomed the page: on a
// message, where a double-tap is a heart, it left the chat stuck at 1.5× (#273's two-phone run).
// The website keeps its zoom.
if (NativeApp) document.querySelector('meta[name="viewport"]')?.setAttribute("content", "width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1.0, user-scalable=no");
// The app layout (five sections), in the app and in the local ?app=1 preview (lib/native.js).
if (isAppShell()) document.documentElement.classList.add("app-shell");

// When a session ends mid-visit (its refresh refused too), go back to the sign-in instead of
// showing broken pages.
function onSessionEnded(error) {
  if (sessionReallyEnded(error) && queryClient.getQueryData(sessionKey)?.me) forgetSession(queryClient);
}
// A session ended elsewhere (signed out, revoked, suspend --erase) is told this way too (lib/api.js
// refresh), so what the phone kept goes even when no screen holds the session (#352: a paused
// phone, a fresh launch).
window.addEventListener("ilov3u:session-ended", () => forgetSession(queryClient));

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onSessionEnded }),
  mutationCache: new MutationCache({ onError: onSessionEnded }),
  defaultOptions: {
    queries: {
      retry: (count, error) => error?.status !== 401 && count < 2,
      refetchOnWindowFocus: false,
      // Kept as long as the device copy (lib/persist.js), so restored pages aren't dropped unseen.
      gcTime: PERSIST_MAX_AGE,
    },
  },
});

// The app's opening animation goes up before anything renders (shared/opening; app only).
startOpening({ back: Boolean(back?.quiet) });

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    {/* Whatever breaks without a guard of its own ends here, the lock too (NativeApp): then nothing of theirs shows. */}
    <Guard kind="app">
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <PlayfulProvider>
            <DailyStyleProvider>
            <MusicProvider>
              {NativeApp && (
                <Suspense fallback={null}>
                  <NativeApp />
                </Suspense>
              )}
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* The front door is the sign-in screen (or straight into the world). The public
                      website (the source app's profile page) stayed behind; web comes in phase 11. */}
                  <Route path="/" element={<AppEntry />} />
                  <Route path="/world/draw" element={<DrawPage />} />
                  <Route path="/world/*" element={<World />} />
                  <Route path="*" element={<AppEntry />} />
                </Routes>
              </Suspense>
            </MusicProvider>
            </DailyStyleProvider>
          </PlayfulProvider>
        </BrowserRouter>
      </MotionConfig>
    </PersistQueryClientProvider>
    </Guard>
  </StrictMode>,
);
