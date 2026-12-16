import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { accessExpiring, api, putBackKeptSession, refresh, sessionEndReason, sessionEndedFor, sessionPaused, sessionTokens, setSessionTokens } from "./api.js";
import { clearPersistedCache } from "./persist.js";
import { forgetThisPhone, isNativeApp } from "./native.js";
import { deviceUser, setDeviceUser } from "./deviceUser.js";
import { devSignIn } from "./auth.js";
import { forgetCoreStart, signOutHere, storeKeptForSomeoneElse, wipeThisPhone } from "./account.js";
import { dropAnswers, keepAnswer, keptCurrent, keptFirst, staleAfter } from "./firstFrame.js";
import { forgetGames } from "./keptGames.js";
import { NOBODY, makePeople } from "../../shared/people.js";
import { zoneOf } from "../../shared/time.js";
import { DEFAULT_HOURS } from "../../shared/surprise.js";

export const sessionKey = ["session"];

// The app in a space opens with the session as this phone last heard it (lib/firstFrame.js); the
// catch-up right behind it brings the news, or ends it.
const readSession = keptFirst("session", () => api("/session").then(sessionOnly));

/**
 * The signed-in session: `me` ({ id, seat }), `partner` ({ id, seat } or null before they join) and
 * `space` ({ id }, null between spaces).
 */
export function useSession() {
  const query = useQuery({
    queryKey: sessionKey,
    queryFn: readSession,
    staleTime: staleAfter(60_000),
    // Coming back to the app is when a session is most likely to have ended elsewhere (in a space,
    // the one catch-up asks: lib/comeBack.js).
    refetchOnWindowFocus: () => !keptCurrent(),
  });
  // What this device keeps is kept per person (lib/deviceUser.js); a session restored from the
  // persisted cache names them before anything reads its stores.
  setDeviceUser(query.data?.me?.id ?? null);
  return query;
}

/** The session body to keep in the query cache: never the bearer token (the cache may be persisted). */
export function sessionOnly({ me = null, partner = null, space = null } = {}) {
  setDeviceUser(me?.id ?? null);
  const session = { me, partner, space };
  if (me?.id) keepAnswer(me.id, "session", session);
  return session;
}

/** Whether a session body is a signed-in person. */
export const isSignedIn = (data) => Boolean(data?.me?.id);

/**
 * The two people of this space as this phone sees them (shared/people.js): `me`, `partner` (null
 * until they join), `isMe(id)`, `whose(id)` ("me" or "partner"), `otherOf(id)`. Screens lay out by
 * person, never by seat: a seat only orders turns and picks colours, through people.js.
 */
export function usePeople() {
  const data = useSession().data;
  const me = data?.me ?? null;
  const partner = data?.partner ?? null;
  return useMemo(() => makePeople({ me, partner }) ?? NOBODY, [me, partner]);
}

/** This phone's own zone (the partner's stand-in until the server knows theirs). */
const ownZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/**
 * The partner's clock (phase 4c), from the space data: `tz`, their zone (else this phone's own),
 * `hours`, the space's notification hours, and `quiet`, their quiet hours (`{ start, end }` or null;
 * phase 5a). A dated letter opens at their midnight, and a "surprise me" note's moment is picked
 * here (shared/surprise.js); a scheduled note or a surprise is moved past their quiet hours here too
 * (shared/quietHours.js sendAtFor). The server never asks why.
 */
export function usePartnerClock() {
  const data = useSession().data;
  const tz = data?.partner?.tz ?? null;
  const hours = data?.space?.notificationHours ?? null;
  const start = data?.partner?.quiet?.start ?? null;
  const end = data?.partner?.quiet?.end ?? null;
  return useMemo(
    () => ({ tz: zoneOf(tz ?? ownZone()), hours: hours ?? DEFAULT_HOURS, quiet: start && end ? { start, end } : null }),
    [tz, hours, start, end],
  );
}

/**
 * Forgets the session and shows the sign-in again. A session ended elsewhere (this device signed
 * out from another, the account deleted, or a token used twice: `sessionEndReason()` "revoked"; or
 * the account suspended with --erase: "suspended") also erases what this phone kept; one that
 * simply ran out keeps it for the next sign-in. A paused account (#352: suspended, without --erase)
 * keeps its tokens and everything the phone holds: only the screens and their cached copy go, and
 * the sign-in screen shows our words until it's lifted.
 */
export function forgetSession(queryClient) {
  // The refresh's own answer and a refused request can both ask at once: one forgetting for both.
  forgetting ??= forgetNow(queryClient).finally(() => {
    forgetting = null;
  });
  return forgetting;
}
let forgetting = null;

async function forgetNow(queryClient) {
  const user = deviceUser() ?? sessionEndedFor();
  const reason = sessionEndReason();
  const paused = Boolean(sessionPaused());
  window.dispatchEvent(new Event("ilov3u:locked"));
  await queryClient.cancelQueries();
  // Keep the session query so mounted providers receive the locked state.
  // Removing it first leaves their observers attached to the old record.
  queryClient.setQueryData(sessionKey, sessionOnly());
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
  // The copy kept for the screens goes; then the session's tokens, unless it's only paused.
  await clearPersistedCache();
  if (paused) return;
  dropAnswers(user);
  await setSessionTokens(null, { reason });
  // Signed out on purpose: the games' unsent moves and rounds go (request 481 A).
  if (reason === "signout") forgetGames(user);
  // A suspension with --erase ends the session the same way (act.mjs and the moderation guide say
  // so): the store goes; the account keys stay in this phone's Keychain. #354: only a store that's
  // this person's own: one kept for someone else (a new sign-in on their phone, still asked about)
  // stays until that's answered.
  if (reason === "revoked" || reason === "suspended") await wipeThisPhone(user, { coreStore: !(await storeKeptForSomeoneElse(user)) });
}

/**
 * #354 "go back" (AccountGate's SomeoneElsesPhone): this sign-in found someone else's ilov3u on the
 * phone and the person backs out. The new session ends on the server and its device row goes with
 * it (POST /auth/signout { undo: true }: nothing was made with it yet), then here, and the sign-in
 * shows again. Nothing this phone keeps is touched: the store stays for whoever it belongs to, and
 * so does their session (#359 2b, lib/api.js putBackKeptSession): a paused one is the phone's again,
 * one that ran out is sent back with their next sign-in, so they carry on as the same device.
 * Throws when the server couldn't be reached (the sheet stays and says so).
 */
export async function goBackFromSignIn(queryClient) {
  // Nothing of this session asks the server again meanwhile.
  await queryClient.cancelQueries();
  if (accessExpiring()) await refresh();
  try {
    await api("/auth/signout", { method: "POST", body: { undo: true } });
  } catch (error) {
    // Already ended on the server (a 401): nothing is left there to undo.
    if (error?.status !== 401) throw error;
  }
  forgetCoreStart();
  queryClient.setQueryData(sessionKey, sessionOnly());
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
  await clearPersistedCache();
  await putBackKeptSession();
}

/** A request the server turned away because the session ended (and its refresh was refused). */
export const isSessionEnded = (error) => error?.status === 401 && error.code === "signed_out";

/**
 * #359 2a: whether that refusal really ended this phone's session: its refresh was refused too (the
 * session is gone, lib/api.js) or the account is paused. A refresh that couldn't reach us, or met
 * an answer that wasn't ours, ended nothing: the request just failed, and the session stays.
 */
export const sessionReallyEnded = (error) => isSessionEnded(error) && (!sessionTokens() || Boolean(sessionPaused()));

/** After any sign-in: the session's people into the query cache (the screens follow). */
export async function adoptSignIn(queryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sessionKey[0] });
  queryClient.setQueryData(sessionKey, sessionOnly(await api("/session")));
}

/**
 * The development sign-in (POST /auth/dev/sign-in, lib/auth.js): development builds only, to open
 * seat "a" or "b" of the development space, or a brand-new person (`"new"`). Production answers
 * 404, and release builds don't show the button.
 */
export function useDevSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    // A new person answers the age question like any sign-up; the two seats are adults already.
    mutationFn: (seat) => devSignIn(seat === "new" ? { adult: false } : { seat }),
    onSuccess: () => adoptSignIn(queryClient),
  });
}

/**
 * Signing out on purpose (lib/account.js signOutHere). request 445 A1, in the app: the session ends and
 * the device stays, with everything this phone holds, for the next sign-in here.
 */
export function useLock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      // Nothing of this session asks the server while it ends (a late 401 would refresh it).
      await queryClient.cancelQueries();
      if (isNativeApp()) await forgetThisPhone();
      await signOutHere();
    },
    onSuccess: () => forgetSession(queryClient),
  });
}
