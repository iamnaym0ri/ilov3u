// Switching the whole lock screen on for the partner's drawings (requests 579, 590): four steps, each one picture, one sentence
// and one button. The app takes them where they have to go, sees by itself when they're back, finds their wallpaper's photo and
// tries everything out at the end. It can be left at any time and goes on where it was. The rules are in wholeScreen.js.
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { haptic } from "../../lib/native.js";
import { defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { doorsKey, findWallpaper, placedOnLook, screenDoors, useGiveWallpaper, wallAnswers } from "../../lib/drawnScreens.js";
import { HELLO } from "../sketchbook/hello.js";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import Phone from "../sketchbook/Phone.jsx";
import { ontoPhone } from "../sketchbook/strokes.js";
import { SCREEN_TALL } from "./ink.js";
import { HelperArt, LookArt, NaturalArt, QuestionArt, SwitchArt } from "./wholeArt.jsx";
import { goesOn, keptStep, openLink, runLink, runsOf, START, STEPS, WALL_LINK } from "./wholeScreen.js";
import { myTall, PLACE_IT, usePlacing, WallShell } from "./WallShell.jsx";

const KEPT = "wall:setup";
const read = () => keptStep(localStore.getItem(KEPT));
const keep = (state) => {
  try {
    if (state) localStore.setItem(KEPT, JSON.stringify({ step: state.step, went: state.went, said: state.said, at: state.at }));
    else localStore.removeItem(KEPT);
  } catch {
    // Private storage off: it begins again.
  }
};
/** Out of the app: iOS opens it (Capacitor hands every address that isn't the app's to the phone). */
const leave = (link) => window.location.assign(link);
const ENDS = ["done", "coloured"];
/** So long somebody waits for the search before they may pick it themselves; it goes on behind that. */
const PATIENCE = 15_000;

const SAYS = {
  missing: "it isn’t there yet. add it first, then we go on ♡",
  later: "no hurry. i’ll ask again whenever you like.",
  again: "that didn’t quite go through. once more?",
  own: "that wallpaper is one of Apple’s own. put a photo on your lock screen first ♡",
  still: "the filter is still on. swipe until it says natural.",
};

/**
 * `screen`: the wallpaper given now, or null. `came`: { what } as Shortcuts sent them back, a new object each time. `on`: it's
 * on already. `changed`: their lock screen shows another picture, and this is it ({ screen, file }): only "is that it?" is asked.
 */
export default function WholeScreen({ screen = null, name, came = null, on = false, changed = null, onClose }) {
  const queryClient = useQueryClient();
  const give = useGiveWallpaper();
  const [state, setState] = useState(() => {
    if (changed) return { ...START, step: "photo" };
    const kept = read();
    return on && !kept.went && kept.step !== "switch" ? { ...START, step: "done" } : kept;
  });
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notYet, setNotYet] = useState(false);
  const [say, setSay] = useState("");
  const [style, setStyle] = useState("none");
  // The search: "looking", "slow" (they may pick by hand meanwhile), "ask" (iOS's question comes next), "found", "none".
  const [search, setSearch] = useState(changed ? { state: "found", ...changed } : { state: "looking" });
  const [placed, setPlaced] = useState(false);
  const now = useRef(state);
  const turn = useRef(0);
  const looking = useRef(0);
  const { photo, spot, hold, style: laid, choose, drop, input } = usePlacing({
    onTrouble: setSay,
    place: async (bitmap) => {
      const found = await placedOnLook(bitmap);
      setPlaced(Boolean(found));
      return found;
    },
  });
  const tall = myTall();
  const ink = useMemo(() => ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [tall]);

  const go = ({ step, went, said, at }) => {
    const next = { step, went, said, at };
    now.current = next;
    setState(next);
    if (!changed) keep(ENDS.includes(step) ? null : next);
  };
  const ended = async (step) => {
    haptic("success");
    setSay("");
    go({ ...START, step });
    setStyle((await screenDoors()).style);
    queryClient.invalidateQueries({ queryKey: doorsKey });
  };
  const tryIt = async (loud) => {
    const mine = ++turn.current;
    setNotYet(false);
    setTesting(loud);
    const ran = await wallAnswers();
    if (mine !== turn.current) return;
    setTesting(false);
    if (ran) ended("done");
    else if (loud) setNotYet(true);
    queryClient.invalidateQueries({ queryKey: doorsKey });
  };
  const look = async (what = null) => {
    if (changed || ENDS.includes(now.current.step)) return;
    const doors = await screenDoors();
    const was = now.current;
    if (ENDS.includes(was.step) || !doors.available) return;
    const next = goesOn(was, { came: what, doors });
    if (next === was) return;
    if (next.step === "coloured") return void ended("coloured");
    if (next.say === "own") defaultCore().wallFailed().catch(() => {});
    if (next.step !== was.step) {
      turn.current += 1;
      setTesting(false);
      setNotYet(false);
    }
    setSay(SAYS[next.say] ?? "");
    go(next);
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

  // The photo step looks for it by itself; iOS's question only comes after our sentence about it.
  const find = async (ask) => {
    const mine = ++looking.current;
    setSearch({ state: "looking" });
    const slow = setTimeout(() => mine === looking.current && setSearch({ state: "slow" }), PATIENCE);
    const found = await findWallpaper({ ask });
    clearTimeout(slow);
    if (mine !== looking.current || found.state === "stopped") return;
    const may = found.state === "off" && !ask && (await screenDoors()).photos === "ask";
    if (found.state === "found") haptic("light");
    setSearch(may ? { state: "ask" } : found);
  };
  const seeking = state.step === "photo" && !changed && !state.said;
  useEffect(() => {
    if (!seeking) return undefined;
    find(false);
    return () => {
      looking.current += 1;
      defaultCore().wallStop().catch(() => {});
    };
  }, [seeking]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => search.screen && URL.revokeObjectURL(search.screen.url), [search.screen]);

  const off = async (link, more) => {
    haptic("light");
    setSay("");
    setNotYet(false);
    turn.current += 1;
    go({ ...now.current, ...more, went: true, at: runsOf(await screenDoors()) });
    leave(link);
  };
  const yes = async () => {
    haptic("light");
    setSay("");
    setBusy(true);
    try {
      await give.mutateAsync(photo ? { which: "lock", file: photo.file, spot, yes: true } : { which: "lock", file: search.file, yes: true });
      if (!(await screenDoors()).ready) throw new Error();
      drop();
      // Their lock screen changed: the shortcut is there already, and runs by our own silent notification.
      if (changed) {
        wallAnswers();
        await ended("done");
      } else await off(runLink(), { said: true });
    } catch (error) {
      setSay(error?.message || "that didn’t work. pick the photo once more?");
    } finally {
      setBusy(false);
    }
  };
  const answer = async (want) => {
    haptic("light");
    await defaultCore().wallStyle({ want }).catch(() => {});
    setStyle("none");
    if (want) go({ ...START, step: "colour" });
  };

  const { step } = state;
  const seen = photo?.screen ?? search.screen ?? null;
  const photoStep = state.said
    ? { title: "that’s the one ♡", words: "iOS asks once more. tap allow, and your photo stays as it is.", button: "go on", act: () => off(runLink()) }
    : photo
      ? { title: "is that it?", words: placed ? "just as it sits on your lock screen." : PLACE_IT, button: "yes ♡", act: yes, other: choose }
      : {
          looking: { title: "looking for it…", words: "through your photos, newest first. only on this phone.", button: "one moment…" },
          slow: { title: "still looking…", words: "you have lots of photos ♡ if you know which one it is, show me.", button: "pick it myself", act: choose },
          ask: { title: "your photo", words: "i look for your wallpaper photo, only on this phone.", button: "go on", act: () => find(true) },
          found: { title: "is that it?", words: "just as it sits on your lock screen.", button: "yes ♡", act: yes, other: choose },
        }[search.state] ?? { title: "your photo", words: "i couldn’t find it by myself. which photo is on your lock screen?", button: "pick the photo", act: choose };
  const steps = {
    helper: { title: "our little helper", words: "apps can’t change a wallpaper, Apple’s Shortcuts can. ours is ready-made.", button: "add it", act: () => off(WALL_LINK || "shortcuts://") },
    yes: { title: "say yes", words: "say yes, so it can see your lock screen.", button: "go on", act: () => off(runLink()) },
    photo: photoStep,
    switch: notYet
      ? { title: "not yet", words: "the switch is still off.", button: "take me there", act: () => off(openLink()) }
      : { title: "the last switch", words: "so it works while your phone sleeps. iOS lets only you turn it on.", button: testing ? "having a look…" : "take me there", act: () => off(openLink()) },
    done:
      style === "offer"
        ? { title: "that’s it ♡", words: "your lock screen has a filter, so drawings do too. want them in colour?", button: "show me", act: () => answer(true), other: () => answer(false), otherWords: "i like it" }
        : { title: "that’s it ♡", words: `${name} can draw on your whole screen now. if your home screen shows the same photo, it’s there too.`, button: "lovely" },
    colour: { title: "swipe to natural", words: "hold your lock screen, tap customize, swipe until it says natural. i keep your filter in the photo.", button: "it says natural", act: () => off(runLink()) },
    coloured: { title: "in colour now ♡", words: "your photo looks as before, and drawings keep their colours.", button: "lovely" },
  };
  const { title, words, button, act, other = null, otherWords = "another photo" } = steps[step];
  const showing = changed ? seen : step === "photo" ? seen ?? (state.said ? screen : null) : screen;
  const finding = step === "photo" && !photo && ["looking", "slow", "ask"].includes(search.state) && !state.said;
  const art = finding ? <LookArt /> : { helper: <HelperArt />, yes: <QuestionArt />, switch: <SwitchArt />, colour: <NaturalArt /> }[step] ?? (ENDS.includes(step) ? <InkCanvas strokes={ink} h={tall} edge /> : null);
  const dots = ENDS.includes(step) || step === "colour" ? STEPS.length : STEPS.indexOf(step);
  return (
    <WallShell
      label={changed ? "your new wallpaper" : "drawings on your whole screen"}
      tall={tall}
      onClose={onClose}
      head={
        !changed && (
          <ol className="wallsheet__dots" aria-label={dots === STEPS.length ? "done" : `step ${dots + 1} of 4`}>
            {STEPS.map((x, i) => <li key={x} data-on={i <= dots ? "" : undefined} data-now={x === step ? "" : undefined} />)}
          </ol>
        )
      }
      phone={
        <>
          <Phone which="lock" screen={showing} tall={tall} style={photo ? laid : undefined} className={photo ? "phone--placing" : ""} bare={step === "switch"}>
            {art && <span key={finding ? "look" : step} className="wallsheet__art">{art}</span>}
          </Phone>
          {step === "photo" && photo && !placed && hold}
        </>
      }
      foot={(close) => (
        <>
          <div key={title} className="wallsheet__words" aria-live="polite">
            <h1>{title}</h1>
            <p>{changed && step === "photo" && !photo ? `your lock screen has a new photo. may ${name} draw on it too?` : words}</p>
          </div>
          <p className="wallsheet__trouble" role="status">{say}</p>
          <button type="button" className="wallsheet__go" disabled={busy || testing || (finding && !act)} onClick={act ?? (() => close(true))}>{busy ? "one moment…" : button}</button>
          <button type="button" className="wallsheet__other" data-hidden={other ? undefined : ""} inert={!other} disabled={busy} onClick={other ?? undefined}>{otherWords}</button>
        </>
      )}
    >
      {input}
    </WallShell>
  );
}
