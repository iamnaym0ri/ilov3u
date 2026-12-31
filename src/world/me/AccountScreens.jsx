import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, API_ORIGIN } from "../../lib/api.js";
import { moderationOverride, reportKey } from "../../lib/reportKey.js";
import { talksToProduction } from "../../lib/gifs.js";
import { BRAND } from "../../../shared/brand.js";
import { accountKey, acceptReopen, askToReopen, declineReopen, deleteAccount, deleteThisPhonesCopy, leaveTheSpace, partnerCard, spaceLifeKey, useAccount, useNames, useSpaceLife } from "../../lib/account.js";
import { confirmItsYou, freshProof, isCancelled } from "../../lib/auth.js";
import { rememberAppLock } from "../../shared/AppLock.jsx";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { fromStore } from "../../lib/fromStore.js";
import { withoutCovered } from "../../lib/question.js";
import { REPORTABLE_KINDS, REPORT_FILES_MAX, REPORT_ITEMS_MAX, REPORT_PAGE, reportItemLabel, reportSummary, reportableItems, withTheirEmoji } from "../../lib/reportItems.js";
import { forgetSession, sessionKey, sessionOnly, useSession } from "../../lib/session.js";
import { zonePicked } from "../../lib/ownZone.js";
import { share, toolsAvailable } from "../../lib/tools.js";
import { makeZip, toBase64 } from "../../lib/zip.js";
import LegalSheet from "../legal/LegalSheet.jsx";
import { usePagesPublished } from "../../lib/sitePages.js";
import { deviceHint, deviceIcon } from "./deviceWords.js";
import { haptic } from "../../lib/native.js";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import SafetyCode from "../onboarding/SafetyCode.jsx";
import { RecoveryStep } from "../onboarding/AccountGate.jsx";
import { Group, Note, Row, Screen, SwitchRow } from "./parts.jsx";
import { Hands, NightBand } from "./Hours.jsx";
import StillPaying from "../plus/StillPaying.jsx";
import { clockFormat, clockText } from "../../../shared/phoneUnits.js";

// Settings for the account and the space (ACCOUNTS.md sections 2, 5–8): You, Devices, Space,
// Report, Your data and Delete account. Each is a screen at /world/me/<name> (MeSection.jsx).

const DAY = 86_400_000;
const REPORT_READ = 120; // items of either of them read at a time for the report
const when = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long" }).toLowerCase() : "");
// (A request that never left the phone is a TypeError in the browser's own words: "Load failed".)
export const messageOf = (error) => (error?.status ? error.message : error?.message && error.code !== "core" && !(error instanceof TypeError) ? error.message : "couldn’t connect. check your internet connection and try again.");

/** Settings' first page: what keeps the two of them safe, and what's private about it. */
export function SafeGroup() {
  const life = useSpaceLife();
  const closing = life.data?.space?.status === "closing";
  return (
    <Group title="private & safe">
      <Row to="/world/me/private" icon="lock" tone="lilac" label="privacy & lock" hint="who can read it, Face ID, quiet words" />
      <Row to="/world/me/space" icon="heart" tone="pink" label="our space" hint={closing ? "read-only, and when it goes" : "safety code, recovery code, leaving"} detail={closing ? "closed" : ""} />
      <Row to="/world/me/devices" icon="devices" tone="sky" label="devices" />
      <Row to="/world/me/report" icon="flag" tone="peach" label="report something" />
    </Group>
  );
}

/** Settings' first page: this person's account, and the two ways out of it. */
export function AccountGroup({ onSignOut }) {
  const tz = useAccount().data?.tz;
  return (
    <Group title="account">
      <Row to="/world/me/you" icon="clock" tone="sky" label="time zone" detail={tz ? cityOf(tz) : ""} />
      <Row to="/world/me/data" icon="box" tone="mint" label="your data" hint="save a copy" />
      <Row onClick={onSignOut} icon="door" tone="plum" label="sign out" danger />
      <Row to="/world/me/delete" icon="bin" tone="plum" label="delete account" danger />
    </Group>
  );
}

/** lists/100 B: the privacy policy, the terms and help, read inside the app (LegalSheet). */
export const LegalRow = () => <Row to="/world/me/legal" icon="paper" tone="lilac" label="privacy, terms & help" hint="contact us, and how things work" />;

/** "America/Argentina/Buenos_Aires" → "Buenos Aires". */
const cityOf = (zone) => zone.split("/").at(-1).replace(/_/g, " ");

/** The 7 read-only days after someone leaves (ACCOUNTS.md section 7), above every page. */
export function ClosingBanner() {
  const session = useSession();
  const life = useSpaceLife({ enabled: Boolean(session.data?.space?.id) });
  const space = life.data?.space;
  if (space?.status !== "closing") return null;
  const days = Math.max(0, Math.ceil((new Date(space.deleteAfter).getTime() - Date.now()) / DAY));
  return (
    <div className="space-closing" role="status">
      <p>
        {space.closedByUs ? "ilov3u closed this space after a report." : space.leftByMe ? "you left this space." : "your partner left this space."} it’s read-only now, and the server deletes it {days <= 1 ? "within a day" : `in ${days} days`}. what you’ve opened stays on this phone.
      </p>
      <Link to="/world/me/space">{space.leftByMe && space.canReopen ? "undo" : "details"}</Link>
    </div>
  );
}

/**
 * The safety code changed (ENCRYPTION.md §4): the partner started over on a new phone without
 * their recovery code. Above every page until the two check each other's codes again; once this
 * phone has checked, it offers "help restore" (nothing is offered without that check).
 */
export function SafetyBanner() {
  const navigate = useNavigate();
  const native = coreAvailable();
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);

  useEffect(() => {
    if (!native) return undefined;
    let live = true;
    const look = async () => {
      // A sync brings the space's account keys; the status is local.
      const next = await defaultCore().sync().catch(() => defaultCore().status().catch(() => null));
      if (live) setStatus(next);
    };
    look();
    const timer = setInterval(look, 60_000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [native]);

  if (!native || !status || status.restoring) return null;
  if (status.canHelpRestore)
    return (
      <div className="space-closing space-safety" role="status">
        <p>your partner started over on a new phone, and you checked their new safety code. bring your space back to them: their messages, notes and letters come with it.</p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setNote(null);
            try {
              setStatus(await defaultCore().helpRestore());
              haptic("success");
            } catch (error) {
              setNote(messageOf(error));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "restoring…" : "help restore"}
        </button>
        {note && <p role="alert">{note}</p>}
      </div>
    );
  if (!status.safetyChanged && !status.sendsHeld) return null;
  return (
    <div className="space-closing space-safety" role="status">
      {status.sendsHeld ? (
        // The recovery join found a key other than the one this person checked (QC F6): the core
        // sends nothing until they check again.
        <p>your partner’s key isn’t the one you checked before. nothing you write is sent until you check their safety code together again, side by side or on a call.</p>
      ) : (
        <p>your partner’s safety code changed: they started over on a new phone. check it together, side by side or on a call, before you share anything.</p>
      )}
      <button type="button" onClick={() => navigate("/world/me/safety")}>
        check it
      </button>
    </div>
  );
}

/** In place of the two banners when one breaks (shared/guard): a warning never goes missing without a word. */
export const SafetyUnshown = (
  <div className="space-closing space-safety" role="status">
    <p>something about your partner’s safety code couldn’t be shown here. look at it before you share anything.</p>
    <Link to="/world/me/safety">check it</Link>
  </div>
);
export const ClosingUnshown = (
  <div className="space-closing" role="status">
    <p>something about your space couldn’t be shown here.</p>
    <Link to="/world/me/space">details</Link>
  </div>
);

// ---------- You ----------

const QUIET_DEFAULT = { start: "22:00", end: "08:00" };
/** "22:00" as this phone's clock says it. */
const onClock = (time) => clockText(new Date(`2026-01-01T${time}:00`));

/** Saves one of the account's own settings: { save(body), busy, data }. */
function useAccountSetting(onNote) {
  const queryClient = useQueryClient();
  const account = useAccount();
  const patch = useMutation({
    mutationFn: (body) => api("/account", { method: "PATCH", body }),
    onSuccess: (data, body) => {
      if (body.tz) zonePicked();
      queryClient.setQueryData(accountKey, data);
      onNote(null);
    },
    onError: (error) => onNote(messageOf(error)),
  });
  return { save: patch.mutate, busy: !account.data || patch.isPending, data: account.data };
}

/** Quiet hours: with the notifications, and in "you" while there's no space (there are no notifications then). */
export function QuietHours({ onNote }) {
  const { save, busy, data } = useAccountSetting(onNote);
  const quiet = data?.quietHours ?? null;
  return (
    <Group title="quiet hours" note="what comes then makes no sound, and anything planned waits until they end. they count on all your phones.">
      <SwitchRow icon="moon" tone="sky" label="quiet hours" hint={quiet ? `${onClock(quiet.start)} to ${onClock(quiet.end)}` : "off"} checked={Boolean(quiet)} disabled={busy} onChange={(on) => save({ quietHours: on ? QUIET_DEFAULT : null })} />
      {quiet && (
        <li className="app-row me-row set-quiet">
          <NightBand start={quiet.start} end={quiet.end} />
          <span className="me-row__times">
            <label>
              from
              <b aria-hidden="true">{onClock(quiet.start)}</b>
              <input type="time" value={quiet.start} onChange={(event) => event.target.value && event.target.value !== quiet.end && save({ quietHours: { ...quiet, start: event.target.value } })} />
            </label>
            <label>
              to
              <b aria-hidden="true">{onClock(quiet.end)}</b>
              <input type="time" value={quiet.end} onChange={(event) => event.target.value && event.target.value !== quiet.start && save({ quietHours: { ...quiet, end: event.target.value } })} />
            </label>
          </span>
        </li>
      )}
    </Group>
  );
}

export function YouScreen() {
  const session = useSession();
  const [note, setNote] = useState(null);
  const { save, busy, data } = useAccountSetting(setNote);
  const phoneZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = useMemo(() => {
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    return [...new Set([data?.tz, phoneZone, ...all].filter(Boolean))].sort();
  }, [data?.tz, phoneZone]);
  const alone = Boolean(session.data) && !session.data.space?.id;

  return (
    <Screen title={alone ? "you" : "time zone"} artOver={<Hands zone={data?.tz ?? phoneZone} />}>
      <Group note="it says when your day starts, and when things you plan arrive. your phone keeps it right by itself, also on a trip, until you pick one here.">
        <li className="app-row me-row">
          <label className="me-row__field">
            <span className="me-row__label">time zone</span>
            <select value={data?.tz ?? ""} onChange={(event) => save({ tz: event.target.value })} disabled={busy}>
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </label>
        </li>
        {data?.tz && data.tz !== phoneZone && <Row onClick={() => save({ tz: phoneZone })} icon="clock" tone="sky" label={`use this phone’s (${phoneZone.replace(/_/g, " ")})`} />}
      </Group>
      {alone && <QuietHours onNote={setNote} />}
      <Note tone="error">{note}</Note>
    </Screen>
  );
}

/**
 * Locked notifications (ENCRYPTION.md decision 5) and the Face ID lock: each person's own, off by
 * default, kept with the account (PATCH /account) so every one of their phones follows. Locked
 * notifications go into this phone's core too, which its notification extension and widgets read:
 * "something new ♡", cards behind Face ID, neutral widgets.
 */
export function LockedNotifications({ onNote }) {
  const queryClient = useQueryClient();
  const account = useAccount();
  const save = useMutation({
    mutationFn: async (change) => {
      const next = await api("/account", { method: "PATCH", body: change });
      if (typeof change.lockedNotifications === "boolean") await defaultCore().setLockedNotifications(change.lockedNotifications);
      if (typeof change.appLock === "boolean") rememberAppLock(change.appLock);
      return next;
    },
    onSuccess: (next) => {
      queryClient.setQueryData(accountKey, next);
      onNote(null);
    },
    onError: (error) => onNote(messageOf(error)),
  });
  const busy = account.isPending || save.isPending;
  return (
    <Group title="locked, if you like" note="with either on, the app switcher shows a cover, not the app. both are yours alone, on all your phones.">
      <SwitchRow
        icon="lock"
        tone="lilac"
        label="locked notifications"
        hint="they only say “something new ♡”. a card needs Face ID before it opens, and the widgets don’t show what came"
        checked={account.data?.lockedNotifications === true}
        disabled={busy}
        onChange={(on) => save.mutate({ lockedNotifications: on })}
      />
      <SwitchRow icon="faceid" tone="sky" label="lock with Face ID" hint="ilov3u asks for Face ID each time it opens" checked={account.data?.appLock === true} disabled={busy} onChange={(on) => save.mutate({ appLock: on })} />
    </Group>
  );
}

// ---------- Devices ----------

const devicesKey = ["devices"];

export function DevicesScreen() {
  const queryClient = useQueryClient();
  const devices = useQuery({ queryKey: devicesKey, queryFn: () => api("/devices"), meta: { persist: false } });
  const [removing, setRemoving] = useState(null);
  const [others, setOthers] = useState(false);
  const [note, setNote] = useState(null);

  // The server stops delivering to it at once; this phone's core removes it from the space's group.
  const removeFromGroup = async (ids) => {
    if (!coreAvailable()) return;
    for (const id of ids) await defaultCore().removeDevice(id).catch(() => {});
  };

  const list = devices.data?.devices ?? [];
  return (
    <Screen title="devices">
      <Group title="signed in" note="up to five devices. removing one signs it out and takes it out of your space. one not opened for 30 days leaves your space by itself, and rejoins when it’s opened.">
        {devices.isPending && <Row label="one moment…" />}
        {devices.isError && <Row label={messageOf(devices.error)} />}
        {list.map((device) => (
          <Row
            key={device.id}
            icon={deviceIcon(device)}
            tone={device.thisDevice ? "lilac" : "sky"}
            label={device.label || (device.platform === "ios" ? "iPhone" : "a device")}
            hint={deviceHint(device)}
            onClick={device.thisDevice ? undefined : () => setRemoving(device)}
            does={device.thisDevice ? "" : "remove"}
          />
        ))}
      </Group>
      {list.length > 1 && (
        <Group>
          <Row onClick={() => setOthers(true)} icon="phones" tone="plum" label="sign out every other device" danger />
        </Group>
      )}
      <Note>{note}</Note>

      <EditSheet
        open={Boolean(removing)}
        title="remove this device?"
        variant="set-ask"
        onClose={() => setRemoving(null)}
        saveLabel="remove"
        onSave={async () => {
          await api(`/devices/${removing.id}`, { method: "DELETE" });
          await removeFromGroup([removing.id]);
          await queryClient.invalidateQueries({ queryKey: devicesKey });
          setNote("removed.");
        }}
      >
        <p className="me-sheet-text">it’s signed out, can’t read anything new in your space, and erases its copy the next time it’s online.</p>
      </EditSheet>
      <EditSheet
        open={others}
        title="sign out every other device?"
        variant="set-ask"
        onClose={() => setOthers(false)}
        saveLabel="sign them out"
        onSave={async () => {
          const { signedOut = [] } = await api("/devices/signout-others", { method: "POST", body: {} });
          await removeFromGroup(signedOut);
          await queryClient.invalidateQueries({ queryKey: devicesKey });
          setNote("every other device is signed out. this one stays.");
        }}
      >
        <p className="me-sheet-text">every other phone, tablet or browser signs out and leaves your space. this phone stays signed in.</p>
      </EditSheet>
    </Screen>
  );
}

// ---------- Space ----------

// What a note on the Space screen was written for (SpaceScreen).
const spaceStateOf = (space) => `${space?.id ?? ""}:${space?.status ?? ""}:${space?.closedAt ?? ""}:${Boolean(space?.reopenRequested)}`;

export function SpaceScreen() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // While it's open, the partner leaving or asking to reopen shows within 15 seconds.
  const life = useSpaceLife({ poll: 15_000 });
  const space = life.data?.space ?? null;
  const [card, setCard] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [block, setBlock] = useState(false);
  // A note belongs to the space's state it was written for: once the partner changes that state
  // (leaving, asking, deleting their account), the note no longer applies and isn't shown.
  const [note, setNoteFor] = useState(null);
  const setNote = (text) => setNoteFor(text ? { text, state: spaceStateOf(queryClient.getQueryData(spaceLifeKey)?.space) } : null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    let live = true;
    partnerCard({ fresh: true }).then((found) => live && setCard(found));
    return () => {
      live = false;
    };
  }, [space?.status]);

  const settle = async () => {
    await queryClient.invalidateQueries({ queryKey: spaceLifeKey });
    queryClient.setQueryData(sessionKey, sessionOnly(await api("/session")));
  };
  const act = async (name, task, done) => {
    setBusy(name);
    setNote(null);
    try {
      await task();
      haptic("success");
      await settle();
      if (done) setNote(done);
    } catch (error) {
      setNote(messageOf(error));
    } finally {
      setBusy(null);
    }
  };

  const blocks = useBlocks();
  if (life.isPending) return <Screen title="our space" />;
  if (!space)
    return (
      <Screen title="our space">
        <Group note="you’re not in a space right now. make or open an invite from the first page.">
          <Row to="/world" icon="home" tone="lilac" label="go to pairing" />
        </Group>
      </Screen>
    );

  const closing = space.status === "closing";
  return (
    <Screen title="our space" artData={{ shut: closing }} subtitle={card?.name ? `with ${card.name}` : "with your partner"}>
      {closing ? (
        <Group
          title="closed"
          note={`${space.closedByUs ? "ilov3u closed it after a report" : space.leftByMe ? "you left" : "your partner left"} on ${when(space.closedAt)}. it’s read-only, and the server deletes it on ${when(space.deleteAfter)}. what you’ve opened stays on this phone until you delete it (in “your data”).`}
        >
          {space.leftByMe && space.canReopen && !space.reopenRequested && (
            <Row onClick={() => act("ask", askToReopen, "asked. your partner can accept it until the space is deleted.")} icon="heart" tone="pink" label={busy === "ask" ? "asking…" : "ask to reopen the space"} />
          )}
          {space.leftByMe && space.reopenRequested && <Row icon="heart" tone="pink" label="you asked to reopen it" hint="waiting for your partner" />}
          {/* lists/100 A8 (the legal audit's gap 10): whoever was left can block too, without leaving. */}
          {space.partner?.id && !blocks.data?.some((b) => b.userId === space.partner.id) && (
            <Row
              onClick={() => act("block", () => api("/blocks", { method: "POST", body: { userId: space.partner.id } }).then(() => blocks.refetch()), `${card?.name ?? "they"} can’t invite you or pair with you again.`)}
              icon="block"
              tone="plum"
              label={busy === "block" ? "blocking…" : `block ${card?.name ?? "your partner"}`}
              hint="they can’t invite you or pair with you again"
              danger
            />
          )}
          {!space.leftByMe && space.reopenRequested && (
            <>
              <Row onClick={() => act("accept", acceptReopen, "the space is open again.")} icon="heart" tone="pink" label={busy === "accept" ? "reopening…" : "accept: reopen the space"} hint="your partner asked to undo leaving" />
              <Row onClick={() => act("decline", declineReopen, "declined.")} icon="door" tone="plum" label="decline" />
            </>
          )}
        </Group>
      ) : (
        <Group title="your space">
          <Row to="/world/me/safety" icon="shield" tone="mint" label="safety code" hint="see that it’s really you two" />
          <Row to="/world/me/recovery" icon="key" tone="butter" label="recovery code" hint="your spare key, if every phone is gone" />
        </Group>
      )}
      <Group>
        <Row to="/world/me/report" icon="flag" tone="peach" label="report something" />
        <Row to="/world/me/blocked" icon="block" tone="sky" label="people you’ve blocked" detail={blocks.data?.length ? String(blocks.data.length) : ""} />
        {!closing && <Row onClick={() => setLeaving(true)} icon="door" tone="plum" label="leave the space" danger />}
      </Group>
      <Note>{note?.state === spaceStateOf(space) ? note.text : null}</Note>

      <EditSheet
        open={leaving}
        title="leave the space?"
        variant="set-ask"
        onClose={() => setLeaving(false)}
        saveLabel="leave"
        onSave={async () => {
          const confirmed = await confirmItsYou("Confirm it’s you to leave the space");
          if (!confirmed) return false;
          await leaveTheSpace({ block });
          haptic("success");
          await settle();
          setNote(block ? "you left, and your partner can’t invite you again." : "you left the space.");
        }}
      >
        <ul className="me-sheet-list">
          <li>each of you keeps what’s on your own phone.</li>
          <li>the space closes now, for both of you.</li>
          <li>the server deletes it in 7 days. until then you can undo it, if your partner agrees.</li>
        </ul>
        <EditField label="also block" hint="your partner can’t invite you or pair with you again, and nothing more reaches you from them.">
          <input type="checkbox" role="switch" className="me-switch" checked={block} onChange={(event) => setBlock(event.target.checked)} />
        </EditField>
        <button type="button" className="me-sheet-link" onClick={() => navigate("/world/me/report?then=leave")}>
          report something first
        </button>
      </EditSheet>
    </Screen>
  );
}

// ---------- Blocks (lists/100 A8; the legal audit's gap 10) ----------

const blocksKey = ["me", "blocks"];

/** The people this person has blocked: [{ userId, createdAt }]. */
export function useBlocks() {
  return useQuery({ queryKey: blocksKey, queryFn: async () => (await api("/blocks")).blocked ?? [], staleTime: 60_000, meta: { persist: false } });
}

/**
 * Everyone this person has blocked, each with "unblock". The server knows them only by account, so
 * a name shows only for the partner this phone still knows.
 */
export function BlockedScreen() {
  const blocks = useBlocks();
  const life = useSpaceLife();
  const partnerId = life.data?.space?.partner?.id ?? null;
  const queryClient = useQueryClient();
  const [card, setCard] = useState(null);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);
  useEffect(() => {
    let live = true;
    partnerCard().then((found) => live && setCard(found)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const unblock = async (userId) => {
    setBusy(userId);
    setNote(null);
    try {
      await api(`/blocks/${userId}`, { method: "DELETE" });
      haptic("success");
      await queryClient.invalidateQueries({ queryKey: blocksKey });
      setNote("unblocked. they can invite you again.");
    } catch (error) {
      setNote(messageOf(error));
    } finally {
      setBusy(null);
    }
  };
  const list = blocks.data ?? [];
  return (
    <Screen title="people you’ve blocked">
      {/* (A list that couldn't be read isn't an empty one.) */}
      {!list.length && <Note tone={blocks.isError ? "error" : undefined}>{blocks.isPending ? "one moment…" : blocks.isError ? messageOf(blocks.error) : "you haven’t blocked anyone."}</Note>}
      {list.length > 0 && <Group note="someone you’ve blocked can’t invite you, pair with you or reach you. unblocking doesn’t bring back a space.">
        {list.map((b) => (
          <Row
            key={b.userId}
            onClick={() => unblock(b.userId)}
            icon="block"
            tone="plum"
            label={partnerId === b.userId && card?.name ? card.name : "someone you blocked"}
            hint={`since ${when(b.createdAt)}`}
            does={busy === b.userId ? "unblocking…" : "unblock"}
          />
        ))}
      </Group>}
      <Note>{note}</Note>
    </Screen>
  );
}

export function SafetyScreen() {
  const navigate = useNavigate();
  return <SafetyCode onDone={() => navigate("/world/me/space")} />;
}

export function RecoveryScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const account = useAccount();
  const [making, setMaking] = useState(false);
  const [note, setNote] = useState(null);
  // request 445 A2: the spare key that waited while they joined (FinishSetup.jsx): made here, the first time.
  if (coreAvailable() && account.data && !account.data.hasRecovery)
    return (
      <RecoveryStep
        onBack={() => navigate(-1)}
        onDone={async () => {
          await queryClient.invalidateQueries({ queryKey: accountKey });
          navigate("/world", { replace: true });
        }}
      />
    );
  if (making)
    return (
      <RecoveryStep
        again
        onBack={() => setMaking(false)}
        onDone={() => {
          setMaking(false);
          setNote("your new recovery code is set. the old one no longer works.");
        }}
      />
    );
  return (
    <Screen title="recovery code" subtitle="it brings your keys and your space’s history to a new phone if every old one is gone.">
      <Group note="if it’s in iCloud Keychain, any iPhone on your Apple ID gets it by itself.">
        <Row
          onClick={() =>
            defaultCore()
              .showRecoveryCode()
              .catch((error) => setNote(error?.code === "no_recovery_code" ? "you chose to keep your code yourself, so it isn’t on this phone. you can make a new one." : messageOf(error)))
          }
          icon="key"
          tone="butter"
          label="show my recovery code"
        />
        <Row onClick={() => setMaking(true)} icon="again" tone="butter" label="make a new recovery code" hint="the old one stops working" />
      </Group>
      <Note>{note}</Note>
    </Screen>
  );
}

// ---------- Report ----------

const REASONS = [
  { key: "harassment", label: "harassment" },
  { key: "threats", label: "threats" },
  { key: "non_consensual", label: "sexual content without consent" },
  { key: "minor_safety", label: "a minor’s safety" },
  { key: "spam", label: "spam" },
  { key: "other", label: "something else" },
];


/** A ref for an element that calls `onSeen` each time it scrolls into view (while `on`). */
function useInView(onSeen, on) {
  const latest = useRef(onSeen);
  latest.current = onSeen;
  const observer = useRef(null);
  return useCallback(
    (node) => {
      observer.current?.disconnect();
      observer.current = null;
      if (!node || !on || typeof IntersectionObserver === "undefined") return;
      observer.current = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && latest.current(), { rootMargin: "200px" });
      observer.current.observe(node);
    },
    [on],
  );
}

export function ReportScreen() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const session = useSession();
  const life = useSpaceLife();
  const served = useQuery({ queryKey: ["reports", "key"], queryFn: () => api("/reports/key"), staleTime: 600_000, meta: { persist: false } });
  // Sealed only to the key the app pins (QC6 F5); the server's answer must name the same one.
  const key = { isPending: served.isPending, data: served.data && reportKey(served.data, { production: talksToProduction(API_ORIGIN || (typeof location !== "undefined" ? location.origin : ""), BRAND.siteUrl), override: moderationOverride(import.meta.env) }) };
  // What a report can pick, a page at a time (round 12): the chat alone is thousands.
  const items = useInfiniteQuery({
    queryKey: ["core", "report-items"],
    enabled: coreAvailable(),
    queryFn: ({ pageParam }) => defaultCore().items({ kinds: [...REPORTABLE_KINDS], limit: REPORT_READ, ...(pageParam === null ? {} : { before: pageParam }) }),
    initialPageParam: null,
    getNextPageParam: (page) => (page.length < REPORT_READ ? undefined : Math.min(...page.map((item) => item.place))),
    ...fromStore(REPORTABLE_KINDS, { asleep: true }),
    notifyOnChangeProps: ["data", "isPending", "isError", "isFetching", "hasNextPage"],
  });
  // lists/100 A6: opened from a message's own menu, with that message picked (?item=<id>).
  const from = params.get("item");
  const [picked, setPicked] = useState(() => new Set(from ? [from] : []));
  const [shown, setShown] = useState(REPORT_PAGE);
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [sent, setSent] = useState(false);
  const partnerId = life.data?.space?.partner?.id ?? session.data?.partner?.id ?? null;
  const names = useNames();
  // (The message it was opened from is there at once, wherever it falls.)
  const first = useQuery({ queryKey: ["core", "report-item", from], enabled: Boolean(from) && coreAvailable(), ...fromStore([], { holds: (id) => id === from, asleep: true }), queryFn: () => defaultCore().known(from) }).data ?? null;
  const reportable = useMemo(() => {
    const seen = new Set();
    const pages = (items.data?.pages ?? []).flatMap((page) => reportableItems(page, { keep: from })).filter((item) => !seen.has(item.id) && seen.add(item.id));
    return first && !seen.has(from) ? [...pages, ...reportableItems([first])] : pages;
  }, [items.data, first, from]);
  const { hasNextPage, isFetching, isError, fetchNextPage } = items;
  useEffect(() => {
    if (reportable.length < shown + REPORT_PAGE && hasNextPage && !isFetching && !isError) fetchNextPage();
  }, [reportable.length, shown, hasNextPage, isFetching, isError]); // eslint-disable-line react-hooks/exhaustive-deps
  // The first page, more as the end comes into view; the picked message stays listed wherever it falls.
  const theirs = useMemo(() => {
    const page = reportable.slice(0, shown);
    const extra = reportable.filter((item) => picked.has(item.id) && !page.includes(item));
    return [...extra, ...page];
  }, [reportable, shown, picked]);
  const more = useInView(() => setShown((n) => n + REPORT_PAGE), shown < reportable.length);
  const then = params.get("then");

  async function send() {
    setBusy(true);
    setNote(null);
    try {
      const itemIds = withTheirEmoji([...picked], reportable);
      const { sealed, files } = await defaultCore().sealReport({ publicKey: key.data.publicKey, reportedId: partnerId, reason, note: text.trim() || undefined, itemIds });
      await api("/reports", { method: "POST", body: { reportedId: partnerId, reason, itemIds, files, sealed } });
      haptic("success");
      setSent(true);
    } catch (error) {
      setNote(messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  if (key.isPending) return <Screen title="report" />;
  if (key.data?.mismatch)
    return (
      <Screen title="report">
        <Group note="reporting is paused: the server offered a key this app doesn’t trust, so nothing was sealed. please update ilov3u. if you’re in danger now, contact your local emergency services.">
          <Row onClick={() => navigate(-1)} label="back" />
        </Group>
      </Screen>
    );
  if (!key.data?.available)
    return (
      <Screen title="report">
        <Group note="reporting isn’t available yet. it opens before ilov3u is in the App Store. if you’re in danger now, contact your local emergency services.">
          <Row onClick={() => navigate(-1)} label="back" />
        </Group>
      </Screen>
    );
  if (!partnerId)
    return (
      <Screen title="report">
        <Group note="there’s nobody to report: you’re not in a space.">
          <Row onClick={() => navigate(-1)} label="back" />
        </Group>
      </Screen>
    );
  if (sent)
    return (
      <Screen title="report">
        <Group note="sent. only the person who reviews reports can open it; our server can’t read it. thank you for telling us.">
          {then === "leave" ? <Row to="/world/me/space" icon="heart" tone="pink" label="back to leaving" /> : <Row onClick={() => navigate(-1)} label="done" />}
        </Group>
      </Screen>
    );
  return (
    <Screen title="report" subtitle="what you pick is sealed on this phone for the person who reviews reports. our server can’t read it.">
      <Group title="what happened">
        {REASONS.map((option) => (
          <li key={option.key} className="app-row me-row me-row--switch">
            <label className="me-row__switch-label">
              <span className="app-row__text">
                <span className="me-row__label">{option.label}</span>
              </span>
              <input type="radio" name="report-reason" checked={reason === option.key} onChange={() => setReason(option.key)} />
            </label>
          </li>
        ))}
      </Group>
      <Group title="which messages, photos or letters" note={`${picked.size} picked, up to ${REPORT_ITEMS_MAX}. they go with their keys, so they can be checked against what the server holds; photos and videos go too (up to ${REPORT_FILES_MAX} files), sealed again on this phone for the report.`}>
        {!coreAvailable() && <Row label="picking items needs the iPhone app." />}
        {theirs.length === 0 && items.isSuccess && !hasNextPage && <Row label="nothing from your partner on this phone." />}
        {theirs.map((item) => (
          <li key={item.id} className="app-row me-row me-row--switch">
            <label className="me-row__switch-label">
              <span className="app-row__text">
                <span className="me-row__label">{reportItemLabel(item)}</span>
                <small>{clockFormat({ day: "numeric", month: "short" }).format(new Date(item.createdAt * 1000)).toLowerCase()}</small>
              </span>
              <input
                type="checkbox"
                checked={picked.has(item.id)}
                disabled={!picked.has(item.id) && picked.size >= REPORT_ITEMS_MAX}
                onChange={(event) =>
                  setPicked((now) => {
                    const next = new Set(now);
                    if (event.target.checked) next.add(item.id);
                    else next.delete(item.id);
                    return next;
                  })
                }
              />
            </label>
          </li>
        ))}
        {shown < reportable.length && (
          <li ref={more} className="app-row me-row">
            <button type="button" className="me-row__more" onClick={() => setShown((n) => n + REPORT_PAGE)}>
              show older
            </button>
          </li>
        )}
      </Group>
      <Group title="anything to add">
        <li className="app-row me-row">
          <textarea className="me-row__note" rows={4} maxLength={2000} value={text} onChange={(event) => setText(event.target.value)} aria-label="a note (optional)" />
        </li>
      </Group>
      <Group title="what’s sent" note="nothing goes until you tap send, and each report is sent on its own.">
        {reportSummary({ reasonLabel: REASONS.find((option) => option.key === reason)?.label ?? null, picked: picked.size, note: text, myName: names.myName, partnerName: names.partner }).map((line) => (
          <Row key={line} label={line} />
        ))}
      </Group>
      <Group>
        <Row onClick={busy || !reason || !coreAvailable() ? undefined : send} icon="flag" tone="peach" label={busy ? "sending…" : "send the report"} hint={!reason ? "pick what happened first" : ""} />
      </Group>
      <Note tone="error">{note}</Note>
      <PageRows links={[{ name: "terms", section: 7, label: "what happens after a report" }, { name: "support", label: "help & contact" }]} />
    </Screen>
  );
}

// ---------- Privacy, terms & help (lists/100 B) ----------

/**
 * Rows that open a page in the app at a section (LEGAL-IN-APP.md section 3): the report screen
 * (terms 7, help), the delete screen (privacy 6), next hug (privacy 5). `links`: [{ name, section,
 * label }]. A page not published yet has no row (#276; help too since #359, lists/113).
 */
export function PageRows({ links, note }) {
  const [open, setOpen] = useState(null);
  const pages = usePagesPublished();
  const shown = links.filter((l) => pages[l.name]);
  if (!shown.length) return null;
  return (
    <>
      <Group note={note}>
        {shown.map((l) => (
          <Row key={`${l.name}-${l.section ?? ""}`} onClick={() => setOpen(l)} icon={l.name === "support" ? "letter" : "paper"} tone="lilac" label={l.label} />
        ))}
      </Group>
      <LegalSheet name={open?.name ?? null} section={open?.section ?? null} onClose={() => setOpen(null)} />
    </>
  );
}

/** The three pages, each read in the app (LegalSheet), never on the website. */
export function LegalScreen() {
  const [page, setPage] = useState(null);
  // a page that isn't published yet (the owner's details unset) has no row; help too (#359).
  const pages = usePagesPublished();
  const legal = pages.privacy && pages.terms && pages.support;
  return (
    <Screen title="privacy, terms & help">
      <Group note={legal ? "the same text as on ilov3u.love, kept on this phone so it opens without a connection." : "the privacy policy, terms and help appear here once they’re published."}>
        {pages.privacy && <Row onClick={() => setPage("privacy")} icon="shield" tone="mint" label="Privacy Policy" hint="what we can and can’t see" />}
        {pages.terms && <Row onClick={() => setPage("terms")} icon="paper" tone="butter" label="Terms of Use" />}
        {pages.support && <Row onClick={() => setPage("support")} icon="letter" tone="lilac" label="Help & contact" hint="contact us, and how things work" />}
      </Group>
      <LegalSheet name={page} onClose={() => setPage(null)} />
    </Screen>
  );
}

// ---------- Your data ----------

/** What this phone has opened, as a zip (ACCOUNTS.md section 7): one JSON file per item and an index. */
export async function openedZip() {
  // (An answer to a daily question that's still covered here stays covered in the zip.)
  const items = withoutCovered(await defaultCore().items()).filter((item) => item.state === "open" || item.state === "viewed");
  const files = items.map((item) => ({ name: `items/${item.kind ?? "item"}-${item.id}.json`, data: JSON.stringify({ id: item.id, kind: item.kind, mine: item.mine, createdAt: new Date(item.createdAt * 1000).toISOString(), body: item.body, media: item.media }, null, 2) }));
  // The iPhone app adds the photos, videos and voice notes (CorePlugin.exportOpened); this one is the web's.
  files.unshift({ name: "README.txt", data: "What this phone had opened in ilov3u, one file per item.\n" });
  return makeZip(files);
}

/** lists/100 A7: the iPhone app makes the zip natively, with the files; elsewhere, the items only. */
async function saveWhatsHere() {
  if (toolsAvailable()) {
    const { missing = 0 } = (await defaultCore().exportOpened()) ?? {};
    if (missing > 0) throw new Error(`${missing} file${missing === 1 ? "" : "s"} couldn’t be fetched. the rest are in the zip.`);
    return;
  }
  await saveFile({ name: "ilov3u-on-this-phone.zip", base64: toBase64(await openedZip()) });
}

function saveFile({ name, base64, text }) {
  if (toolsAvailable()) return share({ file: base64 ? { name, base64 } : { name, text } });
  const blob = base64 ? new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))]) : new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return Promise.resolve(true);
}

export function DataScreen() {
  const life = useSpaceLife();
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);
  const [erasing, setErasing] = useState(false);
  const active = life.data?.space?.status === "active";
  const run = async (name, task) => {
    setBusy(name);
    setNote(null);
    try {
      await task();
    } catch (error) {
      setNote(messageOf(error));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Screen title="your data">
      <Group title="from our server" note="your account’s own records as a file (JSON): sign-ins, devices, settings. your space’s content isn’t in it: our server can’t read it.">
        <Row onClick={() => run("export", async () => saveFile({ name: "ilov3u-account.json", text: JSON.stringify(await api("/account/export"), null, 2) }))} icon="save" tone="mint" label={busy === "export" ? "preparing…" : "download your account data"} />
      </Group>
      <Group title="on this phone" note="a zip of everything this phone has opened, with its photos, videos and voice notes, made right here.">
        <Row
          onClick={coreAvailable() ? () => run("zip", saveWhatsHere) : undefined}
          icon="save"
          tone="peach"
          label={busy === "zip" ? "making the zip…" : "save what’s on this phone"}
          hint={coreAvailable() ? "" : "in the iPhone app"}
        />
        {!active && coreAvailable() && <Row onClick={() => setErasing(true)} icon="bin" tone="plum" label="delete what’s on this phone" danger />}
      </Group>
      <Note>{note}</Note>
      <EditSheet
        open={erasing}
        title="delete what’s on this phone?"
        variant="set-ask"
        onClose={() => setErasing(false)}
        saveLabel="delete"
        onSave={async () => {
          await deleteThisPhonesCopy();
          setNote("deleted from this phone.");
        }}
      >
        <p className="me-sheet-text">everything this phone opened from your last space goes. this can’t be undone.</p>
      </EditSheet>
    </Screen>
  );
}

// ---------- Delete account ----------

export function DeleteScreen() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const account = useAccount();
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);
  const methods = [
    ...(account.data?.signIn?.apple ? [{ key: "apple", label: "sign in with Apple again" }] : []),
    // QC6 F6: with Sign in with Apple, only Apple's fresh sign-in deletes (its code revokes Apple's
    // token); a passkey is offered only to an account without Apple.
    ...(account.data?.signIn?.passkeys && !account.data?.signIn?.apple ? [{ key: "passkey", label: "use your passkey" }] : []),
    ...(import.meta.env.DEV ? [{ key: "dev", label: "confirm (development)" }] : []),
  ];

  async function prove(method) {
    setBusy(method);
    setNote(null);
    try {
      setProof(await freshProof(method));
    } catch (error) {
      if (!isCancelled(error)) setNote(messageOf(error));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen title="delete account">
      <StillPaying />
      <Group
        note="if you’re in a space, it closes for both of you. your sign-ins, devices, keys and backups are deleted at once; the last of it goes when the space does, in 7 days, and your account with it. what your partner already opened stays on their phone. reports and blocks stay. this can’t be undone."
      >
        {methods.length === 0 && <Row label={account.isPending ? "one moment…" : "sign in again first."} />}
        {methods.map((method) => (
          <Row key={method.key} onClick={busy ? undefined : () => prove(method.key)} icon="key" tone="plum" label={busy === method.key ? "checking…" : method.label} hint="first, show it’s you" />
        ))}
      </Group>
      <Note tone="error">{note}</Note>
      <EditSheet
        open={Boolean(proof)}
        title="delete your account?"
        variant="set-ask"
        onClose={() => setProof(null)}
        saveLabel="delete my account"
        onSave={async () => {
          await deleteAccount(proof);
          await forgetSession(queryClient);
          navigate("/", { replace: true });
        }}
      >
        <p className="me-sheet-text">your account and everything ilov3u keeps for it is deleted, on our server and on this phone. if you’re in a space, the last of it goes when the space does, in 7 days. reports and blocks stay. you can make a new account later, but nothing comes back.</p>
      </EditSheet>
      <PageRows links={[{ name: "privacy", section: 6, label: "what deleting removes, and what stays" }]} />
    </Screen>
  );
}
