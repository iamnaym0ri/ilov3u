import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { defaultCore } from "../../../lib/core.js";
import { itemsKey } from "../../../lib/coreItems.js";
import { haptic } from "../../../lib/native.js";
import { tellTrouble } from "../../../lib/optimistic.js";
import { useSavePageTitle } from "../../../lib/pageTitle.js";
import { usePartnerClock } from "../../../lib/session.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { comfortFor, comfortSignal } from "../../../../shared/feelings.js";
import { SOON_DAYS, birthdayInfo } from "../../../../shared/birthday.js";
import { phoneDay } from "../../../lib/days.js";
import { TodayTag, todaySays } from "./Feeling.jsx";
import { LockIcon, Photo } from "./Photo.jsx";
import DressUp from "./rings/DressUp.jsx";
import NameTag from "./rings/NameTag.jsx";
import { ringOf } from "./rings/list.js";
import { clockText } from "../../../../shared/phoneUnits.js";
import { CARRY, GO, LEAVE, MOVE, bezier, during, mix, putBack, reducedMotion, sampled, together } from "../../mail/flight.js";
import "./sheets.css";

// Their half, to read (C, K): the photo overlapping the sheet's top, their name, form of address and line,
// their large today tag, "10:41 there" when their zone differs and "birthday in 23 days" within 30
// days, then one button: the comfort signal when their feeling needs care ("send i love you"),
// else "send a <3"; and "message". The signal is the same free heart signal as everywhere, sealed
// on this phone (the server never learns which one it was).
//
// It opens from their picture: the one on the page comes along and lands on the sheet's edge, and goes back
// to its place when the sheet does. A swipe down lets it go, as with every sheet.

const ICON = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" };
const CHIP_ICONS = {
  clock: (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  cake: (
    <svg {...ICON}>
      <path d="M4.5 20.5h15v-7a2 2 0 0 0-2-2h-11a2 2 0 0 0-2 2z" />
      <path d="M4.5 15.5c1.9 1.3 3.6 1.3 5 0s3.1-1.3 5 0 3.6 1.3 5 0M12 11.5V8.5M12 6.2c-.9-.8-.9-1.9 0-3.2.9 1.3.9 2.4 0 3.2z" />
    </svg>
  ),
};

// Their time now, on this phone's clock (12 or 24 hours; shared/phoneUnits.js).
const clock = (timeZone) => clockText(new Date(), { timeZone });

const IN_MS = 520;
const OUT_MS = 340;
/** Their picture on the page behind (the one that's showing). */
const theirPicture = () => [...document.querySelectorAll(".us-half--theirs .us-photo")].find((node) => node.offsetParent) ?? null;

/** The way in and out: the sheet from below, their picture from the page to its edge, the words one by one. */
function useWay(open) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const panel = useRef(null);
  const photo = useRef(null);
  const shade = useRef(null);
  const lifted = useRef(null);
  const drag = useRef(0);
  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
    } else if (mounted) setLeaving(true);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  /** From (or back to) the page: where their picture stands there, measured against where it lies on the sheet. */
  const way = () => {
    const there = theirPicture()?.getBoundingClientRect();
    const here = photo.current.getBoundingClientRect();
    if (!there || there.bottom < 0) return null;
    return { dx: there.left + there.width / 2 - here.left - here.width / 2, dy: there.top + there.height / 2 - here.top - here.height / 2, k: there.width / here.width };
  };
  const run = (ms, y, p, from) => {
    const opts = { duration: ms, fill: "both", easing: "linear" };
    return [
      panel.current.animate(sampled(ms, (t) => ({ transform: `translate3d(0, ${y(t).toFixed(2)}px, 0)` })), opts),
      from &&
        photo.current.animate(
          sampled(ms, (t) => ({ transform: `translate3d(${(from.dx * (1 - p(t))).toFixed(2)}px, ${(from.dy * (1 - p(t)) - y(t)).toFixed(2)}px, 0) scale(${mix(from.k, 1, p(t)).toFixed(4)})` })),
          opts,
        ),
    ];
  };

  useLayoutEffect(() => {
    if (!mounted || leaving || !panel.current) return undefined;
    panel.current.focus({ preventScroll: true });
    drag.current = 0;
    if (reducedMotion()) {
      const fade = panel.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      return () => fade.cancel();
    }
    const from = way();
    lifted.current = from && theirPicture();
    lifted.current?.setAttribute("data-in-flight", "");
    const h = panel.current.offsetHeight + 60;
    const motion = together([
      ...run(IN_MS, (t) => h * (1 - during(t, 0, 440, GO)), (t) => during(t, 0, IN_MS, CARRY), from),
      shade.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "both" }),
      ...[...panel.current.querySelectorAll("[data-rise]")].map((node, i) =>
        node.animate([{ opacity: 0, transform: "translate3d(0, 12px, 0)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 130 + Math.min(i, 6) * 34, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }),
      ),
    ]);
    motion.finished.then(() => motion.drop()).catch(() => {});
    return () => motion.drop();
  }, [mounted, leaving]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!leaving || !panel.current) return undefined;
    const calm = reducedMotion();
    const ms = calm ? 140 : OUT_MS;
    const start = drag.current;
    panel.current.style.transform = "";
    let motion;
    if (calm) motion = together([panel.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: "both" })]);
    else {
      const h = panel.current.offsetHeight + 60;
      const from = lifted.current ? way() : null;
      motion = together([
        // (pulled down already: the picture leaves from where the finger had it)
        ...run(ms, (t) => mix(start, h, during(t, 0, ms, start ? bezier(0.3, 0.4, 0.7, 1) : LEAVE)), (t) => 1 - during(t, 0, ms - 20, MOVE), from),
        shade.current.animate([{ opacity: Number(getComputedStyle(shade.current).opacity) }, { opacity: 0 }], { duration: ms, easing: "ease-in", fill: "both" }),
      ]);
    }
    const timer = setTimeout(() => {
      lifted.current?.removeAttribute("data-in-flight");
      setMounted(false);
      setLeaving(false);
    }, ms);
    return () => {
      clearTimeout(timer);
      motion.drop();
    };
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => putBack({ el: lifted.current }), []);
  return { mounted, leaving, panel, photo, shade, drag };
}

/** The sheet follows a finger down, and is let go past a point or with a flick. */
function useSwipeAway({ panel, shade, drag, on, onClose }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const node = panel.current;
    if (!on || !node) return undefined;
    let start = null;
    const put = (y, animate) => {
      drag.current = Math.max(0, y);
      node.style.transition = animate ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
      node.style.transform = y ? `translate3d(0, ${y > 0 ? y : y / 6}px, 0)` : "";
      shade.current.style.opacity = y > 0 ? String(Math.max(0, 1 - y / node.offsetHeight)) : "";
    };
    const down = (event) => (start = event.touches.length === 1 ? { y: event.touches[0].clientY, at: performance.now() } : null);
    const move = (event) => {
      if (!start) return;
      if (event.cancelable) event.preventDefault();
      put(event.touches[0].clientY - start.y, false);
    };
    const up = (event) => {
      if (!start) return;
      const y = event.changedTouches[0].clientY - start.y;
      const speed = y / Math.max(1, performance.now() - start.at);
      start = null;
      if (y > 110 || (y > 30 && speed > 0.5)) {
        node.style.transition = "none";
        close.current?.();
      } else put(0, true);
    };
    node.addEventListener("touchstart", down, { passive: true });
    node.addEventListener("touchmove", move, { passive: false });
    node.addEventListener("touchend", up);
    node.addEventListener("touchcancel", up);
    return () => {
      node.removeEventListener("touchstart", down);
      node.removeEventListener("touchmove", move);
      node.removeEventListener("touchend", up);
      node.removeEventListener("touchcancel", up);
    };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function PartnerSheet({ open, onClose, partner, name, today, onSent, me = null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { tz } = usePartnerClock();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const { mounted, leaving, panel, photo, shade, drag } = useWay(open);
  useSwipeAway({ panel, shade, drag, on: mounted && !leaving, onClose });
  const flying = useRef(null);
  const worn = useRef(null);
  const [dressing, setDressing] = useState(false);
  const savePage = useSavePageTitle();
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    setSent(false);
    setFailed(false);
    const onKey = (event) => event.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  useEffect(() => {
    if (!sent) return undefined;
    const timer = setTimeout(() => setSent(false), 2000);
    return () => clearTimeout(timer);
  }, [sent]);
  // The last of them stays on the sheet while it goes.
  const kept = useRef(null);
  if (open) kept.current = { partner, name, today };
  if (!mounted) return null;
  if (kept.current) ({ partner, name, today } = kept.current);

  /** The heart leaves the button and lands on their picture, which takes it. */
  const fly = () => {
    const node = flying.current;
    if (!node || reducedMotion()) return;
    const from = button.current.getBoundingClientRect();
    const to = photo.current.getBoundingClientRect();
    const box = panel.current.getBoundingClientRect();
    const x0 = from.left + 34 - box.left, y0 = from.top + from.height / 2 - box.top, x1 = to.left + to.width / 2 - box.left, y1 = to.top + to.height * 0.62 - box.top;
    node.animate(
      sampled(560, (t) => {
        const p = during(t, 0, 540, CARRY);
        return {
          transform: `translate3d(${(mix(x0, x1, p) + Math.sin(Math.PI * p) * 34).toFixed(1)}px, ${mix(y0, y1, p).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(-22 * Math.sin(Math.PI * p)).toFixed(1)}deg) scale(${mix(0.6, 1.3, p).toFixed(3)})`,
          opacity: Math.min(during(t, 0, 60), 1 - during(t, 500, 560)),
        };
      }),
      { duration: 560, easing: "linear" },
    );
    photo.current.animate([{ transform: "none" }, { transform: "scale(1.09)", offset: 0.35 }, { transform: "scale(0.985)", offset: 0.68 }, { transform: "none" }], { duration: 420, delay: 500, easing: "ease-out" });
  };

  const comfort = comfortFor(today.feeling);
  const birthday = partner?.birthday ? birthdayInfo(phoneDay(), partner.birthday) : null;
  const chips = [];
  if (tz && tz !== phoneZone()) chips.push({ icon: "clock", text: `${clock(tz)} there` });
  if (birthday?.daysUntil > 0 && birthday.daysUntil <= SOON_DAYS) chips.push({ icon: "cake", text: `birthday in ${birthday.daysUntil} ${birthday.daysUntil === 1 ? "day" : "days"}` });
  if (birthday?.isBirthday) chips.push({ icon: "cake", text: "birthday today ♡" });

  // request 445 A5: "sent" at once; the core sends it behind, and says so if it didn't go.
  const send = () => {
    setFailed(false);
    haptic("success");
    fly();
    setSent(true);
    onSent?.();
    defaultCore()
      .send("signal", comfortSignal(comfort))
      .then(
        () => queryClient.invalidateQueries({ queryKey: itemsKey }),
        () => {
          haptic("warning");
          setSent(false);
          setFailed(true);
          tellTrouble({ words: "that didn’t reach them", retry: send });
        },
      );
  };

  return createPortal(
    <div className="us-psheet" role="presentation" data-leaving={leaving || undefined}>
      <span ref={shade} className="us-psheet__shade" onClick={() => onClose?.()} aria-hidden="true" />
      <div ref={panel} className="us-psheet__panel" role="dialog" aria-modal="true" aria-label={`${name}’s half`} tabIndex={-1}>
        <span className="us-psheet__grabber" aria-hidden="true" />
        <button type="button" className="us-psheet__close" aria-label="close" onClick={() => onClose?.()}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <span ref={photo} className="us-psheet__photo">
          <span ref={worn}>
            <Photo picture={partner?.picture} name={name} ring={partner?.ring} size={104} flip={Boolean(ringOf(partner?.ring)?.faces)} together />
          </span>
          <button type="button" className="us-psheet__dress" aria-label={`change how ${name}’s picture and name look`} onClick={() => (haptic("light"), setDressing(true))}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M10 3.4c.8 5.1 2.6 6.9 7.7 7.7-5.1.8-6.9 2.6-7.7 7.7-.8-5.1-2.6-6.9-7.7-7.7 5.1-.8 6.9-2.6 7.7-7.7ZM18.6 14.6c.4 2.3 1.2 3.1 3.4 3.5-2.2.4-3 1.2-3.4 3.5-.4-2.3-1.2-3.1-3.4-3.5 2.2-.4 3-1.2 3.4-3.5Z" />
            </svg>
          </button>
        </span>
        <h2 className="us-psheet__name" data-own={partner?.nameLook && partner?.name ? "" : undefined} data-rise="">
          {partner?.nameLook && partner?.name ? <NameTag name={name} look={partner.nameLook} size={42} width={Math.min(window.innerWidth, 680) - 56} /> : name}
        </h2>
        {partner?.address && <p className="us-psheet__address" data-rise="">{partner.address}</p>}
        {partner?.line && <p className="us-psheet__line" data-rise="">{partner.line}</p>}
        {(today.feeling || today.battery != null) && (
          <div className="us-psheet__tag" data-rise="" aria-label={todaySays(today)} role="img">
            <TodayTag feeling={today.feeling} battery={today.battery} size="l" />
          </div>
        )}
        {chips.length > 0 && (
          <p className="us-psheet__chips" data-rise="">
            {chips.map((chip) => (
              <span key={chip.text} className="us-psheet__chip">
                {CHIP_ICONS[chip.icon]}
                {chip.text}
              </span>
            ))}
          </p>
        )}
        <div className="us-psheet__buttons" data-rise="">
          <button ref={button} type="button" className={`us-button us-button--primary${sent ? " is-sent" : ""}`} onClick={send} disabled={sent} aria-live="polite">
            <span key={sent ? "sent" : "send"} className="us-button__words">
              {sent ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.2 4.2L19 7" />
                </svg>
              ) : (
                <HeartIcon />
              )}
              <span>{sent ? <>sent <span aria-hidden="true">♡</span></> : (comfort?.button ?? "send a <3")}</span>
            </span>
          </button>
          <button type="button" className="us-button" onClick={() => navigate("/world/chat")}>
            <span className="us-button__words">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 4.5c4.7 0 8 3 8 6.8s-3.3 6.8-8 6.8c-1 0-2-.1-2.9-.4L5 19.5l1.1-3.6C4.8 14.7 4 13.1 4 11.3 4 7.5 7.3 4.5 12 4.5z" />
              </svg>
              message
            </span>
          </button>
        </div>
        {failed && (
          <p className="us-quiet" role="alert">
            that didn’t send. try again?
          </p>
        )}
        <p className="us-psheet__foot" data-rise="">
          <LockIcon />
          <span>
            {name}’s photo and words are theirs alone. the look, either of you can change.
          </span>
        </p>
        <span ref={flying} className="us-psheet__heart" aria-hidden="true">
          <HeartIcon size={30} />
        </span>
      </div>
      {dressing && (
        <DressUp
          forThem
          from={worn}
          start={{ picture: partner?.picture ?? null, ring: partner?.ring ?? null, name, nameLook: partner?.nameLook ?? null }}
          partner={me}
          them="you"
          onKeep={({ ring, nameLook }) => savePage.mutate({ wear: { theirs: { ring, nameLook } } })}
          onGone={() => setDressing(false)}
        />
      )}
    </div>,
    document.body,
  );
}

const HeartIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 20.5C5.4 16 3.3 11.8 4.4 8.5 5.5 5.3 9.8 4.8 12 8.3 14.2 4.8 18.5 5.3 19.6 8.5 20.7 11.8 18.6 16 12 20.5Z" fill="currentColor" />
  </svg>
);
