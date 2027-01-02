// The pieces every first-run screen is made of (journey.css). The journey itself (how one step turns
// into the next, and what happens on the stage) is in journey.js and acts.js: here is only markup.
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { enterStep, goingBack, tellStage } from "./journey.js";
import { plain, wordsOf } from "./words.js";
import { useClearTop } from "../../../shared/opening/clearTop.js";

const HEART = "M12 20.2C5.600 15.800 2.800 12.300 2.800 8.700 2.800 6 4.900 3.900 7.500 3.900c1.900 0 3.500 1 4.500 2.700 1-1.700 2.600-2.700 4.500-2.700 2.600 0 4.700 2.100 4.700 4.800 0 3.600-2.800 7.100-9.200 11.500Z";
export const Heart = (props) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
    <path d={HEART} />
  </svg>
);

/** The big line: `[brackets]` mark its key word. It writes itself in the way the step asks for. `mark`: a "band" or a drawn "line". */
export function Words({ title, how = "pop", mark = "band" }) {
  const letters = how === "ink" || how === "type";
  const groups = [];
  for (const word of wordsOf(title)) {
    const last = groups.at(-1);
    if (last?.marked && word.marked && !last.closed) last.words.push(word);
    else groups.push({ marked: word.marked, words: [word] });
    if (word.tail) groups.at(-1).closed = true;
  }
  const draw = (word, key) => (
    <span className="jy-w" key={key}>
      {letters
        ? [...word.text].map((letter, i) => (
            <span className="jy-c" key={i}>
              {letter}
            </span>
          ))
        : word.text}
    </span>
  );
  return (
    <h1 className="app-signin__title jy-title" tabIndex={-1}>
      <span className="sr-only">{plain(title)}</span>
      <span className="jy-line" aria-hidden="true">
        {groups.map((group, g) => {
          const words = group.words.flatMap((word, i) => (i ? [" ", draw(word, i)] : [draw(word, i)]));
          const tail = group.words.at(-1).tail;
          const drawn = group.marked ? (
            <span className="jy-mark" key={g}>
              {words}
              {mark === "line" ? (
                <i className="jy-mark__line">
                  <svg viewBox="0 0 100 12" preserveAspectRatio="none">
                    <path d="M2 8.6C17 3.8 30 10.4 48 6.6S82 3.2 98 7.4" />
                  </svg>
                </i>
              ) : (
                <i className="jy-mark__band" />
              )}
            </span>
          ) : (
            <span key={g}>{words}</span>
          );
          // (What follows a mark without a space, a comma, stays on its line.)
          return [
            g ? " " : null,
            tail && mark === "line" ? (
              <span className="jy-keep" key={`${g}-keep`}>
                {drawn}
                {draw({ text: tail }, "tail")}
              </span>
            ) : (
              [drawn, tail ? <span key={`${g}-tail`}>{draw({ text: tail }, 0)}</span> : null]
            ),
          ];
        })}
      </span>
    </h1>
  );
}

/** How far along: five dots, then the heart (your person). The same dots as the slideshow. `steps`: after the slideshow there are as many as it has pages. */
function Dots({ at, says, steps: STEPS = 5 }) {
  return (
    <div className="jy-dots" role="img" aria-label={says ?? (at > STEPS ? "all done" : at === STEPS ? "last step: your person" : `step ${at + 1} of ${STEPS + 1}`)}>
      {Array.from({ length: STEPS }, (_, i) => (
        <i key={i} className={i < at ? "is-done" : i === at ? "is-here" : undefined} />
      ))}
      {at < STEPS && <i className="jy-dots__pill" style={{ left: `${at * 16}px` }} />}
      <Heart className={at > STEPS ? "is-done" : at === STEPS ? "is-here" : undefined} />
    </div>
  );
}

/** Back, as on the slideshow: a round button. */
export function Back(props) {
  return (
    <button type="button" className="jy-back" aria-label="back" {...props}>
      <i>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M14.500 5.500 8 12l6.500 6.500" />
        </svg>
      </i>
    </button>
  );
}

/**
 * request 445 A2: "i have an invite", at the top left of every first-run screen until there's a space. The
 * screens around the steps say what a tap does (`{ onTap }`, or null for none: the invite itself).
 */
export const InviteCornerContext = createContext(null);

export function InviteCorner({ busy = false }) {
  const corner = useContext(InviteCornerContext);
  if (!corner) return null;
  return (
    <button type="button" className="jy-corner" disabled={busy} onClick={corner.onTap} data-testid="invite-corner">
      i have an invite
    </button>
  );
}

/**
 * One step. `act` and `detail`: what happens on the stage (acts.js). `title` with its `[key word]` and
 * `how` it's written; `line` under it; `children` is what's asked; `foot` holds the main button and
 * whatever goes under it. `onSkip` sits in the top bar, across from "i have an invite" (a step of the way
 * has "not now" under its main button instead, AccountGate.jsx `Screen`); `at` is how far
 * along (0 to 5), just above the main button, with `onBack` at the left of it. (Away from the first run,
 * in settings, there are no dots and no invite: back has its usual place at the top.)
 * `corner={false}`: no "i have an invite" at the top, where the same button is one of the step's own.
 * `wait`: nothing to do, it moves on by itself (a short one is never shown, journey.js; a number: it's
 * a moment of its own, kept at least that many ms). `atSays`: the dots' words, when they aren't this journey's.
 * A component that shows another step of its own gives each one a `key`.
 */
export function Step({ title, how = "pop", line, act = "still", detail, tall, at, atSays, steps, corner = true, onBack, onSkip, skip = "not now", wait = false, busy = false, label, foot, children, className = "", role }) {
  const root = useRef(null);
  useClearTop();
  const low = Boolean(useContext(InviteCornerContext)) || at !== undefined;
  const back = onBack && (
    <Back
      disabled={busy}
      onClick={() => {
        goingBack();
        onBack();
      }}
    />
  );
  useLayoutEffect(() => enterStep(root.current, { act, detail, how, wait, tall }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const was = useRef(busy);
  useEffect(() => {
    if (was.current === busy) return;
    was.current = busy;
    tellStage("busy", busy);
  }, [busy]);
  return (
    <div ref={root} className={`app-signin jy ${wait ? "jy--wait " : ""}${low ? "fr-low " : ""}${className}`.trim()} data-ready="true" data-act={act} data-opening-wait={wait ? "true" : undefined} aria-busy={busy || Boolean(wait) || undefined} aria-label={label} role={role}>
      <div className="jy__page">
        <div className="jy-top">
          {!low && back}
          {corner && <InviteCorner busy={busy} />}
          {onSkip && (
            <button type="button" className="jy-skip" onClick={onSkip} disabled={busy}>
              {skip}
            </button>
          )}
        </div>
        {/* Decoration: a poke makes whoever is there giggle. Nothing here is needed to carry on. */}
        <div className="jy-slot" aria-hidden="true">
          <div className="jy-slot__tap" onPointerDown={() => tellStage("tap")} />
        </div>
        <div className="jy-words">
          <Words title={title} how={how} />
          {line && <p className="app-signin__line">{line}</p>}
        </div>
        <div className="jy-asks">{children}</div>
        {low && (back || at !== undefined) && (
          <div className="jy-nav">
            {back}
            {at !== undefined && <Dots at={at} says={atSays} steps={steps} />}
          </div>
        )}
        {foot && <div className="jy-foot">{foot}</div>}
      </div>
    </div>
  );
}

/** A button's words, and the three hearts while it works (`said`: what VoiceOver hears then). */
export function Working({ busy, said, children }) {
  return (
    <>
      <span className="jy-go__label">{children}</span>
      {busy && (
        <span className="jy-go__wait" aria-hidden="true">
          <Heart />
          <Heart />
          <Heart />
        </span>
      )}
      {busy && said && (
        <span className="sr-only" role="status">
          {said}
        </span>
      )}
    </>
  );
}

/** The main button. */
export function Go({ busy = false, said, children, className = "", type = "button", ...rest }) {
  return (
    <button type={type} className={`app-signin__go ${className}`.trim()} aria-busy={busy || undefined} {...rest}>
      <Working busy={busy} said={said}>
        {children}
      </Working>
    </button>
  );
}

/** The other button. */
export function Soft({ busy = false, said, children, ...rest }) {
  return (
    <button type="button" className="app-signin__passkey" aria-busy={busy || undefined} {...rest}>
      <Working busy={busy} said={said}>
        {children}
      </Working>
    </button>
  );
}

/** One of two answers, with its reason under it. */
export function Choice({ main = false, busy = false, said, label, children, ...rest }) {
  return (
    <button type="button" className={main ? "jy-choice jy-choice--main" : "jy-choice"} aria-busy={busy || undefined} {...rest}>
      <Working busy={busy} said={said}>
        <span>{label}</span>
        <small>{children}</small>
      </Working>
    </button>
  );
}

/** What went wrong, in one calm line. It's always there for VoiceOver; empty, it takes no room. */
export function Wrong({ children }) {
  const last = useRef(null);
  useEffect(() => {
    if (children && children !== last.current) tellStage("error");
    last.current = children;
  }, [children]);
  return (
    <p className="app-signin__error" role="alert">
      {children}
    </p>
  );
}

/** Puts the keyboard away as a form is sent, so the next step has the whole screen. */
export const putKeyboardAway = () => document.activeElement instanceof HTMLElement && document.activeElement.blur();
