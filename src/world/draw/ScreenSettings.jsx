// Settings: "drawings on my phone" (request 503, round 4): the switch, and the three doors onto this phone with how each one
// stands: the lock screen, the real wallpaper, the widget. Tapping one that's shut opens the setup right there
// (setup/Setup.jsx). Then the wallpaper the partner draws on.
import { useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { testDrawing, useDoors, useGiveWallpaper, useScreens, useSetDrawnPrefs } from "../../lib/drawnScreens.js";
import { haptic } from "../../lib/native.js";
import { refused } from "../../shared/ask/index.js";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { Group, Note, Row, Screen as UsScreen, SwitchRow } from "../me/parts.jsx";
import { HELLO } from "../sketchbook/hello.js";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import Phone from "../sketchbook/Phone.jsx";
import { ontoPhone } from "../sketchbook/strokes.js";
import { SCREEN_TALL } from "./ink.js";
import { LockCard } from "./setup/scenes.jsx";
import { useSetup } from "./setup/useSetup.jsx";
import "../me/MeSection.css";
import "./doors.css";

/** Settings' own page (/world/me/drawings), or pushed from the sketchbook (/world/play?drawings=1): back goes there. */
function Screen(props) {
  const inPlay = useLocation().pathname.startsWith("/world/play");
  const back = useAppBack("/world/play");
  if (!inPlay) return <UsScreen {...props} />;
  return (
    <div className="app-screen me-screen">
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={back}>
          play
        </button>
        <h1 className="app-section__title" data-short={props.short}>{props.title}</h1>
        {props.subtitle && <p className="app-section__subtitle">{props.subtitle}</p>}
      </header>
      <div className="app-section__body">{props.children}</div>
    </div>
  );
}

/** One door: a small phone that shows what comes through it, and how it stands. `state`: "open", "shut" or "none". */
function Door({ title, words, state, action, picture, onClick }) {
  const phone = useRef(null);
  return (
    <li className="door" data-state={state}>
      <button type="button" disabled={state === "none"} onClick={() => onClick(phone.current)} aria-label={`${title}. ${words}${action ? `. ${action}` : ""}`}>
        <span ref={phone} className="door__phone" aria-hidden="true">{picture}</span>
        <span className="door__words" aria-hidden="true">
          <b>{title}</b>
          <small>{words}</small>
          {action && <em>{action}</em>}
        </span>
      </button>
    </li>
  );
}

export default function ScreenSettings() {
  const { partner } = useNames();
  const navigate = useNavigate();
  const doors = useDoors().data;
  const setPrefs = useSetDrawnPrefs();
  const screens = useScreens().data;
  const give = useGiveWallpaper();
  const setup = useSetup();
  const locked = Boolean(useAccount().data?.lockedNotifications);
  const [message, setMessage] = useState(null);
  const name = partner === "your partner" ? "your person" : partner;
  const run = (promise, words) =>
    promise.then(
      () => {
        haptic("success");
        setMessage(words);
      },
      (error) => setMessage(error?.message || "that didn’t work, try again?"),
    );

  const tall = screens?.mine.lock?.tall ?? SCREEN_TALL;
  const ink = useMemo(() => ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [tall]);

  if (doors && !doors.available)
    return (
      <Screen title="drawings on my phone" short="drawings">
        <Note>this lives in the newest ilov3u app on your iPhone ♡</Note>
      </Screen>
    );
  const { lock = null, home = null } = screens?.mine ?? {};
  const wall = lock?.wall || home?.wall;
  const on = doors?.on === true && !locked;
  const fresh = doors?.on === null && !locked; // never asked: any door begins with the first question
  const begin = (how) => setup.show(fresh ? { from: how.from } : how);
  const lockOpen = on && doors.card === "on";
  const wallOpen = on && doors.shortcut === "on" && doors.wallpaper;
  const widgetOpen = on && doors.widget;
  const small = (props, inside = null) => <Phone tall={tall} {...props}>{inside}</Phone>;
  return (
    <Screen title="drawings on my phone" short="drawings" subtitle={`where ${name}’s drawings land. each door is yours to open and to shut.`}>
      <Group note={locked ? "your notifications are locked, so nothing of a drawing shows outside the app. it waits in our chat and our sketchbook." : `your quiet hours count. switched off, ${name}’s drawings wait in our chat and our sketchbook.`}>
        <SwitchRow icon="brush" tone="pink" label={`let ${name} draw on my phone`} checked={doors?.on === true} disabled={!doors || setPrefs.isPending} onChange={(next) => (next && doors.on === null ? setup.show({}) : run(setPrefs.mutateAsync({ on: next }), null))} />
      </Group>

      <ul className="doors" data-off={on || fresh ? undefined : ""} inert={!on && !fresh}>
        <Door
          title="my lock screen"
          words={lockOpen ? "a card comes up by itself, with the drawing on it" : doors?.card === "waiting" ? "lock your phone once, and tap allow" : doors?.card === "none" ? (doors.ios ? "it needs iOS 17.2 or newer" : "it comes with the newest ilov3u") : doors?.card === "off" ? "it’s switched off in your iPhone’s Settings" : "your iPhone asks you once"}
          state={lockOpen ? "open" : doors?.card === "none" ? "none" : "shut"}
          action={lockOpen ? "open ♡" : doors?.card === "none" ? null : "open it"}
          picture={small({ screen: lock }, lockOpen && <LockCard strokes={ink} name={name} />)}
          onClick={(from) => (lockOpen ? undefined : doors.card === "off" ? refused("lockscreen") : begin({ from, step: "allow" }))}
        />
        <Door
          title="my real wallpaper"
          words={wallOpen ? "the drawing lands on it, and yours comes back after" : doors?.shortcut === "none" ? "it’s on its way, in a later ilov3u" : wall ? "Apple’s Shortcuts app puts it there. you set that up once" : `first show ${name} your wallpaper`}
          state={wallOpen ? "open" : doors?.shortcut === "none" ? "none" : "shut"}
          action={wallOpen ? "open ♡" : doors?.shortcut === "none" ? null : "set it up"}
          picture={small({ screen: lock }, wallOpen && <InkCanvas strokes={ink} h={tall} edge />)}
          onClick={(from) => (wallOpen ? run(testDrawing(), "a test drawing is on its way. have a look at your lock screen ♡") : begin({ from, step: wall ? "add" : "wallpaper" }))}
        />
        <Door
          title="a widget on my home screen"
          words={widgetOpen ? "the newest drawing lies there" : "the newest drawing, always there between your apps"}
          state={widgetOpen ? "open" : "shut"}
          action={widgetOpen ? "it’s there ♡" : "how to add it"}
          picture={small({ which: "home", screen: home }, <span className="door__widget">{widgetOpen && <InkCanvas strokes={ink} h={tall} edge />}</span>)}
          onClick={() => navigate("/world/me/widgets")}
        />
      </ul>

      <h2 className="app-group-title">what {name} draws on</h2>
      <div className="walls">
        {[["lock", "lock screen", lock], ["home", "home screen", home]].map(([which, label, screen]) => (
          <Wall key={which} which={which} label={label} screen={screen} tall={tall} same={which === "home" && lock && home === lock} busy={give.isPending} onPick={(from) => setup.show({ from, step: "wallpaper", home: which === "home", once: true })} onBack={() => run(give.mutateAsync({ which, file: null }), "taken back, on both phones")} />
        ))}
      </div>
      <p className="me-group__note">{`your own wallpaper, sealed before it leaves your phone. only ${name} sees it, and you can take it back.`}</p>
      {(lockOpen || wallOpen) && (
        <Group>
          <Row icon="ring" tone="lilac" label="send me a test drawing" onClick={() => run(testDrawing(), "on its way ♡ lock your phone and look")} />
        </Group>
      )}
      <Note>{give.isPending ? "one moment…" : message}</Note>
      {setup.inFront}
    </Screen>
  );
}

function Wall({ which, label, screen, tall, same, busy, onPick, onBack }) {
  const phone = useRef(null);
  return (
    <div className="wall">
      <button type="button" className="wall__phone" disabled={busy} aria-label={screen ? `change the wallpaper of your ${label}` : `choose the wallpaper of your ${label}`} onClick={() => onPick(phone.current)}>
        <span ref={phone}><Phone which={which} screen={screen} tall={screen?.tall ?? tall} /></span>
        <i>{screen ? "change" : "choose"}</i>
      </button>
      <b>{label}</b>
      {same ? <small>the same one</small> : screen ? <button type="button" className="wall__back" disabled={busy} onClick={onBack}>take it back</button> : <small>paper, for now</small>}
    </div>
  );
}
