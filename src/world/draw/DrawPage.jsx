// A love note drawn by hand (request 491). One tap from a widget, the Control or the chat's "draw"
// button opens this page on the canvas, before anything else of the app (the cold start skips the
// opening scene: src/main.jsx), so the first touch already leaves ink. One tap sends it: its strokes
// and their timing, sealed with a picture of it (the chat's photo, the notification's and the
// widgets' thumbnail), to the partner's chat.
//
// `?item=<id>` opens one: it replays stroke by stroke at the speed it was drawn (a tap skips; with
// Reduce Motion it's simply there), then "draw back" puts it under a fresh layer for the answer.
//
// Beside the square note there's their phone (request 503; `?on=lock` or `?on=home`): their real screen
// if they gave a picture of it, a drawn one if not, and only the ink is sent. One the partner drew on
// this person's screen opens over everything (ScreenDrawing.jsx). `?back=<id>` starts an answer.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { MutationObserver, useQueryClient } from "@tanstack/react-query";
import { usePartnerClock, useSession } from "../../lib/session.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { startCore, useNames } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { isStill } from "../../lib/still.js";
import { useScreens } from "../../lib/drawnScreens.js";
import NotePaper from "./NotePaper.jsx";
import PhoneScreen from "./PhoneScreen.jsx";
import { markSeen } from "./ScreenArrivals.jsx";
import ScreenDrawing from "./ScreenDrawing.jsx";
import { INKS, INK_NAMES, PAGE, PAPERS, PAPER_KEYS, SCREENS, SCREEN_TALL, SIZE_NAMES, drawingBody, pictureFile, readDrawing, recorder } from "./ink.js";
import { playDemo } from "./demo.js";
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
  return { state, ready: () => promise.current ?? Promise.resolve(state) };
}

function Ink({ ink, chosen, onPick }) {
  return (
    <button type="button" className="draw-ink" style={{ "--ink": INKS[ink] }} aria-label={`${INK_NAMES[ink]} ink`} aria-pressed={chosen} onClick={() => onPick(ink)}>
      <span />
    </button>
  );
}

function PencilMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="draw-mark">
      <path d="M5 19l1.2-4.4L15.6 5.2a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L9.4 17.8z" />
      <path d="M13.8 7l3.2 3.2M5 19l4.4-1.2" />
    </svg>
  );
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
  const queryClient = useQueryClient();

  // What's open: null (a fresh page), or a drawing { id, mine, at, drawing } from the store.
  const [opened, setOpened] = useState(null);
  const [missing, setMissing] = useState(false);
  const [answering, setAnswering] = useState(null); // the drawing a draw-back sits on
  const [replaying, setReplaying] = useState(false);
  const [paper, setPaper] = useState("cream");
  // Where it's drawn: "note" (the square paper), or their "lock" or "home" screen.
  const [shape, setShape] = useState(SCREENS.includes(params.get("on")) ? params.get("on") : "note");
  const [answers, setAnswers] = useState(null); // the drawing on a screen this one answers
  const screens = useScreens();
  const clock = usePartnerClock();
  const [ink, setInk] = useState(0);
  const [size, setSize] = useState(0);
  const [papers, setPapers] = useState(false);
  const [count, setCount] = useState(0);
  const [undone, setUndone] = useState([]);
  const [toast, setToast] = useState("");
  const [sending, setSending] = useState(false);
  const rec = useMemo(() => recorder(), [answering?.id, answers]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageRef = useRef(null);
  const readyAt = useRef(null);

  const say = useCallback((words) => {
    setToast(words);
    setTimeout(() => setToast((now) => (now === words ? "" : now)), 2600);
  }, []);

  // The run's tap-to-ink (`?t=<ms since 1970>` from the simulator run): how long until the page
  // takes ink. Only the run asks; nothing is kept or sent.
  const onReady = useCallback(() => {
    if (readyAt.current != null) return;
    readyAt.current = Date.now();
    window.dispatchEvent(new CustomEvent("ilov3u:ink-ready"));
  }, []);
  const asked = Number(params.get("t"));
  const [inkReady, setInkReady] = useState(null);
  const pageAt = Math.round(performance.timeOrigin - asked); // when the web view began this page
  useEffect(() => {
    if (!Number.isFinite(asked) || asked <= 0) return undefined;
    const show = () => readyAt.current != null && setInkReady(readyAt.current - asked);
    show();
    window.addEventListener("ilov3u:ink-ready", show);
    return () => window.removeEventListener("ilov3u:ink-ready", show);
  }, [asked]);

  // Another note (or a fresh page) in the same place: start over.
  useEffect(() => {
    setOpened(null);
    setMissing(false);
    setAnswering(null);
    setReplaying(false);
    setAnswers(null);
  }, [itemId, backTo]);

  // "draw back" from a widget or from a drawing on this person's screen: a note goes under a fresh layer;
  // one on a screen is answered on theirs.
  useEffect(() => {
    if (!backTo || core.state !== "ready") return undefined;
    let live = true;
    defaultCore()
      .open(backTo)
      .then((item) => {
        const drawing = live && item?.state === "open" ? readDrawing(item.body?.drawing) : null;
        if (!drawing) return;
        if (drawing.on) {
          setAnswers(item.id);
          setShape(drawing.on);
          return;
        }
        setAnswering({ id: item.id, ...drawing });
        setPaper(drawing.paper);
        setInk(PAPERS[drawing.paper]?.ink ?? 0);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [backTo, core.state]);

  // A drawing to open: read from this phone's store once the core is up.
  useEffect(() => {
    if (!itemId || core.state !== "ready") return;
    let live = true;
    defaultCore()
      .open(itemId)
      .then((item) => {
        if (!live) return;
        const drawing = item?.state === "open" ? readDrawing(item.body?.drawing) : null;
        if (!drawing) return setMissing(true);
        setOpened({ id: item.id, mine: Boolean(item.mine), at: item.createdAt, drawing });
        setPaper(drawing.paper);
        setReplaying(!quiet());
      })
      .catch(() => live && setMissing(true));
    return () => {
      live = false;
    };
  }, [itemId, core.state]);
  useEffect(() => {
    if (itemId && core.state !== "waiting" && core.state !== "ready") setMissing(true);
  }, [itemId, core.state]);

  const viewing = Boolean(opened) && !answering;
  // Their phone, while drawing on it or looking at one drawn on it.
  const on = viewing ? opened.drawing.on : answering || shape === "note" ? null : shape;
  const theirs = on ? screens.data?.theirs[on] : null;
  const tall = !on ? PAGE : viewing ? opened.drawing.h : (theirs?.tall ?? SCREEN_TALL);
  const under = useMemo(() => {
    if (answering) return [...answering.under, ...answering.strokes];
    if (viewing && !replaying) return [...opened.drawing.under, ...opened.drawing.strokes];
    if (viewing) return opened.drawing.under;
    return [];
  }, [answering, viewing, replaying, opened]);

  const leave = () => (location.key !== "default" ? navigate(-1) : navigate("/world/chat", { replace: true }));
  const pick = (next) => {
    setInk(next);
    haptic("selection");
  };
  const choosePaper = (key) => {
    setPaper(key);
    setPapers(false);
    // Plum on the night paper wouldn't show: the cream ink comes up, and back again in daylight.
    if (key === "night" && ink !== 6 && ink === 0) setInk(6);
    if (key !== "night" && ink === 6) setInk(0);
  };
  const changed = () => {
    setCount(rec.strokes.length);
  };
  // The simulator run (still mode only): after the one stroke its finger draws, the rest of its
  // drawing goes through the same recorder (demo.js).
  const demoPlayed = useRef(null);
  const afterStroke = () => {
    if (isStill() && demoPlayed.current !== rec) {
      demoPlayed.current = rec;
      playDemo(rec, answering ? 2 : 1, performance.now());
      pageRef.current?.redraw();
    }
    changed();
    setUndone([]);
  };
  const undo = () => {
    const gone = rec.undo();
    if (!gone) return;
    setUndone((list) => [...list, gone]);
    changed();
    pageRef.current?.redraw();
    haptic("light");
  };
  const redo = () => {
    if (!undone.length) return;
    rec.redo(undone.at(-1));
    setUndone((list) => list.slice(0, -1));
    changed();
    pageRef.current?.redraw();
  };
  const drawBack = () => {
    if (!opened) return;
    pageRef.current?.skip();
    setAnswering({ id: opened.id, ...opened.drawing });
    setPaper(opened.drawing.paper);
    setInk(PAPERS[opened.drawing.paper]?.ink ?? 0);
    setUndone([]);
    setCount(0);
    haptic("light");
  };

  async function sendIt() {
    if (sending) return;
    if (!rec.strokes.length) return say("draw something first ♡");
    if (!coreAvailable()) return say("love notes go from the ilov3u app ♡");
    setSending(true);
    const state = await core.ready();
    if (state !== "ready") {
      setSending(false);
      return say(state === "alone" ? "pair up first, then draw them one ♡" : "open ilov3u once, then send it ♡");
    }
    const drawing = drawingBody({ strokes: rec.strokes.slice(), paper, on, h: tall, under: answering ? [...answering.under, ...answering.strokes] : null, back: answering?.id ?? answers });
    if (!drawing) {
      setSending(false);
      return say("this one is very full, try a simpler note ♡");
    }
    let file;
    try {
      file = await pictureFile(drawing);
    } catch (error) {
      setSending(false);
      return say(error.message);
    }
    haptic("success");
    // It goes on from the chat (it shows there at once, with its progress), so the tap is the send.
    // The chat's code loads now, not before: the canvas opens with as little as possible.
    const { newClientId, sendMessageOptions } = await import("../../lib/chat.js");
    new MutationObserver(queryClient, sendMessageOptions(queryClient, session.data?.me?.id)).mutate({
      clientId: newClientId(),
      kind: "image",
      body: "",
      drawing,
      attachments: [{ id: `note-${Date.now()}`, file, type: "image", mime: "image/png", width: drawing.w, height: drawing.h, previewUrl: URL.createObjectURL(file) }],
    }).catch(() => {});
    navigate("/world/chat", { replace: true });
  }

  const partner = names.partner || "your partner";
  // Drawn on this person's screen: it covers everything, on their own lock or home screen.
  if (viewing && !opened.mine && opened.drawing.on) {
    const gone = () => {
      markSeen(opened.id);
      leave();
    };
    return (
      <ScreenDrawing
        id={opened.id}
        drawing={opened.drawing}
        name={names.partner === "your partner" ? "your person" : names.partner}
        behind={{ which: opened.drawing.on, picture: screens.data?.mine[opened.drawing.on]?.url ?? null }}
        onGone={gone}
        onDrawBack={() => {
          markSeen(opened.id);
          defaultCore().drawnWiped().catch(() => {});
          navigate(`/world/draw?back=${opened.id}`, { replace: true });
        }}
      />
    );
  }
  // Reading what was tapped: nothing of the canvas shows before the drawing does.
  if (itemId && !opened && !missing) return <main className="draw" data-mode="wait" aria-busy="true" />;
  const title = answering ? "draw back ♡" : viewing ? (opened.mine ? (on ? "on their screen" : "your love note") : `from ${partner}`) : on ? `${partner}’s ${on} screen` : "a love note";
  const empty = count === 0;

  return (
    <main className="draw" data-on={on ?? undefined} data-mode={answering ? "back" : viewing ? "view" : "draw"}>
      <header className="draw__top">
        <button type="button" className="draw__close" aria-label="Close" onClick={leave}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
        </button>
        <h1 className="draw__title">{title}</h1>
        <span className="draw__spacer" aria-hidden="true" />
      </header>

      {!viewing && !answering && !itemId && (
        <div className="draw__shapes" role="group" aria-label="where to draw">
          {[["note", "a note"], ["lock", "their lock screen"], ["home", "their home screen"]].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={shape === key} onClick={() => { setShape(key); setPapers(false); haptic("selection"); }}>
              {label}
            </button>
          ))}
        </div>
      )}

      <section className="draw__desk">
        <div className="draw__sheet" style={on ? { "--tall": tall / PAGE } : undefined}>
          <NotePaper
            key={on ? "phone" : "note"}
            ref={pageRef}
            tall={tall}
            screen={on ? <PhoneScreen which={on} picture={theirs?.url} tz={clock.tz} /> : null}
            paper={paper}
            under={under}
            rec={viewing || (itemId && !opened && !missing) ? null : rec}
            ink={ink}
            size={size}
            disabled={sending}
            replay={viewing && replaying ? opened.drawing.strokes : null}
            onReplayDone={() => setReplaying(false)}
            onStroke={({ full }) => (full ? say("this page is full ♡ send it?") : afterStroke())}
            onReady={onReady}
            label={viewing ? `a ${on ? "drawing on their screen" : "love note"} ${opened.mine ? "you drew" : `from ${partner}`}${replaying ? ", playing; tap to skip" : ""}` : "your love note: draw with your finger"}
          />
          {!viewing && empty && !itemId && <p className="draw__hint" aria-hidden="true">{on ? "it lands right on their phone ♡" : "draw them something ♡"}</p>}
          {missing && <p className="draw__hint draw__hint--gone">this love note isn’t here anymore ♡</p>}
        </div>
        {viewing && <p className="draw__caption">{replaying ? "tap to skip" : opened.mine ? "drawn by you" : `drawn for you by ${partner}`}</p>}
      </section>

      {viewing ? (
        <footer className="draw__tools draw__tools--view">
          {!opened.mine && (
            <button type="button" className="draw__send" onClick={drawBack}>
              <PencilMark /> draw back
            </button>
          )}
          {opened.mine && (
            <button type="button" className="draw__send draw__send--soft" onClick={() => navigate(on ? `/world/draw?on=${on}` : "/world/draw", { replace: true })}>
              <PencilMark /> draw another
            </button>
          )}
        </footer>
      ) : (
        <footer className="draw__tools">
          <div className="draw__inks" role="group" aria-label="inks">
            {INKS.map((_, i) => (
              <Ink key={i} ink={i} chosen={ink === i} onPick={pick} />
            ))}
          </div>
          <div className="draw__row">
            <div className="draw__group" role="group" aria-label="pen">
              {SIZE_NAMES.map((name, i) => (
                <button key={name} type="button" className="draw__pen" data-size={i} aria-label={`${name} pen`} aria-pressed={size === i} onClick={() => setSize(i)}>
                  <span style={{ "--ink": INKS[ink] }} />
                </button>
              ))}
            </div>
            <div className="draw__group">
              <button type="button" className="draw__tool" aria-label="Undo" disabled={!count} onClick={undo}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
              </button>
              <button type="button" className="draw__tool" aria-label="Redo" disabled={!undone.length} onClick={redo}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 14l5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>
              </button>
              {!answering && !on && (
                <button type="button" className="draw__tool draw__paper-pick" aria-label="Paper" aria-expanded={papers} onClick={() => setPapers((open) => !open)} style={{ "--paper": PAPERS[paper].fill }}>
                  <span />
                </button>
              )}
            </div>
            <button type="button" className="draw__send" disabled={sending || empty} onClick={sendIt}>
              {sending ? "sending…" : "send ♡"}
            </button>
          </div>
          {papers && !on && (
            <div className="draw__papers" role="group" aria-label="papers">
              {PAPER_KEYS.map((key) => (
                <button key={key} type="button" className="draw__paper" data-paper={key} aria-pressed={paper === key} style={{ "--paper": PAPERS[key].fill, "--mark": PAPERS[key].mark }} onClick={() => choosePaper(key)}>
                  <span />
                  {PAPERS[key].label}
                </button>
              ))}
            </div>
          )}
        </footer>
      )}
      {toast && (
        <p className="draw__toast" role="status">
          {toast}
        </p>
      )}
      {inkReady != null && <span className="sr-only" role="status" aria-label={`ink ready ${inkReady} ms, page ${pageAt} ms`}>{`ink ready ${inkReady} ms`}</span>}
    </main>
  );
}
