import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { fromStore } from "../../lib/fromStore.js";
import { itemsKey, useCoreItems } from "../../lib/coreItems.js";
import { haptic, isNativeApp, refreshWidgets } from "../../lib/native.js";
import { SIGNALS as TAPS } from "../../../shared/taps.js";
import { BRAND } from "../../../shared/brand.js";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { localDay } from "../mail/mailItems.js";
import { Group, Note, Row, Screen } from "./parts.jsx";
import { WIDGET_KINDS, MEETING, TOGETHER, clearedBody, daysTogether, daysUntil, localInput, meetingBody, ownItem, togetherBody, tomorrowEvening } from "./widgetValues.js";
import { SignalIcon } from "../chat/signals.jsx";
import Jar from "../mail/Jar.jsx";
import { NoteArt } from "../mail/stationery.jsx";

// The Home Screen widgets, the same for both of us: what my phone's widgets show right now (the
// core's widget snapshot on this phone, the same one the widgets read; phase 4b, no plain route),
// "together since" and "next meeting" for the Con widget (sealed items either of us can set:
// widgetValues.js), and how to add them. On the website there's no core: the widgets live on the
// phone. In development, I can also send a signal to my own phone to try it (POST /api/app/test/try,
// which turns this install's test mode on, server/lib/appTestMode.js); in production those routes
// answer 404 and the test rows stay hidden.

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

/** The core's widget snapshot and the jar's count, on this phone (nothing on the website). */
function useWidgetSnapshot() {
  const enabled = coreAvailable();
  return useQuery({
    queryKey: widgetKey,
    enabled,
    ...fromStore(null, { byTime: true }),
    queryFn: async () => {
      const core = defaultCore();
      const [snapshot, jar] = await Promise.all([core.widgetSnapshot(), core.jarSummary(localDay()).catch(() => null)]);
      return { ...(snapshot ?? {}), jarFresh: jar?.fresh ?? 0 };
    },
  });
}

/** Saves "together since" or "next meeting": a new version of my own item, or my first one. */
function useSpaceValue(kind) {
  const queryClient = useQueryClient();
  const items = useCoreItems({ kinds: WIDGET_KINDS });
  return useMutation({
    mutationFn: async (body) => {
      const core = defaultCore();
      const mine = ownItem(items.data ?? (await core.items({ kinds: [kind] })), kind);
      if (mine) await core.edit(mine.id, body);
      else await core.send(kind, body);
    },
    onSuccess: async () => {
      haptic("success");
      await Promise.all([queryClient.invalidateQueries({ queryKey: widgetKey }), queryClient.invalidateQueries({ queryKey: itemsKey })]);
      await refreshWidgets({ force: true });
    },
  });
}

function TogetherSheet({ open, onClose, since, story }) {
  const save = useSpaceValue(TOGETHER);
  const [day, setDay] = useState(since ?? "");
  const today = localDay();
  return (
    <EditSheet
      open={open}
      title="together since"
      subtitle="both of your widgets count the days from it"
      onClose={onClose}
      dirty={(day || null) !== (since ?? null)}
      saveDisabled={!togetherBody(day)?.since}
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => save.mutateAsync(togetherBody(day, { story }))}
      onDelete={since ? () => save.mutateAsync(story ? togetherBody(null, { story }) : clearedBody()) : undefined}
      deleteLabel="Take it off both widgets"
    >
      <EditField label="the day it all started" hint="either of you can set it. sealed on this phone, like everything else.">
        <input type="date" value={day} max={today} onChange={(event) => setDay(event.target.value)} />
      </EditField>
    </EditSheet>
  );
}

function MeetingSheet({ open, onClose, meeting }) {
  const save = useSpaceValue(MEETING);
  // A first meeting starts from tomorrow evening, to change from there.
  const [when, setWhen] = useState(localInput(meeting?.at) || localInput(tomorrowEvening()));
  const [place, setPlace] = useState(meeting?.place ?? "");
  return (
    <EditSheet
      open={open}
      title="next meeting"
      subtitle="the Con widget counts down to it on both phones"
      onClose={onClose}
      dirty={when !== localInput(meeting?.at) || place !== (meeting?.place ?? "")}
      saveDisabled={!meetingBody(when, { place })}
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => save.mutateAsync(meetingBody(when, { place }))}
      onDelete={meeting ? () => save.mutateAsync(clearedBody()) : undefined}
      deleteLabel="Take it off both widgets"
    >
      <EditField label="when" hint="in this phone’s time zone.">
        <input type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} />
      </EditField>
      <EditField label="where (optional)">
        <input type="text" value={place} maxLength={80} onChange={(event) => setPlace(event.target.value)} />
      </EditField>
    </EditSheet>
  );
}

/* ---------- widgets ---------- */

function NotePreview({ note }) {
  return (
    <div className="me-widget me-widget--sticky">
      <small>little note</small>
      <NoteArt className="me-widget__note" colour="butter" folded={Boolean(note) && !note.opened} size={40} />
      {note ? (
        <>
          <strong>{note.title || "a little note"}</strong>
          <p>{note.text}</p>
          <em>{note.opened ? (note.reaction ? "they loved it ♡" : "they opened it") : "not opened yet"}</em>
        </>
      ) : (
        <p className="me-widget__empty">no notes yet</p>
      )}
    </div>
  );
}

function JarPreview({ fresh }) {
  return (
    <div className="me-widget me-widget--pull">
      <small>note jar</small>
      <span className="me-widget__jar" aria-hidden="true">
        <Jar total={Math.max(5, fresh)} fresh={fresh} />
      </span>
      <strong>{fresh > 0 ? `${fresh} new ${fresh === 1 ? "note" : "notes"}` : "pull a note"}</strong>
    </div>
  );
}

function ConPreview({ meeting, together }) {
  const days = daysUntil(meeting?.at);
  const since = daysTogether(together?.since);
  return (
    <div className="me-widget me-widget--ticket">
      <small>next meeting</small>
      {days != null ? (
        <>
          <strong>{days > 0 ? `in ${days} ${days === 1 ? "day" : "days"}` : "today!!"}</strong>
          {meeting.place && <p>{meeting.place}</p>}
        </>
      ) : (
        <p className="me-widget__empty">nothing set yet</p>
      )}
      {since != null && <em>together {since === 1 ? "from today" : `${since.toLocaleString("en-GB")} days`} ♡</em>}
    </div>
  );
}

function SignalsPreview({ taps = TAPS }) {
  return (
    <div className="me-widget me-widget--taps">
      <small>thinking of you</small>
      <div className="me-widget__signals">
        {taps.slice(0, 4).map((tap) => (
          <span key={tap.key}>
            <SignalIcon signal={tap.key} size={22} className="me-widget__signal" />
            {tap.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const HOW_TO_ADD = `touch and hold an empty spot on your Home Screen, tap Edit → Add Widget, and search for ${BRAND.name}. there’s a little note, the note jar, thinking of you and the next meeting.`;

export function WidgetsScreen() {
  const queryClient = useQueryClient();
  const native = coreAvailable();
  const snapshot = useWidgetSnapshot();
  // Development only: a 404 here hides the test rows.
  const testing = useQuery({ queryKey: appTestKey, queryFn: () => api("/app/test"), retry: false, staleTime: 30_000 });
  const testOff = useMutation({
    mutationFn: () => api("/app/test/mode", { method: "POST", body: { on: false } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: appTestKey }),
  });
  const tryOne = useTry();
  const [refreshed, setRefreshed] = useState(false);
  const [editing, setEditing] = useState(null);
  const data = snapshot.data;
  const locked = Boolean(data?.locked);
  const since = daysTogether(data?.together?.since);
  const until = daysUntil(data?.meeting?.at);

  return (
    <Screen title="home screen widgets" short="widgets" subtitle="what your widgets show right now, read from this phone, the same for both of you.">
      {native ? (
        <div className="me-widgets" aria-label="Widget previews">
          <NotePreview note={locked ? null : data?.latestNote} />
          <JarPreview fresh={locked ? 0 : (data?.jarFresh ?? 0)} />
          <SignalsPreview />
          <ConPreview meeting={data?.meeting} together={data?.together} />
        </div>
      ) : (
        <Note>the widgets live on your phone: open the {BRAND.name} app to see them and set them up.</Note>
      )}
      {locked && <Note>notifications are locked, so the widgets show no words and no dates.</Note>}
      {snapshot.error && <Note tone="error">{snapshot.error.message}</Note>}

      {native && !locked && (
        <Group title="for the next meeting widget" note="either of you can set these. they’re sealed on this phone, like a note; the server can’t read them.">
          <Row onClick={() => setEditing(TOGETHER)} icon="heart" tone="pink" label="together since" detail={since != null ? (since === 1 ? "from today" : `${since.toLocaleString("en-GB")} days`) : "not set"} />
          <Row onClick={() => setEditing(MEETING)} icon="calendar" tone="sky" label="next meeting" detail={until != null ? (until > 0 ? `in ${until} ${until === 1 ? "day" : "days"}` : "today") : "not set"} />
        </Group>
      )}
      {editing === TOGETHER && <TogetherSheet open onClose={() => setEditing(null)} since={data?.together?.since ?? null} story={data?.together?.story} />}
      {editing === MEETING && <MeetingSheet open onClose={() => setEditing(null)} meeting={data?.meeting ?? null} />}

      {testing.isSuccess && (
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
      <Group note={HOW_TO_ADD}>
        <Row
          onClick={async () => {
            await refreshWidgets({ force: true });
            if (native) snapshot.refetch();
            setRefreshed(true);
          }}
          icon="again"
          tone="mint"
          label={isNativeApp() ? "refresh the widgets on my phone" : "refresh"}
          detail={refreshed ? "done ♡" : null}
        />
      </Group>
    </Screen>
  );
}
