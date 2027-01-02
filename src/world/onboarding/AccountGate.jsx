import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { accountKey, bringCardBack, coreStateKey, finishStartOver, forgetCoreStart, forgetPartnerPhoto, keptKeyFor, partnerCard, readCard, restoreKeys, saveCard, startOverKeys, shareCardInSpace, smallPicture, spaceLifeKey, startCore, useAccount, useKeptForSomeoneElse, useSpaceLife } from "../../lib/account.js";
import { api, lastSignIn, rememberSafety, rememberWayIn } from "../../lib/api.js";
import { appleNameForCard, canSignInNatively, declaredAge, freshProof, isCancelled } from "../../lib/auth.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { deviceUser, localStore } from "../../lib/deviceUser.js";
import { safetySettled } from "../../lib/ownCard.js";
import { sessionKey, sessionOnly } from "../../lib/session.js";
import { haptic, registerForPush } from "../../lib/native.js";
import { pushNotAskedYet } from "../../lib/pushQuestion.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { share, toolsAvailable } from "../../lib/tools.js";
import PairHome from "./PairHome.jsx";
import { useMeanwhile } from "./Meanwhile.jsx";
import SafetyCode from "./SafetyCode.jsx";
import { isGateSettings } from "./gateScreens.js";
import AccountNotice from "../legal/AccountNotice.jsx";
import TermsSheet from "../legal/TermsSheet.jsx";
import StepLinks from "./StepLinks.jsx";
import SomeoneElsesPhone from "./SomeoneElsesPhone.jsx";
import { arrive, beat, onTheWay, tellStage } from "./journey/journey.js";
import { Choice, Go, InviteCornerContext, putKeyboardAway, Soft, Step, Wrong } from "./journey/ui.jsx";
import { setJoining, useJoining } from "../../lib/joining.js";
import "./Onboarding.css";
import { pointOut } from "../../shared/missing/missing.js";
import { PLUS_ON } from "../../../shared/limits.js";
import { useFirstOffer } from "../plus/firstOffer.js";

// #344 B1: settings without a space, its own chunk (it draws Us → Settings' account screens).
const GateSettings = lazy(() => import("./GateSettings.jsx"));
// Free and plus side by side, once, before the invite (plus/firstOffer.js says why there). With plus off it isn't in the build.
const FirstOffer = PLUS_ON ? lazy(() => import("../plus/First.jsx")) : null;

/**
 * #344 B1: the steps before pairing (the age, the keys, the recovery code, the name) carry
 * "privacy, terms & help" and "sign out" under what they ask (StepLinks.jsx).
 */
const StepLinksOn = createContext(false);
const step = (node) => <StepLinksOn.Provider value>{node}</StepLinksOn.Provider>;

/**
 * One onboarding screen: a step of the first-run journey (journey/ui.jsx), with the quiet links under
 * it. `foot` is its main button and whatever goes with it; `children` is what's asked above that.
 */
export function Screen({ children, foot, onSkip, skip = "not now", onTop, top, busy = false, className = "", ...step }) {
  const links = useContext(StepLinksOn);
  return (
    <Step
      {...step}
      className={`onboard ${className}`}
      busy={busy}
      onSkip={onTop}
      skip={top}
      foot={
        foot || onSkip || links ? (
          <>
            {foot}
            {onSkip && (
              <button type="button" className="fr-way" onClick={onSkip} disabled={busy}>
                {skip}
              </button>
            )}
            {/* Their place is kept while the step is busy, so nothing moves. */}
            {links && <div className="onboard__under">{links && !busy && <StepLinks />}</div>}
          </>
        ) : null
      }
    >
      {children}
    </Step>
  );
}

export function Problem({ error, retry, title = "that [didn’t work]" }) {
  return (
    <Screen
      act="untied"
      title={title}
      how="rise"
      line={error?.message && error.status ? error.message : "check your internet connection, then try again."}
      foot={<Go onClick={retry}>try again</Go>}
    >
      {import.meta.env.DEV && error && (
        <p className="app-signin__fine" data-dev-detail>
          {`development: ${error.code ?? error.status ?? "error"}: ${error.message ?? ""}`}
        </p>
      )}
    </Screen>
  );
}

/** Something is loading. A short one is never shown: the step before it holds (journey.js). */
const Waiting = ({ line, title = "one moment", act = "keys", how = "rise", at, least }) => (
  <Screen title={title} act={act} detail={{ hour: new Date().getHours() }} how={how} at={at} wait={least ?? true}>
    <p className="app-signin__line" role="status">
      {line}
    </p>
  </Screen>
);

/** Both in the space: your person hops onto the bench while the phones finish setting it up. */
const BothHere = () => <Waiting act="here" at={5} title="you’re both [here]!" how="sticker" line="setting up your space…" least={2600} />;

/**
 * The same, on a phone iOS hasn't asked about notifications yet (the one who joined): now it's worth something, and the
 * space is being made meanwhile. One button, and iOS's own question does the asking, as after an invite (PairHome.jsx).
 */
const BothHereAsking = ({ busy, onAsk }) => (
  <Screen
    key="asking"
    act="here"
    detail={{ hour: new Date().getHours() }}
    at={5}
    title="you’re both [here]!"
    how="sticker"
    line="with notifications on, you’ll know the moment they think of you."
    busy={busy}
    foot={
      <Go busy={busy} said="setting up your space…" disabled={busy} onClick={onAsk}>
        continue
      </Go>
    }
  />
);

/** ...and their phone isn't open just now: a word to them, and small things to do meanwhile. */
function AlmostThere() {
  const { step: doing, tiles } = useMeanwhile();
  if (doing) return doing;
  return (
    <Screen
      key="almost"
      act="setting"
      detail={{ hour: new Date().getHours() }}
      at={5}
      title="almost [there]"
      how="ink"
      line="your person’s phone gets your space ready the next time they open ilov3u. this moves on by itself."
      foot={toolsAvailable() && <Soft onClick={() => share({ text: "i’m in! open ilov3u for a moment, and our space is ready ♡" }).catch(() => {})}>tell them</Soft>}
    >
      {tiles}
    </Screen>
  );
}

const SAFETY_SEEN = "safety-seen";

/** request 445 A2: joining, the name Apple shared is the card (the rest is in Us → profile, later). */
function joiningCard() {
  const name = appleNameForCard();
  if (!name) return null;
  try {
    return saveCard({ name });
  } catch {
    return null;
  }
}

/**
 * Everything between signing in and the space (ACCOUNTS.md sections 1–3, 8; ENCRYPTION.md section 4),
 * in order: the age question; the core started (or, on a new phone for an account whose keys exist,
 * restored); the recovery code; the name and picture the partner will see; pairing; then, in a
 * space, the inviter's phone founding the group and, once, the safety code. `children` is the world.
 */
export default function AccountGate({ session, children }) {
  // request 445 A2: until there's a space, every step has "i have an invite" at its top left; tapped, the
  // steps that can wait (the recovery code, the name) wait, and the invite comes next.
  const joining = useJoining();
  // (Around the space too, with nothing in it: the gate stays the same one as the space arrives, and knows that
  // it was just now, on this phone.)
  return (
    <InviteCornerContext.Provider value={joining || session.space ? null : { onTap: () => setJoining(true) }}>
      <AccountGateSteps session={session} joining={joining}>
        {children}
      </AccountGateSteps>
    </InviteCornerContext.Provider>
  );
}

function AccountGateSteps({ session, joining, children }) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const account = useAccount();
  const me = session.me;
  const native = coreAvailable();
  const [core, setCore] = useState(null);
  const [card, setCard] = useState(() => readCard());
  const [attempt, setAttempt] = useState(0);
  const [paired, setPaired] = useState(false); // just now, on this phone
  const [redo, setRedo] = useState(false); // back from pairing to their name and picture
  const [unsure, setUnsure] = useState(false); // a step asked how the account is now, and there was no answer
  const ageOk = Boolean(account.data?.ageConfirmed);
  const offer = useFirstOffer({ userId: me?.id, soon: native && ageOk && core?.state === "ready", joining, space: Boolean(session.space) });
  const hasKeys = account.data?.hasKeys;

  // #354: a store this phone keeps for someone else is asked about first, before the age step or
  // the core: nothing of it goes unless "erase it and carry on" (SomeoneElsesPhone.jsx).
  const kept = useKeptForSomeoneElse(me?.id, { enabled: native });
  const keptAnswered = !native || kept.data === false;

  useEffect(() => {
    if (!ageOk || !me?.id || !keptAnswered) return undefined;
    let live = true;
    setCore(null);
    startCore({ userId: me.id, hasKeys: Boolean(hasKeys), inSpace: Boolean(session.space) })
      .then((result) => live && setCore(result))
      .catch((error) => live && setCore({ state: "error", error }));
    return () => {
      live = false;
    };
    // `hasKeys` is read once per start: it turns true as soon as the keys are made.
  }, [ageOk, me?.id, attempt, keptAnswered]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshAccount = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: accountKey });
    setUnsure(queryClient.getQueryState(accountKey)?.status === "error");
  }, [queryClient]);
  const appleAge = useAppleAge(Boolean(account.data) && !ageOk && keptAnswered, refreshAccount);

  // request 445 A2: joining without a card, the name Apple shared is it (none: "your partner" to them).
  useEffect(() => {
    if (!native || !joining || card) return;
    const made = joiningCard();
    if (made) setCard(made);
  }, [native, joining, card]);

  // Request 559: a phone signed in before this was kept learns how, for "welcome back".
  const signInWays = account.data?.signIn;
  useEffect(() => {
    if (me?.id && signInWays) rememberWayIn(me.id, signInWays);
  }, [me?.id, signInWays]);

  // A start over the server refused for waiting too long: asked about until a fresh sign-in sends it.
  const coreStatus = useQuery({
    queryKey: coreStateKey,
    enabled: native && core?.state === "ready",
    // (Nothing that comes in changes it. Each look also brings the news of what the notification extension or a widget wrote.)
    meta: { persist: false, kinds: [] },
    queryFn: () => defaultCore().status(),
    refetchInterval: ({ state }) => (state.data?.startOverReauth ? 10_000 : 60_000),
    refetchOnWindowFocus: "always",
  });

  // Locked notifications are the account's (Settings → privacy): this phone's core follows, for
  // its notification extension and widgets.
  const locked = account.data?.lockedNotifications;
  useEffect(() => {
    if (core?.state !== "ready" || typeof locked !== "boolean") return;
    defaultCore().setLockedNotifications(locked).catch(() => {});
  }, [core?.state, locked]);

  // request 445 A4: from the sign-in to the first question, one calm screen (the same element, so it
  // never enters twice): the account, the store's owner, Apple's age answer and the keys.
  const settle = <Waiting key="settle" title="one [moment]" act="keys" line="getting everything ready on your phone…" />;
  if (account.isPending) return settle;
  // Only when it's needed: nothing is known yet, or the step just done asked. A look in the background that
  // finds no connection (back from the share sheet, say) leaves them where they are.
  if (account.isError && (unsure || !account.data)) return <Problem error={account.error} retry={refreshAccount} />;
  if (native && kept.isPending) return settle;
  // The start's own refusal asks the same, if the store's owner wasn't known before it.
  if (kept.data === true || core?.state === "someone_else")
    return (
      <>
        <Waiting act="minding" line="opening…" least={1100} />
        <SomeoneElsesPhone
          onErased={() => {
            queryClient.setQueryData(keptKeyFor(me.id), false);
            forgetCoreStart();
            setCore(null);
            setAttempt((n) => n + 1);
          }}
        />
      </>
    );
  if (!ageOk && appleAge.state === "asking") return settle;
  if (!ageOk) return step(<AgeStep onDone={refreshAccount} oneTap={joining} refusedBefore={appleAge.refused} />);
  if (!core) return settle;
  if (core.state === "error")
    return (
      <Problem
        error={core.error}
        retry={() => {
          forgetCoreStart();
          setAttempt((n) => n + 1);
        }}
      />
    );
  if (core.state === "needs_restore")
    return step(
      <RestoreStep
        userId={me.id}
        signIn={account.data?.signIn}
        onDone={async (status) => {
          // Starting over deleted the old vault: the next step makes a new recovery code. Asked
          // first, so the step after that isn't shown for a moment before it.
          await refreshAccount();
          setCore({ state: "ready", status, created: false });
        }}
      />
    );
  if (native && coreStatus.data?.startOverReauth)
    return step(<StartOverAgain signIn={account.data?.signIn} onDone={() => coreStatus.refetch()} />);
  // Joining (request 445 A2): the spare key waits for the space's "finish setting up" card, as it does
  // for anyone already in a space (the card asks, the gate never stops them again).
  if (native && !account.data.hasRecovery && !joining && !session.space) return step(<RecoveryStep onDone={refreshAccount} />);
  // request 445 A1: someone already in a space never sees the first run's name step again: their card
  // went across when they paired (Us → profile changes it).
  if (native && (!card || redo) && !session.space && !joining)
    return step(
      <NameStep
        initial={card}
        from={card?.name ? "picture" : "name"}
        onDone={(made) => {
          offer.take();
          setCard(made);
          setRedo(false);
        }}
        suggested={appleNameForCard()}
        canSkip
      />,
    );
  if (!session.space)
    return (
      <>
        {isGateSettings(location.pathname) ? (
          <Suspense fallback={<Waiting line="Opening…" />}>
            <GateSettings />
          </Suspense>
        ) : (
          <PairHome
            card={card}
            joining={joining}
            onCard={setCard}
            onBack={native ? () => setRedo(true) : undefined}
            onPaired={async () => {
              setPaired(true);
              if (await pushNotAskedYet().catch(() => false)) setPaired("ask");
              const now = sessionOnly(await api("/session"));
              queryClient.setQueryData(sessionKey, now);
              // Only now, with the space in the session: earlier, a frame without it would show the
              // first run's own steps (the spare key, the name) for a moment.
              setJoining(false);
              queryClient.invalidateQueries({ queryKey: spaceLifeKey });
            }}
          />
        )}
        {FirstOffer && offer.here && (
          <Suspense fallback={null}>
            <FirstOffer userId={me.id} ahead={offer.ahead} />
          </Suspense>
        )}
        {/* #344 B1: "a message from ilov3u" and the terms' one ask reach people without a space too. */}
        <AccountNotice where="settings" />
        <TermsSheet />
      </>
    );
  return (
    <SpaceReady native={native} spaceId={session.space.id} paired={paired}>
      {children}
    </SpaceReady>
  );
}

/**
 * In a space. Until its group exists: the inviter's phone founds it (GET /space carries the
 * joiner's reply); the joiner's waits for it and then joins. Then the cards go across, and the safety
 * code is offered once. An already-founded space never waits on the network here (offline opens).
 * `paired`: just now, on this phone; "ask": and iOS hasn't asked about notifications here yet.
 */
function SpaceReady({ native, spaceId, paired, children }) {
  const queryClient = useQueryClient();
  const life = useSpaceLife({ enabled: native });
  const space = life.data?.space ?? null;
  const unfounded = native && space?.id === spaceId && space.status === "active" && !space.group?.founded;
  const [joined, setJoined] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [problem, setProblem] = useState(null);
  const [safetySeen, setSafetySeen] = useState(() => localStore.getItem(SAFETY_SEEN) === spaceId);
  const working = useRef(false);
  const reply = Boolean(life.data?.pairing?.reply);
  // The app waits for what comes before it, the space made and the safety code, instead of showing
  // itself for a moment first. Not for long, and never in a space that has had both (offline opens).
  const [arriving, setArriving] = useState(() => onTheWay() || !safetySeen);
  const [met, setMet] = useState(Boolean(paired)); // the space is being made now
  const [asked, setAsked] = useState(paired === "ask" ? false : null); // about notifications: null: nothing to ask
  useEffect(() => {
    if (paired === "ask") setAsked((was) => was ?? false);
  }, [paired]);
  useEffect(() => {
    if (unfounded) {
      setMet(true);
      setArriving(true);
      return undefined;
    }
    if (!arriving) return undefined;
    const enough = setTimeout(() => setArriving(false), 8000);
    return () => clearTimeout(enough);
  }, [arriving, unfounded]);
  // Their phone usually makes the space within a few seconds of the join: only a longer wait is
  // told as one ("almost there"). Opening the app again into that wait, it's told at once.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!unfounded || reply) return undefined;
    const late = setTimeout(() => setSlow(true), paired ? 7000 : 0);
    return () => clearTimeout(late);
  }, [unfounded, reply, paired]);

  // The inviter founds the group once the reply is there; the joiner polls until it's founded.
  useEffect(() => {
    if (!unfounded) return undefined;
    let live = true;
    const tick = async () => {
      if (working.current) return;
      working.current = true;
      try {
        if (life.data?.pairing?.reply) {
          await defaultCore().finishPairing();
          haptic("success");
        }
        await queryClient.invalidateQueries({ queryKey: spaceLifeKey });
      } catch (error) {
        if (live) setProblem(error);
      } finally {
        working.current = false;
      }
    };
    tick();
    const timer = setInterval(tick, 3000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [unfounded, life.data?.pairing?.reply, queryClient]);

  // Closed: the core reads the final message, so it stops sending and keeps what it opened. The
  // partner's picture copy for notifications goes (N1), whoever left or blocked.
  useEffect(() => {
    if (native && space?.status === "closing") {
      defaultCore().sync().catch(() => {});
      forgetPartnerPhoto();
    }
  }, [native, space?.status]);

  // Founded: this phone is in the group (the joiner takes the welcome now), and its card goes across.
  useEffect(() => {
    if (!native || unfounded || !space?.group?.founded || space.status !== "active") return undefined;
    let live = true;
    (async () => {
      const core = defaultCore();
      let status = await core.status().catch(() => null);
      if (!status?.joined) status = await core.sync().catch(() => status);
      const settled = await safetyAlready(core, status, spaceId);
      if (!live) return;
      if (settled) setSafetySeen(true);
      setJoined(Boolean(status?.joined));
      setRestoring(Boolean(status?.restoring));
      if (status?.joined) {
        // Request 559: a phone whose card is gone takes its own sealed one back, before anything is shared.
        await bringCardBack().catch(() => {});
        await shareCardInSpace().catch(() => {});
        // Their chosen name, for the notification extension's titles.
        await partnerCard().catch(() => {});
      }
    })();
    return () => {
      live = false;
    };
  }, [native, unfounded, space?.group?.founded, space?.status, spaceId]);

  if (problem)
    return (
      <Problem
        error={problem}
        retry={() => {
          setProblem(null);
          queryClient.invalidateQueries({ queryKey: spaceLifeKey });
        }}
      />
    );
  const settling = (space?.id !== spaceId && (life.isPending || life.isFetching)) || (space?.status === "active" && joined === null);
  // It stays up, its hearts beating, until the space is there too.
  if (asked !== null && !(asked === "done" && (slow || !(unfounded || (arriving && settling)))))
    return (
      <BothHereAsking
        busy={Boolean(asked)}
        onAsk={async () => {
          setAsked("asking");
          await registerForPush({ ask: true }).catch(() => {});
          setAsked("done");
        }}
      />
    );
  if (unfounded) return reply || (paired && !slow) ? <BothHere /> : <AlmostThere />;
  if (native && arriving && settling) return slow ? <AlmostThere /> : met ? <BothHere /> : <Waiting line="opening…" />;
  if (native && restoring) return <RestoringStep onJoined={() => setRestoring(false)} />;
  if (native && joined && !safetySeen)
    return (
      <SafetyCode
        first
        onDone={() => {
          localStore.setItem(SAFETY_SEEN, spaceId);
          keepSafety(defaultCore());
          setSafetySeen(true);
        }}
      />
    );
  return <Arrive>{children}</Arrive>;
}

/** The safety code as it is now, kept in this phone's Keychain for after a restore. */
const keepSafety = (core) =>
  core
    .safetyCode()
    .then((code) => rememberSafety(deviceUser(), code))
    .catch(() => {});

/**
 * Request 559: whether the safety code step is behind them. Seen here: the digits are kept. Not seen (the phone was
 * erased, or ilov3u installed again): settled when the partner's account key is still the one it was.
 */
async function safetyAlready(core, status, spaceId) {
  if (!status?.joined) return false;
  if (localStore.getItem(SAFETY_SEEN) === spaceId) {
    if (!status.safetyChanged) keepSafety(core);
    return true;
  }
  const last = lastSignIn();
  const code = await core.safetyCode().catch(() => null);
  if (!safetySettled({ status, code, remembered: last?.userId === deviceUser() ? last?.safety : null })) return false;
  localStore.setItem(SAFETY_SEEN, spaceId);
  rememberSafety(deviceUser(), code);
  return true;
}

/** The app itself. Straight from a step of the journey, that step lifts away over it (journey.js). */
function Arrive({ children }) {
  useLayoutEffect(() => arrive(), []);
  return children;
}

// ---------- the age question (ACCOUNTS.md section 8) ----------

const THIS_YEAR = new Date().getFullYear();
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/**
 * Apple's Declared Age Range first, in the app (phase 6b): its one word goes up and nothing else;
 * no answer (an older iOS, declined, unclear) asks the question itself (AgeStep). request 445 A4: asked by
 * the gate, not the step, so while iOS asks, the screen behind it is the same calm "one moment" as
 * the keys being made after it: nothing flashes by on the way to the first real question.
 */
function useAppleAge(enabled, onDone) {
  const [apple, setApple] = useState(() => ({ state: canSignInNatively() ? "asking" : "done", refused: null }));
  const asked = useRef(false);
  useEffect(() => {
    if (!enabled || apple.state !== "asking" || asked.current) return;
    asked.current = true;
    declaredAge().then(async (body) => {
      if (!body) return setApple({ state: "done", refused: null });
      try {
        await api("/account/age", { method: "POST", body });
        await onDone();
      } catch (problem) {
        setApple({ state: "done", refused: problem?.code === "under_age" ? problem.message : null });
      }
    });
  }, [enabled, apple.state, onDone]);
  return apple;
}

export function AgeStep({ onDone, oneTap = false, refusedBefore = null }) {
  const [year, setYear] = useState("");
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [refused, setRefused] = useState(refusedBefore);

  async function send(birthdayPassed) {
    const birthYear = Number(year);
    if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > THIS_YEAR) {
      setError("type the year you were born, like 1996.");
      return;
    }
    setBusy(birthdayPassed === undefined ? "year" : birthdayPassed ? "yes" : "no");
    setError(null);
    const started = performance.now();
    try {
      await api("/account/age", { method: "POST", body: birthdayPassed === undefined ? { birthYear } : { birthYear, birthdayPassed } });
      await beat(started, 620); // the candles go out
      await onDone();
      setTimeout(() => setBusy(false), 400); // still here: the account didn't come back, so they can try again
    } catch (problem) {
      setBusy(false);
      if (problem?.status === 409 && problem.body?.ask === "birthday") setAsk(true);
      else if (problem?.code === "under_age") setRefused(problem.message);
      else setError(problem?.message || "that didn’t work. try again?");
    }
  }

  if (refused)
    return (
      <Screen key="refused" act="sorry" title="sorry, not yet" how="rise" line={refused}>
        <p className="app-signin__line">ilov3u is for adults because of what partners share in it. you’re welcome back once you’re 18.</p>
      </Screen>
    );
  // request 445 A2: on the invite's path, one tap (our terms and the App Store rating still need the answer).
  async function affirm(adult) {
    setBusy(adult ? "adult" : "minor");
    setError(null);
    try {
      await api("/account/age", { method: "POST", body: { affirmed: adult ? "adult" : "minor" } });
      await onDone();
      setTimeout(() => setBusy(false), 400);
    } catch (problem) {
      setBusy(false);
      if (problem?.code === "under_age") setRefused(problem.message);
      else setError(problem?.message || "that didn’t work. try again?");
    }
  }
  if (oneTap && !ask)
    return (
      <Screen
        key="adult"
        act="age"
        at={0}
        title="are you [18] or over?"
        line="ilov3u is for adults. we keep only that you said yes, and when."
        busy={Boolean(busy)}
        foot={
          <div className="app-signin__form" role="group" aria-label="Your age">
            <Go busy={busy === "adult"} said="one moment…" onClick={() => affirm(true)} disabled={Boolean(busy)}>
              yes, i’m 18 or over
            </Go>
            <Soft busy={busy === "minor"} said="one moment…" onClick={() => affirm(false)} disabled={Boolean(busy)}>
              no, i’m not
            </Soft>
          </div>
        }
      >
        <Wrong>{error}</Wrong>
      </Screen>
    );
  if (ask)
    return (
      <Screen
        key="birthday"
        act="age"
        detail={{ lit: [true, true, true, true], figures: 4 }}
        at={0}
        title="has your [birthday] this year already passed?"
        busy={Boolean(busy)}
        foot={
          <div className="app-signin__form" role="group" aria-label="Your birthday">
            <Go busy={busy === "yes"} said="checking…" onClick={() => send(true)} disabled={Boolean(busy)}>
              yes, it has
            </Go>
            <Soft busy={busy === "no"} said="checking…" onClick={() => send(false)} disabled={Boolean(busy)}>
              not yet
            </Soft>
          </div>
        }
      >
        <Wrong>{error}</Wrong>
      </Screen>
    );
  return (
    <Screen
      key="year"
      act="age"
      at={0}
      title="how old are [you]?"
      line="ilov3u is for people 18 and over. we only keep the date you answered, not your birth year."
      busy={Boolean(busy)}
      foot={
        <Go type="submit" form="onboard-age" busy={busy === "year"} said="checking…" disabled={Boolean(busy)}>
          continue
        </Go>
      }
    >
      <form
        id="onboard-age"
        className="jy-field"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy || pointOut([year.length !== 4 && { at: () => document.querySelector("#onboard-age .jy-year"), say: "all four numbers of your year" }], { so: "on we go" })) return;
          putKeyboardAway();
          send();
        }}
      >
        <label className="jy-field__label" htmlFor="onboard-year">
          the year you were born
        </label>
        <div className="jy-year">
          <input
            id="onboard-year"
            className="app-signin__field"
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            value={year}
            onFocus={() => tellStage("focus")}
            onChange={(event) => {
              const next = event.target.value.replace(/\D/g, "");
              if (next !== year) {
                haptic("selection");
                tellStage("type", next);
              }
              setYear(next);
            }}
            aria-invalid={Boolean(error) || undefined}
          />
          <div className="jy-year__figures" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={i < year.length ? "is-full" : i === year.length ? "is-next" : undefined}>
                {year[i] && <b key={year[i]}>{year[i]}</b>}
              </span>
            ))}
          </div>
        </div>
      </form>
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

// ---------- a new phone for an account whose keys exist (ENCRYPTION.md section 4) ----------

function RestoreStep({ userId, signIn, onDone }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [startingOver, setStartingOver] = useState(false);
  // Request 559: iCloud Keychain is looked in by itself, at once; the buttons are for when nothing's there.
  const [looking, setLooking] = useState(true);
  const looked = useRef(false);
  useEffect(() => {
    if (looked.current) return;
    looked.current = true;
    restore(false, { byItself: true }).finally(() => setLooking(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function startOver(method) {
    setBusy(method);
    setError(null);
    try {
      const status = await startOverKeys(userId, await freshProof(method, "start-over"));
      haptic("success");
      await onDone(status);
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(proofProblem(problem));
    } finally {
      setBusy(null);
    }
  }

  if (startingOver)
    return (
      <Screen
        key="over"
        act="anew"
        title="start [over]?"
        how="rise"
        line="without your recovery code or another of your devices, this phone makes new keys for your account."
        busy={Boolean(busy)}
        onBack={() => setStartingOver(false)}
        foot={
          <>
            <p className="app-signin__line">first, show it’s you: sign in again.</p>
            {/* Starting over asks for a fresh sign-in, as deleting the account does (ACCOUNTS.md section 7). */}
            <Proofs signIn={signIn} to="to start over" busy={busy} said="starting over…" onPick={startOver} />
          </>
        }
      >
        <ul className="jy-facts jy-facts--dots">
          <li>your other phones are signed out.</li>
          <li>your safety code changes. you and your partner check it again, together.</li>
          <li>then your partner’s phone brings your space back to this one, with your messages, notes and letters.</li>
          <li>
            <b>without your partner, what was in the space can’t be read again.</b>
          </li>
        </ul>
        <Wrong>{error}</Wrong>
      </Screen>
    );

  async function restore(typed, { byItself = false } = {}) {
    setBusy(typed ? "code" : "synced");
    setError(null);
    const started = performance.now();
    try {
      const status = await restoreKeys(userId, { typed });
      await beat(started, 1000); // the key is out from under the pot
      haptic("success");
      await onDone(status);
    } catch (problem) {
      if (problem?.code === "cancelled" || (byItself && problem?.code === "no_recovery_code")) return;
      setError(
        problem?.code === "no_recovery_code"
          ? "this phone hasn’t got your recovery code from iCloud Keychain. type it in instead."
          : problem?.code === "crypto" || problem?.code === "bad_input"
            ? "that code doesn’t match. check it and try again."
            : problem?.message || "that didn’t work. try again?",
      );
    } finally {
      setBusy(null);
    }
  }

  if (looking) return <Waiting title="welcome [back]" act="keys" line="bringing everything back…" />;

  return (
    <Screen
      key="restore"
      act="dig"
      title="welcome [back]"
      how="sticker"
      line="your account’s keys live on your phones, not on our server. bring them to this phone with your recovery code."
      busy={Boolean(busy)}
      foot={
        <>
          <Go busy={busy === "synced"} said="looking…" onClick={() => restore(false)} disabled={Boolean(busy)}>
            use the code in iCloud Keychain
          </Go>
          {/* The code is typed into the app's own sheet (CorePlugin.restoreTyped), never this page. */}
          <Soft busy={busy === "code"} said="checking…" onClick={() => restore(true)} disabled={Boolean(busy)}>
            type your recovery code
          </Soft>
          <button type="button" className="app-signin__link" onClick={() => setStartingOver(true)} disabled={Boolean(busy)}>
            no code and no other device? start over
          </button>
        </>
      }
    >
      <p className="app-signin__fine">another of your devices can also bring this one in: settings → devices on that one.</p>
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

const proofProblem = (problem) => (problem?.code === "wrong_account" ? "that’s a different Apple ID from this account’s." : problem?.message || "that didn’t work. try again?");
/** Signing in again, to show it's really them: the ways this account has. `to`: what it's for. */
function Proofs({ signIn, to = "", busy, said, onPick }) {
  const methods = [
    ...(signIn?.apple ? [{ key: "apple", label: `Sign in with Apple ${to}`.trim() }] : []),
    ...(signIn?.passkeys ? [{ key: "passkey", label: `use your passkey ${to}`.trim() }] : []),
    ...(import.meta.env.DEV ? [{ key: "dev", label: `sign in again ${to} (development)`.replace("  ", " ") }] : []),
  ];
  return methods.map(({ key, label }, i) => {
    const Button = i === 0 ? Go : Soft;
    return (
      <Button key={key} busy={busy === key} said={said} onClick={() => onPick(key)} disabled={Boolean(busy)}>
        {label}
      </Button>
    );
  });
}

/**
 * Starting over waited too long before it reached the server (more than 5 minutes after its fresh
 * sign-in, say with no connection), and the server refused it. One more fresh sign-in sends it.
 */
function StartOverAgain({ signIn, onDone }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  async function again(method) {
    setBusy(method);
    setError(null);
    try {
      await finishStartOver(await freshProof(method, "start-over"));
      haptic("success");
      onDone();
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(proofProblem(problem));
    } finally {
      setBusy(null);
    }
  }
  return (
    <Screen
      act="anew"
      title="sign in [once more]"
      how="rise"
      line="starting over took a while to reach ilov3u, so it needs a fresh sign-in to finish. nothing has changed yet."
      busy={Boolean(busy)}
      foot={<Proofs signIn={signIn} busy={busy} said="one moment…" onPick={again} />}
    >
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

/**
 * After starting over (ENCRYPTION.md section 4): the two check each other's safety codes again;
 * then the partner's phone brings the space back, and this one opens it. Nothing opens before the
 * check on this side too.
 */
function RestoringStep({ onJoined }) {
  const done = useRef(onJoined);
  done.current = onJoined;
  useEffect(() => {
    let live = true;
    const tick = async () => {
      const status = await defaultCore().sync().catch(() => null);
      if (live && status?.joined && !status.restoring) {
        haptic("success");
        done.current();
      }
    };
    tick();
    const timer = setInterval(tick, 5000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  return (
    <SafetyCode
      title="your [new] safety code"
      line="you started over, so your safety code is new. check it with your partner, then their phone brings your space back here: your messages, notes and letters come with it."
      note="this screen moves on by itself."
    />
  );
}

// ---------- the recovery code (ENCRYPTION.md section 4) ----------

/** `onBack`: from settings (`again`), a way back without making a new code. The first run has none. */
export function RecoveryStep({ onDone, again = false, onBack }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  async function setUp(keepMyself) {
    setBusy(keepMyself ? "myself" : "icloud");
    setError(null);
    const started = performance.now();
    try {
      await defaultCore().setUpRecovery({ keepMyself });
      await beat(started, 1080); // the key is under the pot
      haptic("success");
      await onDone();
      setTimeout(() => setBusy(null), 400);
    } catch (problem) {
      setError(problem?.message || "that didn’t work. try again?");
      setBusy(null);
    }
  }

  return (
    <Screen
      act="spare"
      at={again ? undefined : 1}
      onBack={onBack && !busy ? onBack : undefined}
      title={again ? "a new [recovery code]" : "your [spare key]"}
      how="sticker"
      line={again ? "a new code replaces the old one, which stops working." : "if you lose your phone, it brings back everything you two have."}
      busy={Boolean(busy)}
      foot={
        <>
          <Choice main label="keep it in iCloud Keychain" busy={busy === "icloud"} said="saving…" onClick={() => setUp(false)} disabled={Boolean(busy)}>
            end-to-end encrypted. a new iPhone signed in to your Apple ID gets it by itself.
          </Choice>
          <Choice label="keep my recovery code myself" busy={busy === "myself"} said="making it…" onClick={() => setUp(true)} disabled={Boolean(busy)}>
            it’s shown once, to write down.
          </Choice>
        </>
      }
    >
      <ul className="jy-facts">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 20.500c-5.800-4.200-8.500-7.400-8.500-11A4.500 4.500 0 0 1 12 7.200a4.500 4.500 0 0 1 8.500 2.300c0 1-.2 2-.7 3M15.500 17.500l2.500 2.500 4-4.500" />
          </svg>
          <span>write it down, or keep it safe in iCloud Keychain.</span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3.500 12S6.500 6.500 12 6.500 20.500 12 20.500 12 17.500 17.500 12 17.500 3.500 12 3.500 12ZM12 9.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400ZM4.500 4.500l15 15" />
          </svg>
          <span>
            we can’t see it, so <b>we can’t get it back for you.</b>
          </span>
        </li>
      </ul>
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

// ---------- the name and picture the partner sees (ACCOUNTS.md decision 1) ----------

/**
 * `suggested`: the given name Apple shared at sign-in (phase 6b), prefilled; `canSkip`: the step
 * can be left without a name ("your partner" to them until one is set in Me).
 *
 * Two small moments instead of one form: the name (and how they sign, if it's not their name), and a
 * picture. Only the name is needed. (Their birthday is asked while they wait, Meanwhile.jsx.) The card is
 * saved as soon as there's a name, so closing the app halfway loses nothing. `from`: which one is first
 * ("picture": they're back from pairing). `onBack`: from the waiting screen.
 */
export function NameStep({ onDone, initial = null, title = "what should your person [call you]?", suggested = null, canSkip = false, from = "name", onBack }) {
  const [moment, setMoment] = useState(from);
  const [name, setName] = useState(initial?.name ?? suggested ?? "");
  // lists/71: the name is a design field: plain letters only (fancy ones come from fonts).
  const [fancy, setFancy] = useState(false);
  const [picture, setPicture] = useState(initial?.picture ?? null);
  // How they sign letters and notes (left empty: their name). Sealed in the profile item too.
  const [signature, setSignature] = useState(initial?.signature ?? "");
  const [signing, setSigning] = useState(Boolean(initial?.signature));
  const [error, setError] = useState(null);
  const file = useRef(null);
  const signatureField = useRef(null);

  /** The card as it is now, on top of whatever else is on it; null (with why) when it can't be kept. */
  function keep(more = {}) {
    try {
      return saveCard({ ...(readCard() ?? {}), name, picture, signature, ...more });
    } catch (problem) {
      setError(problem.message);
      return null;
    }
  }
  function next(to) {
    setError(null);
    haptic("light");
    setMoment(to);
  }
  function finish(more) {
    const card = keep(more);
    if (card) onDone(card);
  }

  async function pick(event) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setError(null);
    try {
      const small = await smallPicture(chosen);
      if (small) {
        setPicture(small);
        haptic("success");
        tellStage("picked", small);
      } else setError("that picture is too big. try another?");
    } catch {
      setError("that picture couldn’t be opened. try another?");
    }
  }

  if (moment === "picture")
    return (
      <Screen
        key="picture"
        act="picture"
        at={3}
        title="and a [picture] of you?"
        how="ink"
        line="it goes next to your name, for your person only."
        onBack={() => setMoment("name")}
        onSkip={picture ? undefined : () => finish()}
        foot={
          <>
            {picture ? <Go onClick={() => finish()}>continue</Go> : <Go onClick={() => file.current?.click()}>choose a picture</Go>}
            {picture && (
              <button type="button" className="fr-way" onClick={() => file.current?.click()}>
                choose another
              </button>
            )}
          </>
        }
      >
        <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
        <Wrong>{error}</Wrong>
      </Screen>
    );

  const signs = signature.trim() || name.trim();
  return (
    <Screen
      key="name"
      act="name"
      detail={{ length: name.length, words: { name, picture } }}
      at={2}
      title={title}
      how="type"
      line="your name and picture go to your person only, sealed like everything else in the space."
      onBack={onBack}
      onSkip={canSkip ? () => finish({ name: "", skipName: true }) : undefined}
      skip={<span aria-label="Skip for now">not now</span>}
      foot={
        <Go type="submit" form="onboard-card">
          continue
        </Go>
      }
    >
      <form
        id="onboard-card"
        className="app-signin__form"
        onSubmit={(event) => {
          event.preventDefault();
          if (pointOut([!name.trim() && { at: () => document.getElementById("onboard-name"), say: "your name" }], { so: "on we go" })) return;
          putKeyboardAway();
          if (keep()) next("picture");
        }}
      >
        <div className="jy-field">
          <label className="jy-field__label" htmlFor="onboard-name">
            your name
          </label>
          <input
            id="onboard-name"
            className="app-signin__field"
            maxLength={40}
            autoComplete="nickname"
            autoCorrect="off"
            enterKeyHint="next"
            value={name}
            aria-describedby={fancy ? "onboard-name-hint" : undefined}
            onFocus={() => tellStage("focus")}
            onChange={(event) => {
              const raw = event.target.value;
              if (hadFancyLetters(raw)) setFancy(true);
              const clean = hadFancyLetters(raw) ? plainLetters(raw) : raw;
              tellStage("type", clean);
              setName(clean);
            }}
          />
          {fancy && (
            <span className="jy-field__hint" id="onboard-name-hint" role="status">
              {FANCY_HINT}
            </span>
          )}
        </div>
        {signing ? (
          <div className="jy-field">
            <label className="jy-field__label" htmlFor="onboard-signature">
              how you sign letters <span className="onboard__optional">(optional)</span>
            </label>
            <input ref={signatureField} id="onboard-signature" className="app-signin__field" maxLength={40} autoComplete="off" placeholder={name.trim() || "your name"} value={signature} onChange={(event) => setSignature(event.target.value)} />
          </div>
        ) : (
          // Its place is kept before there's a name, so nothing moves while they type.
          <div className={signs ? "jy-sign" : "jy-sign is-empty"}>
            <span>
              your letters end “love, <b>{signs}</b>”
            </span>
            <button
              type="button"
              className="jy-text"
              disabled={!signs}
              aria-label="change how you sign letters"
              onClick={() => {
                setSigning(true);
                setTimeout(() => signatureField.current?.focus(), 0);
              }}
            >
              change
            </button>
          </div>
        )}
      </form>
      <Wrong>{error}</Wrong>
    </Screen>
  );
}
