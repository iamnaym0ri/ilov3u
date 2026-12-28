// Settings: "drawings on my phone" (request 503; request 568: one switch, nothing to set up). The partner's drawings land on
// this lock screen by themselves; here that's switched off and on again, and the iPhone's own "no", if there is one, is said
// once, quietly. Under it the wallpaper the partner draws on; `?give=1` (the partner's wish, tapped) opens its sheet.
// "let drawings fill my whole screen" (request 579) is its own sheet: `?whole=1`, or how Shortcuts sent them back to it.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { useQueryClient } from "@tanstack/react-query";
import { doorsKey, putBack, useDoors, useGiveWallpaper, useScreens, useSetDrawnPrefs, useWished } from "../../lib/drawnScreens.js";
import { haptic } from "../../lib/native.js";
import { refused } from "../../shared/ask/index.js";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { Group, Note, Row, Screen as UsScreen, SwitchRow } from "../me/parts.jsx";
import { HELLO } from "../sketchbook/hello.js";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import Phone from "../sketchbook/Phone.jsx";
import { ontoPhone } from "../sketchbook/strokes.js";
import { SCREEN_TALL } from "./ink.js";
import LockCard from "./LockCard.jsx";
import WallpaperSheet from "./WallpaperSheet.jsx";
import WholeScreen from "./WholeScreen.jsx";
import { runLink, wholeOffered, wholeOn } from "./wholeScreen.js";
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

export default function ScreenSettings() {
  const { partner } = useNames();
  const [params, setParams] = useSearchParams();
  const doors = useDoors().data;
  const setPrefs = useSetDrawnPrefs();
  const screens = useScreens().data;
  const give = useGiveWallpaper();
  const wish = useWished();
  const locked = Boolean(useAccount().data?.lockedNotifications);
  const [message, setMessage] = useState(null);
  const [giving, setGiving] = useState(null); // the screen a wallpaper is being picked for
  const name = partner === "your partner" ? "your person" : partner;
  const run = (promise, words) =>
    promise.then(
      () => {
        haptic("success");
        setMessage(words);
      },
      (error) => setMessage(error?.message || "that didn’t work, try again?"),
    );
  // Their wish was tapped: the sheet, once the phone knows what's given already.
  const asked = params.get("give") === "1";
  useEffect(() => {
    if (!asked || !screens) return;
    setGiving("lock");
    setParams((now) => (now.delete("give"), now), { replace: true });
  }, [asked, Boolean(screens)]); // eslint-disable-line react-hooks/exhaustive-deps

  const offered = wholeOffered(doors, { locked });
  const whole = offered && wholeOn(doors);
  const [filling, setFilling] = useState(null); // the sheet for the whole screen: { what }, how they came to it
  const back = params.get("whole");
  // "put everything back": by our own notification, else through Shortcuts once, which comes back here.
  const queryClient = useQueryClient();
  const [backing, setBacking] = useState(false);
  const [backSaid, setBackSaid] = useState(null);
  const isBack = () => setBackSaid("your own photo is back ♡ you can delete “ilov3u on my wallpaper” in Shortcuts.");
  const putItBack = async () => {
    setBackSaid(null);
    setBacking(true);
    const done = await putBack();
    setBacking(false);
    queryClient.invalidateQueries({ queryKey: doorsKey });
    if (done) return isBack();
    sessionStorage.setItem("wall:back", "1");
    window.location.assign(runLink());
  };
  useEffect(() => {
    if (!back || !doors || !screens) return;
    if (sessionStorage.getItem("wall:back")) {
      sessionStorage.removeItem("wall:back");
      queryClient.invalidateQueries({ queryKey: doorsKey });
      if (back === "ran") isBack();
      else setBackSaid("that didn’t go through. once more?");
      return void setParams((now) => (now.delete("whole"), now), { replace: true });
    }
    if (offered) setFilling({ what: ["ran", "cancel", "error"].includes(back) ? back : null });
    setParams((now) => (now.delete("whole"), now), { replace: true });
  }, [back, Boolean(doors && screens)]); // eslint-disable-line react-hooks/exhaustive-deps

  const tall = screens?.mine.lock?.tall ?? SCREEN_TALL;
  const ink = useMemo(() => ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [tall]);

  if (doors && !doors.available)
    return (
      <Screen title="drawings on my phone" short="drawings">
        <Note>this lives in the newest ilov3u app on your iPhone ♡</Note>
      </Screen>
    );
  const { lock = null, home = null } = screens?.mine ?? {};
  const on = Boolean(doors) && doors.on !== false && !locked;
  const note = locked
    ? "your notifications are locked, so nothing of a drawing shows outside the app. it waits in our sketchbook."
    : !on
      ? `${name}’s drawings come as a notification, and wait in our sketchbook.`
      : whole
        ? "a drawing lies on your wallpaper until you swipe it into our sketchbook. your own photo stays."
      : doors.card === "none"
        ? "the card needs iOS 17.2 or newer. until then a drawing comes as a notification."
        : "a drawing is there by itself, for up to eight hours. swipe it off, and it’s in our sketchbook. your quiet hours count.";
  return (
    <Screen title="drawings on my phone" short="drawings">
      <div className="landing" data-off={on ? undefined : ""}>
        <Phone screen={lock} tall={tall}>{on && (whole ? <InkCanvas strokes={ink} h={tall} edge /> : <LockCard strokes={ink} />)}</Phone>
      </div>
      <Group note={doors && (backSaid ?? note)}>
        <SwitchRow icon="brush" tone="pink" label="their drawings on my lock screen" checked={on} disabled={!doors || locked || setPrefs.isPending} onChange={(next) => run(setPrefs.mutateAsync({ on: next }), null)} />
        {offered && <Row icon="phones" tone="peach" label="let drawings fill my whole screen" detail={whole ? "on ♡" : null} more onClick={() => setFilling({ what: null })} />}
        {doors?.ready && !doors.wallOff && <Row icon="phones" tone="mint" label="put everything back" hint={backing ? "one moment…" : "your clean photo, without drawings"} onClick={() => !backing && putItBack()} />}
        {on && doors.push === "off" ? (
          <Row icon="bell" tone="lilac" label="your notifications are off" hint="without them nothing can come by itself" onClick={() => refused("notifications")} />
        ) : on && doors.card === "off" ? (
          <Row icon="lock" tone="lilac" label="live activities are off" hint="so a drawing comes as a notification" onClick={() => refused("lockscreen")} />
        ) : null}
        <Row to="/world/me/widgets" icon="widgets" tone="lilac" label="a widget on my home screen" detail={doors?.widget ? "it’s there ♡" : null} />
      </Group>

      <h2 className="app-group-title">what {name} draws on</h2>
      {wish && <p className="walls__wish">{name} would love to draw on your wallpaper ♡</p>}
      <div className="walls">
        {[["lock", "lock screen", lock], ["home", "home screen", home]].map(([which, label, screen]) => (
          <Wall key={which} which={which} label={label} screen={screen} tall={tall} same={which === "home" && lock && home === lock} busy={give.isPending} onPick={() => setGiving(which)} onBack={() => run(give.mutateAsync({ which, file: null }), "taken back, on both phones")} />
        ))}
      </div>
      <p className="me-group__note">{`your own wallpaper, sealed before it leaves your phone. only ${name} sees it, and you can take it back.`}</p>
      <Note>{give.isPending ? "one moment…" : message}</Note>
      {filling && <WholeScreen screen={lock} name={name} came={filling} on={whole} onClose={() => setFilling(null)} />}
      {giving && (
        <WallpaperSheet
          which={giving}
          screen={screens?.mine[giving] ?? null}
          name={name}
          onClose={(given) => {
            setGiving(null);
            if (given) setMessage(`${name} can draw on it now ♡`);
          }}
        />
      )}
    </Screen>
  );
}

function Wall({ which, label, screen, tall, same, busy, onPick, onBack }) {
  return (
    <div className="wall">
      <button type="button" className="wall__phone" disabled={busy} aria-label={screen ? `change the wallpaper of your ${label}` : `choose the wallpaper of your ${label}`} onClick={onPick}>
        <span><Phone which={which} screen={screen} tall={screen?.tall ?? tall} /></span>
        <i>{screen ? "change" : "choose"}</i>
      </button>
      <b>{label}</b>
      {same ? <small>the same one</small> : screen ? <button type="button" className="wall__back" disabled={busy} onClick={onBack}>take it back</button> : <small>paper, for now</small>}
    </div>
  );
}
