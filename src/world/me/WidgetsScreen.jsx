import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { fromStore } from "../../lib/fromStore.js";
import { midnight } from "../../lib/moments.js";
import { haptic, isNativeApp, refreshWidgets } from "../../lib/native.js";
import { placesOf, widgetSignals, widgetSignalsKey } from "../../lib/widgetSignals.js";
import { LATEST, widgetKinds, widgetKindsKey } from "../../lib/widgetKinds.js";
import { SIGNALS as TAPS } from "../../../shared/taps.js";
import { BRAND } from "../../../shared/brand.js";
import { localDay } from "../mail/mailItems.js";
import { Group, GroupTitle, Note, Row, Screen } from "./parts.jsx";
import { colourOf } from "../chat/signalArt.jsx";
import { SignalIcon } from "../chat/signals.jsx";
import { usePageScheme } from "../../shrine/stage/useScene.js";
import { StepArt } from "./widgets/StepArt.jsx";
import { JarFace, SignalsFace } from "./widgets/WidgetFaces.jsx";
import { LatestFace, SampleSheet } from "./widgets/LatestFace.jsx";
import "./widgets/widgetsPage.css";

// The Home Screen widgets, the same for both of us (round 7): how they look (drawn as the iPhone draws them, with
// what this phone's store says: the core's widget snapshot, the same one the widgets read), and how to add them in
// three steps. "Together since" and "next meeting" are set on the Us page. In development, I can also send
// a signal to my own phone to try it (POST /api/app/test/try, which turns this install's test mode on,
// server/lib/appTestMode.js); in production those routes answer 404 and the test rows stay hidden.

const appTestKey = ["app", "test"];
const widgetKey = ["core", "widget"];

function useTry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => api("/app/test/try", { method: "POST", body }),
    onSuccess: () => {
      haptic("success");
      queryClient.invalidateQueries({ queryKey: appTestKey });
    },
  });
}

function tryOutcome(result) {
  const app = result?.push?.app;
  if (!app) return "sent ♡";
  if (!app.targets) return "no app phone of yours has notifications on yet.";
  return `sent to ${app.sent} of ${app.targets} of your app phones${app.error ? ` · ${app.error}` : ""} ♡`;
}

/** The core's widget snapshot and the jar's numbers, on this phone (nothing on the website). */
function useWidgetSnapshot() {
  const enabled = coreAvailable();
  return useQuery({
    queryKey: widgetKey,
    enabled,
    ...fromStore(null, { next: midnight, asleep: true }),
    queryFn: async () => {
      const core = defaultCore();
      const [snapshot, jar] = await Promise.all([core.widgetSnapshot(), core.jarSummary(localDay()).catch(() => null)]);
      return { ...(snapshot ?? {}), jarFresh: jar?.fresh ?? 0, jarTotal: jar?.total ?? null };
    },
  });
}

/** One widget as it looks on the Home Screen. */
const Widget = ({ name, what, children }) => (
  <figure className="wg-demo">
    <span className="wg-demo__face" aria-hidden="true">
      {children}
    </span>
    <figcaption>
      <b>{name}</b> {what}
    </figcaption>
  </figure>
);

const STEPS = ["touch and hold an empty spot on your home screen", "tap edit at the top, then add widget", `look for ${BRAND.name} and pick the one you like`];

export function WidgetsScreen() {
  const queryClient = useQueryClient();
  const native = coreAvailable();
  const snapshot = useWidgetSnapshot();
  const dark = usePageScheme() === "dark";
  // Development only: a 404 (null: asked once) hides the test rows.
  const testing = useQuery({ queryKey: appTestKey, queryFn: () => api("/app/test").catch((error) => (error?.status === 404 ? null : Promise.reject(error))), retry: false, staleTime: ({ state }) => (state.data === null ? Infinity : 30_000), meta: { persist: false } });
  const testOff = useMutation({
    mutationFn: () => api("/app/test/mode", { method: "POST", body: { on: false } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: appTestKey }),
  });
  const tryOne = useTry();
  const [refreshed, setRefreshed] = useState(false);
  // which signals were chosen for them (in chat, under signals); null in an app from before that
  const chosen = useQuery({ queryKey: widgetSignalsKey, queryFn: widgetSignals, staleTime: 60_000, retry: false, meta: { persist: false } }).data;
  // "latest from them" came later: only where this phone's app has it
  const kinds = useQuery({ queryKey: widgetKindsKey, queryFn: widgetKinds, staleTime: Infinity, retry: false, meta: { persist: false } }).data ?? [];
  const data = snapshot.data;
  const locked = Boolean(data?.locked);
  const ours = Object.fromEntries((locked ? [] : (data?.signals ?? [])).filter((s) => s.name).map((s) => [s.id, { id: s.id, word: s.name, emoji: s.emoji || "♡", colour: colourOf(s) }]));
  const tiles = (size, count) => placesOf(chosen?.[size], count, Object.keys(ours)).map((id) => ours[id] ?? id);
  const to = `to ${data?.partnerName || "your partner"}`;
  const total = locked ? 6 : (data?.jarTotal ?? 6);
  const jar = { dark, total, fresh: locked ? 0 : (data?.jarFresh ?? 0), calm: locked || total === 0, line: locked ? "something in the jar" : total === 0 ? "waiting for new notes" : "pull a note" };

  return (
    <Screen title="home screen widgets" short="widgets" subtitle="a signal or a note from the jar, one tap away, without opening the app.">
      <div className="wg-demos">
        <Widget name="little signals" what="one tap sends it">
          <SignalsFace signals={tiles("four", 4)} line={to} dark={dark} />
        </Widget>
        <Widget name="note jar" what="press it for a note">
          <JarFace {...jar} />
        </Widget>
        <Widget name="little signals" what="the wide one, with six">
          <SignalsFace w={338} signals={tiles("six", 6)} line={to} dark={dark} />
        </Widget>
        <Widget name="note jar" what="the wide one keeps the last note">
          <JarFace w={338} {...jar} blank={locked ? "notifications are locked, so its words stay in the app" : "the next one you pull stays here for you"} />
        </Widget>
        {kinds.includes(LATEST) && (
          <Widget name="latest from them" what="a drawing, note or photo">
            <LatestFace w={338} line={data?.partnerName || "your partner"} more="just now" picture={(data?.partnerName || "♡").slice(0, 1).toLowerCase()} dark={dark}>
              {() => <SampleSheet />}
            </LatestFace>
          </Widget>
        )}
      </div>
      {!native && <Note>the widgets live on your phone: open the {BRAND.name} app there to add them.</Note>}
      {locked && <Note>notifications are locked, so the widgets show no words and no pictures.</Note>}
      {snapshot.error && <Note tone="error">{snapshot.error.message}</Note>}

      <section className="me-group wg-how" aria-label="how to add them">
        <GroupTitle>how to add them</GroupTitle>
        <ol className="wg-steps">
          {STEPS.map((words, step) => (
            <li key={words} className="wg-step">
              <StepArt step={step} />
              <p>{words}</p>
            </li>
          ))}
        </ol>
        {(chosen || !native) && <p className="me-group__note">you choose which signals stand on them in chat, under signals. your own ones can go there too.</p>}
      </section>

      {testing.data && testing.isSuccess && (
        <>
          <Group title="send me a signal" note="each one plays its own little sound and has its own buttons. sent to your phone only, in test mode.">
            {TAPS.map((tap) => (
              <Row
                key={tap.key}
                onClick={() => tryOne.mutate({ kind: "tap", tap: tap.key })}
                icon={null}
                label={
                  <>
                    <SignalIcon signal={tap.key} size={18} className="me-signal" />{" "}
                    {tap.label}
                  </>
                }
                detail={tryOne.isPending && tryOne.variables?.tap === tap.key ? "sending…" : tap.kaomoji}
              />
            ))}
          </Group>
          <Note tone={tryOne.error ? "error" : "soft"}>{tryOne.error?.message ?? (tryOne.isSuccess ? tryOutcome(tryOne.data) : null)}</Note>
          {testing.data?.mode?.on && (
            <Group note="while it’s on, this phone’s widget and notification buttons only reach your own phone. it switches itself off after a while.">
              <Row onClick={() => testOff.mutate()} icon="sparkle" label="turn test mode off" detail={testOff.isPending ? "…" : null} />
            </Group>
          )}
        </>
      )}
      {native && (
        <Group note="they keep up by themselves. this is for when one looks behind.">
          <Row
            onClick={async () => {
              await refreshWidgets({ force: true });
              snapshot.refetch();
              setRefreshed(true);
            }}
            icon="again"
            tone="mint"
            label={isNativeApp() ? "refresh the widgets on my phone" : "refresh"}
            detail={refreshed ? "done ♡" : null}
          />
        </Group>
      )}
    </Screen>
  );
}
