// A drawing's own page (requests 491, 503; round 3: the canvas is the sketchbook's, sketchbook/Easel.jsx). One tap from
// a widget, the Control or the chat's "draw" opens it on the canvas, before anything else of the app (the cold start
// skips the opening scene: src/main.jsx), so the first touch already leaves ink. One tap sends it.
//
// `/world/draw` is a love note; `?on=lock` or `?on=home` is the partner's phone; `?back=<id>` starts an answer: a note
// goes under a fresh layer, one on a screen is answered on theirs. `?item=<id>` opens one: it replays stroke by stroke
// at the speed it was drawn (a tap skips; with Reduce Motion it's simply there). One the partner drew on this person's
// screen opens over everything, on their own wallpaper (ScreenDrawing.jsx), and goes from there into the sketchbook.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { usePartnerClock, useSession } from "../../lib/session.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { startCore, useNames } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { isStill } from "../../lib/still.js";
import { useScreens, useTheirDoors, wipe } from "../../lib/drawnScreens.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import Easel from "../sketchbook/Easel.jsx";
import Phone from "../sketchbook/Phone.jsx";
import { CloseMark } from "../sketchbook/Colours.jsx";
import { PENS, WIDE } from "../sketchbook/strokes.js";
import NotePaper from "./NotePaper.jsx";
import { markSeen } from "./ScreenArrivals.jsx";
import ScreenDrawing from "./ScreenDrawing.jsx";
import { INKS, PAGE, SCREENS, readDrawing } from "./ink.js";
import { playDemo } from "./demo.js";
import { useSetup } from "./setup/useSetup.jsx";
import { useAskWallpaper, useSendDrawing } from "./useSendDrawing.js";
import "./draw.css";

// Reduce Motion: no replay. The simulator's still mode answers "reduce" everywhere, but the replay is
// what its run watches here: it plays there.
const quiet = () => !isStill() && typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The core, started for this person once the kept session is back (a cold start may begin here). */
function useCoreReady(session) {
  const me = session.data?.me;
  const space = session.data?.space;
  const [state, setState] = useState(coreAvailable() ? "waiting" : "unavailable");
  const promise = useRef(null);
  const now = useRef(state);
  now.current = state;
  useEffect(() => {
    if (!coreAvailable()) return;
    if (session.isSuccess && (!me?.id || !space)) {
      setState("alone");
      return;
    }
    if (!me?.id) return;
    let live = true;
    // Someone in a space has their keys (they're never made here: `hasKeys` stops the core making any).
    promise.current = startCore({ userId: me.id, hasKeys: true, inSpace: true })
      .then((result) => result.state)
      .catch(() => "error");
    promise.current.then((result) => live && setState(result));
    return () => {
      live = false;
    };
  }, [me?.id, Boolean(space), session.isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = useCallback(() => promise.current ?? Promise.resolve(now.current), []);
  return { state, ready };
}

/** The simulator run's hand (still mode only): the rest of its drawing after the one stroke its finger draws. */
function demoHand(pen) {
  const k = WIDE / PAGE;
  return {
    begin: (x, y, at, { ink, size }) => pen.begin([x * k, y * k], at, { tool: "ink", color: INKS[ink], size: PENS[size] }),
    add: (x, y, at) => pen.move([[x * k, y * k, at]]),
    end: (at) => pen.end(at),
  };
}

export default function DrawPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const itemId = params.get("item");
  const backTo = itemId ? null : params.get("back");
  const session = useSession();
  const core = useCoreReady(session);
  const names = useNames();
  const screens = useScreens();
  const clock = usePartnerClock();
  const doors = useTheirDoors();
  const quietNow = clock.quiet ? inQuietHours({ tz: clock.tz, quietStart: clock.quiet.start, quietEnd: clock.quiet.end }) : false;
  const askWallpaper = useAskWallpaper(core.ready);
  const setup = useSetup();
  const send = useSendDrawing(core.ready);
  const partner = names.partner || "your partner";

  // What's open: null, or a drawing { id, mine, at, drawing } from the store.
  const [opened, setOpened] = useState(null);
  const [missing, setMissing] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const paperRef = useRef(null);
  const asked = itemId ?? backTo;

  // The run's tap-to-ink (`?t=<ms since 1970>` from the simulator run): how long until the page
  // takes ink. Only the run asks; nothing is kept or sent.
  const readyAt = useRef(null);
  const onReady = useCallback(() => {
    if (readyAt.current != null) return;
    requestAnimationFrame(() => {
      readyAt.current ??= Date.now();
      window.dispatchEvent(new CustomEvent("ilov3u:ink-ready"));
    });
  }, []);
  const since = Number(params.get("t"));
  const [inkReady, setInkReady] = useState(null);
  const pageAt = Math.round(performance.timeOrigin - since); // when the web view began this page
  useEffect(() => {
    if (!Number.isFinite(since) || since <= 0) return undefined;
    const show = () => readyAt.current != null && setInkReady(readyAt.current - since);
    show();
    window.addEventListener("ilov3u:ink-ready", show);
    return () => window.removeEventListener("ilov3u:ink-ready", show);
  }, [since]);

  // A drawing to open or to answer: read from this phone's store once the core is up.
  useEffect(() => {
    setOpened(null);
    setMissing(false);
    setReplaying(false);
  }, [asked]);
  useEffect(() => {
    if (!asked) return undefined;
    if (core.state !== "ready") {
      if (core.state !== "waiting") setMissing(true);
      return undefined;
    }
    let live = true;
    defaultCore()
      .open(asked)
      .then((item) => {
        if (!live) return;
        const drawing = item?.state === "open" ? readDrawing(item.body?.drawing) : null;
        if (!drawing) return setMissing(true);
        setOpened({ id: item.id, mine: Boolean(item.mine), at: item.createdAt, drawing });
        setReplaying(Boolean(itemId) && !quiet());
      })
      .catch(() => live && setMissing(true));
    return () => {
      live = false;
    };
  }, [asked, itemId, core.state]);

  const under = useMemo(() => (opened ? (replaying ? opened.drawing.under : [...opened.drawing.under, ...opened.drawing.strokes]) : []), [opened, replaying]);
  const leave = () => (location.key !== "default" ? navigate(-1) : navigate("/world/chat", { replace: true }));
  const answerIt = () => {
    paperRef.current?.skip();
    haptic("light");
    navigate(`/world/draw?back=${opened.id}`, { replace: true });
  };
  const demoPlayed = useRef(false);
  const afterStroke = (pen) => {
    if (!isStill() || demoPlayed.current) return;
    demoPlayed.current = true;
    playDemo(demoHand(pen), backTo ? 2 : 1, performance.now());
  };
  const inkSaid = inkReady != null && <span className="sr-only" role="status" aria-label={`ink ready ${inkReady} ms, page ${pageAt} ms`}>{`ink ready ${inkReady} ms`}</span>;

  // ---------- drawing ----------
  // An answer waits for what it answers (a breath); if that's gone, it's simply a fresh one.
  if (!itemId && (!backTo || opened || missing)) {
    const answer = backTo && opened ? opened : null;
    const on = answer ? answer.drawing.on : SCREENS.includes(params.get("on")) ? params.get("on") : null;
    return (
      <>
        <Easel
          key={answer?.id ?? "fresh"}
          slot={answer ? "back" : "note"}
          start={{ ...(on ? { place: "phone", on } : answer ? { place: "page" } : {}) }}
          answer={answer}
          phone={{ name: partner, tz: clock.tz, screens: screens.data, doors, quiet: quietNow }}
          askWallpaper={askWallpaper}
          send={send}
          onReady={onReady}
          afterStroke={afterStroke}
          // It goes on from the chat (it shows there at once, with its progress).
          onClose={(done) => (done ? navigate("/world/chat", { replace: true }) : leave())}
        />
        {inkSaid}
      </>
    );
  }

  // ---------- looking ----------
  // Drawn on this person's screen: over their own wallpaper, and from there into the book. (Opened from outside, the
  // page with the book is where one is then.)
  if (opened && !opened.mine && opened.drawing.on && screens.data)
    return (
      <>
        <ScreenDrawing
          id={opened.id}
          drawing={opened.drawing}
          name={names.partner === "your partner" ? "your person" : names.partner}
          screen={screens.data.mine[opened.drawing.on]}
          cold
          onGone={() => {
            markSeen(opened.id);
            if (location.key !== "default") navigate(-1);
            else navigate("/world/play", { replace: true });
          }}
          onDrawBack={() => {
            markSeen(opened.id);
            wipe(opened.id);
            navigate(`/world/draw?back=${opened.id}`, { replace: true });
          }}
          onSetup={() => setup.show({})}
        />
        {setup.inFront}
      </>
    );
  if (opened && !opened.mine && opened.drawing.on) return <main className="draw" data-mode="wait" aria-busy="true" />;
  // Reading what was tapped: nothing shows before the drawing does.
  if (!opened && !missing) return <main className="draw" data-mode="wait" aria-busy="true" />;
  const { on = null, h = PAGE, strokes = [], paper = "cream" } = opened?.drawing ?? {};
  const words = `a ${on ? "drawing on their screen" : "love note"} ${opened?.mine ? "you drew" : `from ${partner}`}${replaying ? ", playing; tap to skip" : ""}`;
  const paperNode = opened && <NotePaper ref={paperRef} tall={h} screen={on ? <span /> : null} paper={paper} under={under} rec={null} ink={0} size={0} replay={replaying ? strokes : null} onReplayDone={() => setReplaying(false)} onReady={onReady} label={words} />;
  return (
    <main className="draw" data-on={on ?? undefined} data-mode="view" data-by={opened && !opened.mine ? "them" : "me"}>
      <header className="draw__top">
        <button type="button" className="draw__close" aria-label="Close" onClick={leave}>
          <CloseMark />
        </button>
        <h1 className="draw__title">{missing ? "gone" : opened.mine ? (on ? `on ${partner}’s phone` : "your love note") : `from ${partner}`}</h1>
      </header>
      <section className="draw__desk">
        {missing ? (
          <p className="draw__gone">this drawing isn’t here anymore ♡</p>
        ) : (
          <div className="draw__sheet" style={{ "--tall": h / PAGE }}>
            {on ? (
              <Phone which={on} screen={screens.data?.theirs[on] ?? null} tz={clock.tz} tall={h}>
                {paperNode}
              </Phone>
            ) : (
              paperNode
            )}
          </div>
        )}
        {opened && <p className="draw__caption">{replaying ? "tap to skip" : opened.mine ? "drawn by you" : `drawn for you by ${partner}`}</p>}
      </section>
      <footer className="draw__foot">
        {opened && !opened.mine ? (
          <button type="button" className="draw__send" onClick={answerIt}>
            draw back
          </button>
        ) : (
          <button type="button" className="draw__send" onClick={() => navigate(on ? `/world/draw?on=${on}` : "/world/draw", { replace: true })}>
            draw another
          </button>
        )}
      </footer>
      {inkSaid}
    </main>
  );
}
