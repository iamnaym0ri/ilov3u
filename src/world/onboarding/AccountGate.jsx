import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BirthdayFields } from "../../shared/edit/BirthdayFields.jsx";
import { birthdayOf } from "../../../shared/birthday.js";
import { accountKey, finishStartOver, forgetCoreStart, forgetPartnerPhoto, keptKeyFor, partnerCard, readCard, restoreKeys, saveCard, startOverKeys, shareCardInSpace, smallPicture, spaceLifeKey, startCore, useAccount, useKeptForSomeoneElse, useSpaceLife } from "../../lib/account.js";
import { api } from "../../lib/api.js";
import { appleNameForCard, canSignInNatively, declaredAge, freshProof, isCancelled } from "../../lib/auth.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { sessionKey, sessionOnly } from "../../lib/session.js";
import { haptic } from "../../lib/native.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import PairHome from "./PairHome.jsx";
import SafetyCode from "./SafetyCode.jsx";
import { isGateSettings } from "./gateScreens.js";
import AccountNotice from "../legal/AccountNotice.jsx";
import TermsSheet from "../legal/TermsSheet.jsx";
import StepLinks from "./StepLinks.jsx";
import SomeoneElsesPhone from "./SomeoneElsesPhone.jsx";
import "./Onboarding.css";

// #344 B1: settings without a space, its own chunk (it draws Us → Settings' account screens).
const GateSettings = lazy(() => import("./GateSettings.jsx"));

/**
 * #344 B1: the steps before pairing (the age, the keys, the recovery code, the name) carry
 * "privacy, terms & help" and "sign out" under what they ask (StepLinks.jsx).
 */
const StepLinksOn = createContext(false);
const step = (node) => <StepLinksOn.Provider value>{node}</StepLinksOn.Provider>;

/** One onboarding screen: the sign-in's lilac, a title, a line, and what's asked. */
export function Screen({ title, line, children, busy = false, label }) {
  const links = useContext(StepLinksOn);
  return (
    <div className="app-signin onboard" data-ready="true" aria-busy={busy || undefined} aria-label={label}>
      <div className="app-signin__card onboard__card">
        <h1 className="app-signin__title">{title}</h1>
        {line && <p className="app-signin__line">{line}</p>}
        {children}
        {links && !busy && <StepLinks />}
      </div>
    </div>
  );
}

export function Problem({ error, retry, title = "That didn’t work" }) {
  return (
    <Screen title={title} line={error?.message && error.status ? error.message : "Check your internet connection, then try again."}>
      {import.meta.env.DEV && error && (
        <p className="app-signin__fine" data-dev-detail>
          {`development: ${error.code ?? error.status ?? "error"}: ${error.message ?? ""}`}
        </p>
      )}
      <div className="app-signin__form">
        <button type="button" className="app-signin__go" onClick={retry}>
          Try again
        </button>
      </div>
    </Screen>
  );
}

const Waiting = ({ line }) => (
  <Screen title="One moment" busy>
    <p className="app-signin__line" role="status">
      {line}
    </p>
  </Screen>
);

const SAFETY_SEEN = "safety-seen";

/**
 * Everything between signing in and the space (ACCOUNTS.md sections 1–3, 8; ENCRYPTION.md section 4),
 * in order: the age question; the core started (or, on a new phone for an account whose keys exist,
 * restored); the recovery code; the name and picture the partner will see; pairing; then, in a
 * space, the inviter's phone founding the group and, once, the safety code. `children` is the world.
 */
export default function AccountGate({ session, children }) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const account = useAccount();
  const me = session.me;
  const native = coreAvailable();
  const [core, setCore] = useState(null);
  const [card, setCard] = useState(() => readCard());
  const [attempt, setAttempt] = useState(0);
  const ageOk = Boolean(account.data?.ageConfirmed);
  const hasKeys = account.data?.hasKeys;

  // #354: a store this phone keeps for someone else is asked about first, before the age step or
  // the core: nothing of it goes unless "erase it and carry on" (SomeoneElsesPhone.jsx).
  const kept = useKeptForSomeoneElse(me?.id, { enabled: native });
  const keptAnswered = !native || kept.data === false;

  useEffect(() => {
    if (!ageOk || !me?.id || !keptAnswered) return undefined;
    let live = true;
    setCore(null);
    startCore({ userId: me.id, hasKeys: Boolean(hasKeys) })
      .then((result) => live && setCore(result))
      .catch((error) => live && setCore({ state: "error", error }));
    return () => {
      live = false;
    };
    // `hasKeys` is read once per start: it turns true as soon as the keys are made.
  }, [ageOk, me?.id, attempt, keptAnswered]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshAccount = () => queryClient.invalidateQueries({ queryKey: accountKey });

  // A start over the server refused for waiting too long: asked about until a fresh sign-in sends it.
  const coreStatus = useQuery({
    queryKey: ["core", "status"],
    enabled: native && core?.state === "ready",
    meta: { persist: false },
    queryFn: () => defaultCore().status(),
    refetchInterval: 10_000,
  });

  // Locked notifications are the account's (Settings → privacy): this phone's core follows, for
  // its notification extension and widgets.
  const locked = account.data?.lockedNotifications;
  useEffect(() => {
    if (core?.state !== "ready" || typeof locked !== "boolean") return;
    defaultCore().setLockedNotifications(locked).catch(() => {});
  }, [core?.state, locked]);

  if (account.isPending) return <Waiting line="Opening…" />;
  if (account.isError) return <Problem error={account.error} retry={() => account.refetch()} />;
  if (native && kept.isPending) return <Waiting line="Opening…" />;
  // The start's own refusal asks the same, if the store's owner wasn't known before it.
  if (kept.data === true || core?.state === "someone_else")
    return (
      <>
        <Waiting line="Opening…" />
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
  if (!ageOk) return step(<AgeStep onDone={refreshAccount} />);
  if (!core) return <Waiting line="Getting your keys ready…" />;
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
        onDone={(status) => {
          setCore({ state: "ready", status, created: false });
          // Starting over deleted the old vault: the next step makes a new recovery code.
          refreshAccount();
        }}
      />
    );
  if (native && coreStatus.data?.startOverReauth)
    return step(<StartOverAgain signIn={account.data?.signIn} onDone={() => coreStatus.refetch()} />);
  if (native && !account.data.hasRecovery) return step(<RecoveryStep onDone={refreshAccount} />);
  if (native && !card) return step(<NameStep onDone={setCard} suggested={appleNameForCard()} canSkip />);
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
            onPaired={async () => {
              queryClient.setQueryData(sessionKey, sessionOnly(await api("/session")));
              queryClient.invalidateQueries({ queryKey: spaceLifeKey });
            }}
          />
        )}
        {/* #344 B1: "a message from ilov3u" and the terms' one ask reach people without a space too. */}
        <AccountNotice where="settings" />
        <TermsSheet />
      </>
    );
  return (
    <SpaceReady native={native} spaceId={session.space.id}>
      {children}
    </SpaceReady>
  );
}

/**
 * In a space. Until its group exists: the inviter's phone founds it (GET /space carries the
 * joiner's reply); the joiner's waits for it and then joins. Then the cards go across, and the safety
 * code is offered once. An already-founded space never waits on the network here (offline opens).
 */
function SpaceReady({ native, spaceId, children }) {
  const queryClient = useQueryClient();
  const life = useSpaceLife({ enabled: native });
  const space = life.data?.space ?? null;
  const unfounded = native && space?.id === spaceId && space.status === "active" && !space.group?.founded;
  const [joined, setJoined] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [problem, setProblem] = useState(null);
  const [safetySeen, setSafetySeen] = useState(() => localStore.getItem(SAFETY_SEEN) === spaceId);
  const working = useRef(false);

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
      if (!live) return;
      setJoined(Boolean(status?.joined));
      setRestoring(Boolean(status?.restoring));
      if (status?.joined) {
        await shareCardInSpace().catch(() => {});
        // Their chosen name, for the notification extension's titles.
        await partnerCard().catch(() => {});
      }
    })();
    return () => {
      live = false;
    };
  }, [native, unfounded, space?.group?.founded, space?.status]);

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
  if (unfounded && life.data?.pairing?.reply) return <Waiting line="Setting up your space…" />;
  if (unfounded)
    return (
      <Screen title="Almost there" line="Your partner’s phone finishes setting up the space the next time ilov3u is open on it." busy>
        <p className="app-signin__fine" role="status">
          This screen moves on by itself.
        </p>
      </Screen>
    );
  if (native && restoring) return <RestoringStep onJoined={() => setRestoring(false)} />;
  if (native && joined && !safetySeen)
    return (
      <SafetyCode
        first
        onDone={() => {
          localStore.setItem(SAFETY_SEEN, spaceId);
          setSafetySeen(true);
        }}
      />
    );
  return children;
}

// ---------- the age question (ACCOUNTS.md section 8) ----------

const THIS_YEAR = new Date().getFullYear();

export function AgeStep({ onDone }) {
  const [year, setYear] = useState("");
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [refused, setRefused] = useState(null);
  // Apple's Declared Age Range first, in the app (phase 6b): its one word goes up and nothing else;
  // no answer (an older iOS, declined, unclear) asks the birth year.
  const [apple, setApple] = useState(() => (canSignInNatively() ? "asking" : "done"));
  const askedApple = useRef(false);
  useEffect(() => {
    if (apple !== "asking" || askedApple.current) return;
    askedApple.current = true;
    declaredAge().then(async (body) => {
      if (!body) return setApple("done");
      try {
        await api("/account/age", { method: "POST", body });
        onDone();
      } catch (problem) {
        if (problem?.code === "under_age") setRefused(problem.message);
        setApple("done");
      }
    });
  }, [apple, onDone]);

  async function send(birthdayPassed) {
    const birthYear = Number(year);
    if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > THIS_YEAR) {
      setError("Type the year you were born, like 1996.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api("/account/age", { method: "POST", body: birthdayPassed === undefined ? { birthYear } : { birthYear, birthdayPassed } });
      onDone();
    } catch (problem) {
      if (problem?.status === 409 && problem.body?.ask === "birthday") setAsk(true);
      else if (problem?.code === "under_age") setRefused(problem.message);
      else setError(problem?.message || "That didn’t work. Try again?");
    } finally {
      setBusy(false);
    }
  }

  if (refused)
    return (
      <Screen title="Sorry, not yet" line={refused}>
        <p className="app-signin__fine">ilov3u is for adults because of what partners share in it. You’re welcome back once you’re 18.</p>
      </Screen>
    );
  if (apple === "asking") return <Screen title="How old are you?" line="ilov3u is for people 18 and over. One moment…" busy />;
  return (
    <Screen title="How old are you?" line="ilov3u is for people 18 and over. We only keep the date you answered, not your birth year.">
      {ask ? (
        <div className="app-signin__form" role="group" aria-label="Your birthday">
          <p className="app-signin__line">Has your birthday this year already passed?</p>
          <button type="button" className="app-signin__go" onClick={() => send(true)} disabled={busy}>
            Yes, it has
          </button>
          <button type="button" className="app-signin__passkey" onClick={() => send(false)} disabled={busy}>
            Not yet
          </button>
        </div>
      ) : (
        <form
          className="app-signin__form"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <label className="onboard__label" htmlFor="onboard-year">
            The year you were born
          </label>
          <input
            id="onboard-year"
            className="app-signin__field"
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            value={year}
            onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))}
            aria-invalid={Boolean(error) || undefined}
          />
          <button type="submit" className="app-signin__go" disabled={busy || year.length !== 4}>
            {busy ? "Checking…" : "Continue"}
          </button>
        </form>
      )}
      <p className="app-signin__error" role="alert">
        {error}
      </p>
    </Screen>
  );
}

// ---------- a new phone for an account whose keys exist (ENCRYPTION.md section 4) ----------

function RestoreStep({ userId, signIn, onDone }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [startingOver, setStartingOver] = useState(false);
  // Starting over asks for a fresh sign-in, as deleting the account does (ACCOUNTS.md section 7).
  const methods = [
    ...(signIn?.apple ? [{ key: "apple", label: "Sign in with Apple to start over" }] : []),
    ...(signIn?.passkeys ? [{ key: "passkey", label: "Use your passkey to start over" }] : []),
    ...(import.meta.env.DEV ? [{ key: "dev", label: "Start over (development)" }] : []),
  ];

  async function startOver(method) {
    setBusy(method);
    setError(null);
    try {
      const status = await startOverKeys(userId, await freshProof(method, "start-over"));
      haptic("success");
      onDone(status);
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem?.code === "wrong_account" ? "That’s a different Apple ID from this account’s." : problem?.message || "That didn’t work. Try again?");
    } finally {
      setBusy(null);
    }
  }

  if (startingOver)
    return (
      <Screen title="Start over?" line="Without your recovery code or another of your devices, this phone makes new keys for your account.">
        <ul className="onboard__list">
          <li>Your other phones are signed out.</li>
          <li>Your safety code changes. You and your partner check it again, together.</li>
          <li>Then your partner’s phone brings your space back to this one, with your messages, notes and letters.</li>
          <li>Without your partner, what was in the space can’t be read again.</li>
        </ul>
        <div className="app-signin__form">
          <p className="app-signin__line">First, show it’s you: sign in again.</p>
          {methods.map((method, index) => (
            <button key={method.key} type="button" className={index === 0 ? "app-signin__go" : "app-signin__passkey"} onClick={() => startOver(method.key)} disabled={Boolean(busy)}>
              {busy === method.key ? "Starting over…" : method.label}
            </button>
          ))}
          <button type="button" className="app-signin__link" onClick={() => setStartingOver(false)} disabled={Boolean(busy)}>
            Back
          </button>
        </div>
        <p className="app-signin__error" role="alert">
          {error}
        </p>
      </Screen>
    );

  async function restore(typed) {
    setBusy(typed ? "code" : "synced");
    setError(null);
    try {
      const status = await restoreKeys(userId, { typed });
      haptic("success");
      onDone(status);
    } catch (problem) {
      if (problem?.code === "cancelled") return;
      setError(
        problem?.code === "no_recovery_code"
          ? "This phone hasn’t got your recovery code from iCloud Keychain. Type it in instead."
          : problem?.code === "crypto" || problem?.code === "bad_input"
            ? "That code doesn’t match. Check it and try again."
            : problem?.message || "That didn’t work. Try again?",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen title="Welcome back" line="Your account’s keys live on your phones, not on our server. Bring them to this phone with your recovery code.">
      <div className="app-signin__form">
        <button type="button" className="app-signin__go" onClick={() => restore(false)} disabled={Boolean(busy)}>
          {busy === "synced" ? "Looking…" : "Use the code in iCloud Keychain"}
        </button>
        {/* The code is typed into the app's own sheet (CorePlugin.restoreTyped), never this page. */}
        <button type="button" className="app-signin__passkey" onClick={() => restore(true)} disabled={Boolean(busy)}>
          {busy === "code" ? "Checking…" : "Type your recovery code"}
        </button>
      </div>
      <p className="app-signin__error" role="alert">
        {error}
      </p>
      <p className="app-signin__fine">Another of your devices can also bring this one in: Settings → Devices on that one.</p>
      <button type="button" className="app-signin__link" onClick={() => setStartingOver(true)} disabled={Boolean(busy)}>
        No code and no other device? Start over
      </button>
    </Screen>
  );
}

/**
 * Starting over waited too long before it reached the server (more than 5 minutes after its fresh
 * sign-in, say with no connection), and the server refused it. One more fresh sign-in sends it.
 */
function StartOverAgain({ signIn, onDone }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const methods = [
    ...(signIn?.apple ? [{ key: "apple", label: "Sign in with Apple" }] : []),
    ...(signIn?.passkeys ? [{ key: "passkey", label: "Use your passkey" }] : []),
    ...(import.meta.env.DEV ? [{ key: "dev", label: "Sign in again (development)" }] : []),
  ];
  async function again(method) {
    setBusy(method);
    setError(null);
    try {
      await finishStartOver(await freshProof(method, "start-over"));
      haptic("success");
      onDone();
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem?.code === "wrong_account" ? "That’s a different Apple ID from this account’s." : problem?.message || "That didn’t work. Try again?");
    } finally {
      setBusy(null);
    }
  }
  return (
    <Screen title="Sign in once more" line="Starting over took a while to reach ilov3u, so it needs a fresh sign-in to finish. Nothing has changed yet.">
      <div className="app-signin__form">
        {methods.map((m, i) => (
          <button key={m.key} type="button" className={i === 0 ? "app-signin__go" : "app-signin__passkey"} disabled={Boolean(busy)} onClick={() => again(m.key)}>
            {busy === m.key ? "One moment…" : m.label}
          </button>
        ))}
      </div>
      <p className="app-signin__error" role="alert">
        {error}
      </p>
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
    <>
      <SafetyCode />
      <p className="app-signin__fine onboard__restoring" role="status">
        You started over, so your safety code is new. Check it with your partner, then their phone brings your space back here: your messages, notes and letters come with it. This screen moves on by itself.
      </p>
    </>
  );
}

// ---------- the recovery code (ENCRYPTION.md section 4) ----------

export function RecoveryStep({ onDone, again = false }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  async function setUp(keepMyself) {
    setBusy(keepMyself ? "myself" : "icloud");
    setError(null);
    try {
      await defaultCore().setUpRecovery({ keepMyself });
      haptic("success");
      onDone();
    } catch (problem) {
      setError(problem?.message || "That didn’t work. Try again?");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen
      title={again ? "A new recovery code" : "Your recovery code"}
      line={
        again
          ? "A new code replaces the old one, which stops working."
          : "ilov3u locks your keys with a recovery code. If you ever lose every phone you use it on, the code brings your space’s history back. We can’t see it, and we can’t reset it."
      }
    >
      <div className="app-signin__form">
        <button type="button" className="app-signin__go" onClick={() => setUp(false)} disabled={Boolean(busy)}>
          {busy === "icloud" ? "Saving…" : "Keep it in iCloud Keychain"}
        </button>
        <button type="button" className="app-signin__passkey" onClick={() => setUp(true)} disabled={Boolean(busy)}>
          {busy === "myself" ? "Making it…" : "Keep my recovery code myself"}
        </button>
      </div>
      <p className="app-signin__fine">
        iCloud Keychain is end-to-end encrypted, and a new iPhone signed in to your Apple ID gets the code by itself. Keeping it yourself shows it once to write down.
      </p>
      <p className="app-signin__error" role="alert">
        {error}
      </p>
    </Screen>
  );
}

// ---------- the name and picture the partner sees (ACCOUNTS.md decision 1) ----------

/**
 * `suggested`: the given name Apple shared at sign-in (phase 6b), prefilled; `canSkip`: the step
 * can be left without a name ("your partner" to them until one is set in Me).
 */
export function NameStep({ onDone, initial = null, title = "What should your partner call you?", suggested = null, canSkip = false }) {
  const [name, setName] = useState(initial?.name ?? suggested ?? "");
  // lists/71: the name is a design field: plain letters only (fancy ones come from fonts).
  const [fancy, setFancy] = useState(false);
  const [picture, setPicture] = useState(initial?.picture ?? null);
  // How they sign letters and notes (left empty: their name). Sealed in the profile item too.
  const [signature, setSignature] = useState(initial?.signature ?? "");
  // Their birthday, month and day (optional, phase 5d): sealed in the profile item; the phones greet it.
  const [birthMonth, setBirthMonth] = useState(initial?.birthday ? Number(initial.birthday.slice(0, 2)) : "");
  const [birthDay, setBirthDay] = useState(initial?.birthday ? Number(initial.birthday.slice(3, 5)) : "");
  const [error, setError] = useState(null);
  const file = useRef(null);

  async function pick(event) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    try {
      const small = await smallPicture(chosen);
      if (small) setPicture(small);
      else setError("That picture is too big. Try another?");
    } catch {
      setError("That picture couldn’t be opened. Try another?");
    }
  }

  return (
    <Screen title={title} line="Your name and picture go to your partner only, sealed like everything else in the space.">
      <form
        className="app-signin__form"
        onSubmit={(event) => {
          event.preventDefault();
          try {
            onDone(saveCard({ name, picture, signature, birthday: birthMonth && birthDay ? birthdayOf(birthMonth, birthDay) : null }));
          } catch (problem) {
            setError(problem.message);
          }
        }}
      >
        <button type="button" className="onboard__picture" onClick={() => file.current?.click()} aria-label={picture ? "Change your picture" : "Add a picture"}>
          {picture ? <img src={picture} alt="" /> : <span aria-hidden="true">+</span>}
        </button>
        <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
        <label className="onboard__label" htmlFor="onboard-name">
          Your name
        </label>
        <input
          id="onboard-name"
          className="app-signin__field"
          maxLength={40}
          autoComplete="nickname"
          value={name}
          aria-describedby={fancy ? "onboard-name-hint" : undefined}
          onChange={(event) => {
            const raw = event.target.value;
            if (hadFancyLetters(raw)) setFancy(true);
            setName(hadFancyLetters(raw) ? plainLetters(raw) : raw);
          }}
        />
        {fancy && (
          <span className="onboard__optional" id="onboard-name-hint" role="status">
            {FANCY_HINT}
          </span>
        )}
        <label className="onboard__label" htmlFor="onboard-signature">
          How you sign letters <span className="onboard__optional">(optional)</span>
        </label>
        <input id="onboard-signature" className="app-signin__field" maxLength={40} autoComplete="off" placeholder={name.trim() || "your name"} value={signature} onChange={(event) => setSignature(event.target.value)} />
        <span className="onboard__label" id="onboard-birthday">
          Your birthday <span className="onboard__optional">(optional)</span>
        </span>
        <BirthdayFields labelledBy="onboard-birthday" month={birthMonth} day={birthDay} onMonth={setBirthMonth} onDay={setBirthDay} className="app-signin__field" />
        <button type="submit" className="app-signin__go" disabled={!name.trim()}>
          Continue
        </button>
        {canSkip && (
          <button
            type="button"
            className="app-signin__passkey"
            onClick={() => {
              try {
                onDone(saveCard({ name: "", picture, signature, birthday: birthMonth && birthDay ? birthdayOf(birthMonth, birthDay) : null, skipName: true }));
              } catch (problem) {
                setError(problem.message);
              }
            }}
          >
            Skip for now
          </button>
        )}
      </form>
      <p className="app-signin__error" role="alert">
        {error}
      </p>
    </Screen>
  );
}
