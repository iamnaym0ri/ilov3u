// Switching the whole lock screen on for the partner's drawings (request 579): four steps, each one picture, one sentence and
// one button. The app takes them where they have to go, sees by itself when they're back, and tries it out at the end. It can
// be left at any time and goes on where it was. The rules are in wholeScreen.js.
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { haptic } from "../../lib/native.js";
import { localStore } from "../../lib/deviceUser.js";
import { doorsKey, keepMine, screenDoors, useGiveWallpaper, wallAnswers } from "../../lib/drawnScreens.js";
import { HELLO } from "../sketchbook/hello.js";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import Phone from "../sketchbook/Phone.jsx";
import { ontoPhone } from "../sketchbook/strokes.js";
import { SCREEN_TALL } from "./ink.js";
import { HelperArt, QuestionArt, SwitchArt } from "./wholeArt.jsx";
import { goesOn, keptStep, openLink, runLink, START, STEPS, WALL_LINK } from "./wholeScreen.js";
import { myTall, PLACE_IT, usePlacing, WallShell } from "./WallShell.jsx";

const KEPT = "wall:setup";
const read = () => keptStep(localStore.getItem(KEPT));
const keep = (state) => {
  try {
    if (state) localStore.setItem(KEPT, JSON.stringify({ step: state.step, went: state.went, ranAt: state.ranAt }));
    else localStore.removeItem(KEPT);
  } catch {
    // Private storage off: it begins again.
  }
};
/** Out of the app: iOS opens it (Capacitor hands every address that isn't the app's to the phone). */
const leave = (link) => window.location.assign(link);

const SAYS = {
  missing: "it isn’t there yet. add it first, then we go on ♡",
  later: "no hurry. i’ll ask again whenever you like.",
  again: "that didn’t quite go through. once more?",
};

/** `screen`: the wallpaper given now, or null. `came`: { what } as Shortcuts sent them back, a new object each time. `on`: it's on already. `onClose()`. */
export default function WholeScreen({ screen = null, name, came = null, on = false, onClose }) {
  const queryClient = useQueryClient();
  const give = useGiveWallpaper();
  const [state, setState] = useState(() => {
    const kept = read();
    // (It ran once for the question; whether it runs by itself is seen at the last step.)
    return on && !["yes", "switch"].includes(kept.step) ? { ...START, step: "done" } : kept;
  });
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notYet, setNotYet] = useState(false);
  const [say, setSay] = useState("");
  const now = useRef(state);
  const turn = useRef(0);
  const { photo, spot, hold, style, choose, drop, input } = usePlacing({ onTrouble: setSay });
  const tall = myTall();
  const ink = useMemo(() => ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [tall]);

  const go = (next) => {
    now.current = next;
    setState(next);
    keep(next.step === "done" ? null : next);
  };
  const tryIt = async (loud) => {
    const mine = ++turn.current;
    setNotYet(false);
    setTesting(loud);
    const ran = await wallAnswers();
    if (mine !== turn.current) return;
    setTesting(false);
    queryClient.invalidateQueries({ queryKey: doorsKey });
    if (ran) {
      haptic("success");
      setSay("");
      go({ ...START, step: "done" });
    } else if (loud) setNotYet(true);
  };
  const look = async (what = null) => {
    if (now.current.step === "done") return;
    const doors = await screenDoors();
    const was = now.current;
    if (was.step === "done" || !doors.available) return;
    const next = goesOn(was, { came: what, doors });
    if (next === was) return;
    if (next.step !== was.step) {
      turn.current += 1;
      setTesting(false);
      setNotYet(false);
    }
    setSay(SAYS[next.say] ?? "");
    go({ step: next.step, went: next.went, ranAt: next.ranAt });
    if (next.test) tryIt(next.test === "loud");
  };
  // Back in the app: by Shortcuts' own word when it sends one (it comes a moment after), else by themselves.
  const soon = useRef(0);
  useEffect(() => {
    clearTimeout(soon.current);
    look(came?.what ?? null);
  }, [came]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const back = () => {
      clearTimeout(soon.current);
      if (document.visibilityState === "visible") soon.current = setTimeout(() => look(), 500);
    };
    document.addEventListener("visibilitychange", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      clearTimeout(soon.current);
      turn.current += 1;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const usePhoto = async () => {
    haptic("light");
    setSay("");
    setBusy(true);
    try {
      if (photo) await give.mutateAsync({ which: "lock", file: photo.file, spot });
      else if (!(await screenDoors()).wallpaper) await keepMine(screen);
      if (!(await screenDoors()).wallpaper) throw new Error();
      haptic("success");
      drop();
      go({ ...now.current, step: "helper", went: false });
    } catch (error) {
      setSay(error?.message && photo ? error.message : "that didn’t work. pick the photo once more?");
    } finally {
      setBusy(false);
    }
  };
  const off = async (link) => {
    haptic("light");
    setSay("");
    setNotYet(false);
    turn.current += 1;
    const ranAt = state.step === "yes" ? ((await screenDoors()).ranAt ?? null) : state.ranAt;
    go({ ...now.current, went: true, ranAt });
    leave(link);
  };

  const { step } = state;
  const steps = {
    photo: photo
      ? { title: "is that it?", words: PLACE_IT, button: "that’s my wallpaper", act: usePhoto }
      : { title: "your photo", words: "which photo is on your lock screen? drawings go on top, yours stays.", button: screen?.wall ? "use this one" : "pick the photo", act: screen?.wall ? usePhoto : choose },
    helper: { title: "our little helper", words: "apps can’t change a wallpaper, Apple’s Shortcuts can. ours is ready-made.", button: "add it", act: () => off(WALL_LINK || "shortcuts://") },
    yes: { title: "say yes once", words: "iOS asks if ilov3u may do this. tap allow.", button: "ask me", act: () => off(runLink()) },
    switch: notYet
      ? { title: "not yet", words: "the switch is still off.", button: "take me there", act: () => off(openLink()) }
      : { title: "the last switch", words: "so it works while your phone sleeps. iOS lets only you turn it on.", button: testing ? "having a look…" : "take me there", act: () => off(openLink()) },
    done: { title: "that’s it ♡", words: `${name} can draw on your whole screen now.`, button: "lovely" },
  };
  const { title, words, button, act } = steps[step];
  const art = { helper: <HelperArt />, yes: <QuestionArt />, switch: <SwitchArt />, done: <InkCanvas strokes={ink} h={tall} edge /> }[step];
  const spare = step === "photo" && (photo || screen?.wall);
  return (
    <WallShell
      label="drawings on your whole screen"
      tall={tall}
      onClose={onClose}
      head={
        <ol className="wallsheet__dots" aria-label={step === "done" ? "done" : `step ${STEPS.indexOf(step) + 1} of 4`}>
          {STEPS.map((x, i) => <li key={x} data-on={step === "done" || i <= STEPS.indexOf(step) ? "" : undefined} data-now={x === step ? "" : undefined} />)}
        </ol>
      }
      phone={
        <>
          <Phone which="lock" screen={photo?.screen ?? screen} tall={tall} style={style} className={photo ? "phone--placing" : ""} bare={step === "switch"}>
            {art && <span key={step} className="wallsheet__art">{art}</span>}
          </Phone>
          {step === "photo" && hold}
        </>
      }
      foot={(close) => (
        <>
          <div key={title} className="wallsheet__words" aria-live="polite">
            <h1>{title}</h1>
            <p>{words}</p>
          </div>
          <p className="wallsheet__trouble" role="status">{say}</p>
          <button type="button" className="wallsheet__go" disabled={busy || testing} onClick={act ?? (() => close())}>{busy ? "one moment…" : button}</button>
          <button type="button" className="wallsheet__other" data-hidden={spare ? undefined : ""} inert={!spare} disabled={busy} onClick={choose}>another photo</button>
        </>
      )}
    >
      {input}
    </WallShell>
  );
}
