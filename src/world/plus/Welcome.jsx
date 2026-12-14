// Welcome to plus (lists/83, PROPOSAL section 7): the opening moment, then six "yours now" slides and the
// summary card; or, after a restore, "welcome back" alone. The intro design's pages and timings as they
// are. Plus is already on when this opens; nothing here waits on it. Between two pages the track slides
// (or, with Reduce Motion, cross-fades); a page on its way out never covers the next (frame.css).
// Behind PLUS_ON (PlusHost.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { cast, renumber, SLIDES, WELCOME, welcomeOpenHTML, welcomeSlideHTML } from "./markup.js";
import { BackIcon, Frame } from "./Frame.jsx";

const W = 390;
const PAY = 3700, PAY_RESTORE = 1600; // the payoff ("ilov3u plus" lands), ms
const OPEN_MS = 5000; // the opening's build ends (the button is up)
const SETTLE_MS = { "w-signals": 1640, "w-notif": 1760, "w-widgets": 1720, "w-looks": 1860, "w-shrine": 1960, "w-memories": 1860, "w-all": 1600 };
const IGNORE_MS = 1000; // a tap in the opening's first second does nothing
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `restore`: "welcome back". `paired`: the line under the logo says both, now. `onDone`: into the app. */
export default function Welcome({ restore = false, paired = false, me, partner, onDone }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const started = useRef(0);
  const fast = useRef(false);
  const settled = useRef(false);
  const timers = useRef([]);
  const last = restore ? 0 : SLIDES.length;
  const html = useMemo(() => {
    const pages = [welcomeOpenHTML({ restore, paired }), ...(restore ? [] : SLIDES.map((_, n) => welcomeSlideHTML(n)))];
    return cast(pages.join(""), { me: me || "you", partner: partner || "your person" });
  }, [restore, paired, me, partner]);

  const pages = () => [...(track.current?.querySelectorAll(":scope > .page") ?? [])];
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));

  // Drawn once: every page held on its first frame; the opening measured (where the lockup's <3 lands).
  useEffect(() => {
    const root = track.current;
    renumber(root);
    pages().forEach((p) => {
      p.classList.add("b", "is-ready");
      p.dataset.state = "ready";
    });
    const open = pages()[0];
    const lk = open.querySelector(".wo-logo .lk-mk");
    if (lk) {
      let x = 0, y = 0;
      for (let el = lk; el && el !== open; el = el.offsetParent) {
        x += el.offsetLeft;
        y += el.offsetTop;
      }
      open.style.setProperty("--hx", `${(W / 2 - (x + lk.offsetWidth / 2)).toFixed(1)}px`);
      open.style.setProperty("--cx", `${W / 2}px`);
      open.style.setProperty("--cy", `${(y + lk.offsetHeight / 2).toFixed(1)}px`);
    }
    return () => timers.current.forEach(clearTimeout);
  }, [html]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page turned to builds; the one before it finishes, once it's out of sight.
  useEffect(() => {
    const all = pages();
    const p = all[at];
    if (!p) return;
    all.forEach((other, k) => other.classList.toggle("is-here", k === at));
    p.classList.remove("b", "is-ready", "is-active");
    void p.offsetWidth; // restart its animations
    p.classList.add("b", "is-active");
    p.dataset.state = "active";
    started.current = performance.now();
    settled.current = calm();
    const leaving = all.filter((other, k) => k !== at && other.dataset.state === "active");
    later(480, () => leaving.forEach((other) => {
      other.classList.remove("b", "is-active");
      other.dataset.state = "done";
    }));
    if (at === 0) {
      const pay = restore ? PAY_RESTORE : PAY;
      if (!calm()) {
        later(420, () => haptic("medium"));
        later(560, () => haptic("light"));
        if (!restore) later(3100, () => haptic("light"));
        later(pay + 300, () => haptic("light"));
      }
      later(OPEN_MS - (PAY - pay), () => (settled.current = true));
    } else later(SETTLE_MS[SLIDES[at - 1]?.id] ?? 1800, () => (settled.current = true));
  }, [at, html]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n) => setAt(Math.max(restore ? 0 : 1, Math.min(last, n)));
  const finish = () => {
    haptic("light");
    onDone();
  };
  // The opening: nothing in its first second; while it's still building, the rest plays at 4x up to
  // its button (the confetti keeps its own pace), so the payoff is never skipped; then on.
  const openingNext = () => {
    const t = performance.now() - started.current;
    if (!settled.current) {
      if (t < IGNORE_MS || fast.current) return;
      fast.current = true;
      const open = pages()[0];
      open.getAnimations({ subtree: true }).filter((a) => !a.effect?.target?.closest?.(".wo-confetti")).forEach((a) => (a.playbackRate = 4));
      const end = OPEN_MS - (PAY - (restore ? PAY_RESTORE : PAY));
      later(Math.max(0, (end - t) / 4), () => (settled.current = true));
      return;
    }
    if (restore) finish();
    else go(1);
  };

  // The small "try it" moments, as the prototype has them.
  const restart = (el, cls) => {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  const onClick = (event) => {
    const t = event.target;
    const el = t.closest("button");
    if (at === 0) {
      if (t.closest(".wo-tap") || t.closest(".js-wo-go")) openingNext();
      return;
    }
    if (!el) return;
    const root = track.current;
    if (el.matches(".ws-tile")) {
      const toast = root.querySelector(".ws-toast");
      toast.querySelector(".tl").textContent = el.dataset.label;
      restart(el, "tap");
      restart(toast, "tap");
    } else if (el.matches(".wl-chat .sw")) {
      const chat = root.querySelector(".wl-chat");
      chat.classList.add("user");
      chat.dataset.look = el.dataset.look;
      chat.style.setProperty("--ri", el.style.getPropertyValue("--i"));
    } else if (el.matches(".wl-wp")) {
      const chat = root.querySelector(".wl-chat");
      chat.classList.add("user");
      chat.dataset.wall = chat.dataset.wall === "on" ? "off" : "on";
    } else if (el.matches(".wn-ans")) {
      const sent = root.querySelector(".wn-sent");
      sent.querySelector(".tl").textContent = el.dataset.label;
      restart(el, "tap");
      restart(sent, "tap");
    } else if (el.matches(".ww-th, .ww-tm")) {
      const ww = root.querySelector(".ww");
      const k = el.dataset.ph ? "ph" : "tm";
      ww.closest(".wd").classList.add("user");
      ww.dataset[k] = el.dataset[k];
      ww.closest(".wd").querySelector(`.r-${k}`)?.style.setProperty("--ri", el.style.getPropertyValue("--i"));
    } else if (el.matches(".wx-hero")) {
      if (!calm()) el.getAnimations({ subtree: true }).forEach((a) => {
        a.currentTime = a.effect.getTiming().delay;
        a.play();
      });
    } else if (el.matches(".wr-pol")) {
      const FRAMES = ["paper", "yarn", "satin"];
      el.dataset.frame = FRAMES[(FRAMES.indexOf(el.dataset.frame) + 1) % FRAMES.length];
      const screen = el.closest(".wr-screen");
      screen.classList.add("user");
      screen.dataset.frame = el.dataset.frame;
    } else return;
    haptic("light");
  };

  const slide = Math.max(0, at - 1); // 0..6 on the slides
  const dots = SLIDES.length - 1; // six dots, then the heart for the summary
  const atEnd = at === last;
  return (
    <Frame
      label="welcome to ilov3u plus"
      welcome
      top={
        <header className="topbar" style={{ opacity: at === 0 ? 0 : 1, transition: "opacity 240ms ease" }} aria-hidden={at === 0}>
          <div className="top-left">
            <button type="button" className="icon-btn back" aria-label="back" hidden={at <= 1} onClick={() => go(at - 1)}>
              <BackIcon />
            </button>
          </div>
          <nav className="dots wdots" aria-label={`welcome slide ${slide + 1} of ${SLIDES.length}`}>
            {Array.from({ length: dots }, (_, n) => (
              <button key={n} type="button" className="dot" aria-label={`slide ${n + 1} of ${SLIDES.length}`} aria-current={n === slide ? "step" : "false"} onClick={() => go(n + 1)} />
            ))}
            <span className="dot-heart" aria-hidden="true">
              <svg className="o" viewBox="0 0 24 24">
                <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" />
              </svg>
              <svg className="f" viewBox="0 0 24 24" style={{ opacity: atEnd ? 1 : 0, transition: "opacity 240ms ease" }}>
                <path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.8 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.3 4.4 6.7-1.7 4.7-9.2 9.3-9.2 9.3z" />
              </svg>
            </span>
            <span className="dot-pill" style={{ transform: `translate3d(${Math.min(slide, dots - 1) * 16 - 6}px,0,0)`, opacity: atEnd ? 0 : 1, transition: "transform 360ms cubic-bezier(.22,1,.36,1), opacity 240ms ease" }} />
          </nav>
          <button type="button" className="skip" hidden={at === 0 || atEnd} onClick={() => go(last)}>
            skip
          </button>
        </header>
      }
      foot={
        <footer className={`cta-bar${at === 0 ? " away" : ""}`} style={{ opacity: at === 0 ? 0 : 1, transform: at === 0 ? "translate3d(0,18px,0)" : "none", transition: "opacity 240ms ease, transform 240ms ease" }}>
          <button type="button" className="btn btn-primary js-next" onClick={() => (atEnd ? finish() : go(at + 1))}>
            <span className="cta-label">{atEnd ? WELCOME.last : WELCOME.cta}</span>
          </button>
        </footer>
      }
    >
      <div ref={track} className="track" style={{ transform: `translate3d(${-at * W}px,0,0)` }} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
    </Frame>
  );
}
