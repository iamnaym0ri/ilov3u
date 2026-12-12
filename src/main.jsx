import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { PERSIST_MAX_AGE, persistOptions } from "./lib/persist.js";
import { forgetSession, isSessionEnded, sessionKey } from "./lib/session.js";
import { MotionConfig } from "motion/react";
import "./styles/fonts.css";
import "./styles/tokens.css";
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
import { isNativeApp, isAppShell } from "./lib/native.js";
import { startOpening } from "./shared/opening/index.js";
import AppEntry from "./shared/opening/AppEntry.jsx";

// The private world is its own chunk.
const World = lazy(() => import("./world/World.jsx"));
// Only inside the ilov3u iPhone app: Face ID, native notifications. Browsers never load it.
const NativeApp = isNativeApp() ? lazy(() => import("./shared/NativeApp.jsx")) : null;
// Lets the app-only styles (styles/in-app.css) apply before the first paint.
if (NativeApp) document.documentElement.classList.add("in-app");
// The app layout (five sections), in the app and in the local ?app=1 preview (lib/native.js).
if (isAppShell()) document.documentElement.classList.add("app-shell");

// When a session ends mid-visit (its refresh refused too), go back to the sign-in instead of
// showing broken pages.
function onSessionEnded(error) {
  if (isSessionEnded(error) && queryClient.getQueryData(sessionKey)?.me) forgetSession(queryClient);
}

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
startOpening();

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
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
  </StrictMode>,
);
