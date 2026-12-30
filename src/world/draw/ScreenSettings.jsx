// Settings: "drawings on my phone" (request 503; request 568: one switch, nothing to set up). The partner's drawings land on
// this lock screen by themselves; here that's switched off and on again, and the iPhone's own "no", if there is one, is said
// once, quietly. Under it the wallpaper the partner draws on; `?give=1` (the partner's wish, tapped) opens its sheet.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { useDoors, useGiveWallpaper, useScreens, useSetDrawnPrefs, useWished } from "../../lib/drawnScreens.js";
import { haptic } from "../../lib/native.js";
import { refused } from "../../shared/ask/index.js";
import { useAppBack } from "../../shared/AppFrame.jsx";
import { Doors, Floor, Group, GroupTitle, Note, Row, Screen as UsScreen, Shelf, SwitchRow } from "../me/parts.jsx";
import { HELLO } from "../sketchbook/hello.js";
import Phone from "../sketchbook/Phone.jsx";
import { ontoPhone } from "../sketchbook/strokes.js";
import { SCREEN_TALL } from "./ink.js";
import { Piece } from "../me/Head.jsx";
import LockCard from "./LockCard.jsx";
import WallpaperSheet from "./WallpaperSheet.jsx";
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
        <Piece name="/world/me/drawings" />
      </header>
      <Shelf />
      <div className="app-section__body set-chest">
        {props.children}
        <Doors />
      </div>
      <Floor />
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

  const tall = screens?.mine.lock?.tall ?? SCREEN_TALL;
  const ink = useMemo(() => ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [tall]);

  if (doors && !doors.available)
    return (
      <Screen title="drawings on my phone" short="drawings">
        <Note>this lives in the newest ilov3u app on your iPhone ♡</Note>
      </Screen>
    );
  const { lock = null } = screens?.mine ?? {};
  const on = Boolean(doors) && doors.on !== false && !locked;
  const note = locked
    ? "your notifications are locked, so nothing of a drawing shows outside the app. it waits in our sketchbook."
    : !on
      ? `${name}’s drawings come as a notification, and wait in our sketchbook.`
      : doors.card === "none"
        ? "the card needs iOS 17.2 or newer. until then a drawing comes as a notification."
        : doors.push === "off" || doors.push === "ask"
          ? "without notifications nothing can come by itself. a drawing waits in our sketchbook."
          : doors.card === "off"
            ? "a drawing comes as a notification, and waits in our sketchbook."
            : doors.card === "wait"
              ? "your iPhone is getting your lock screen ready. that can take a moment the first time."
              : "a drawing is there by itself, for up to eight hours. swipe it off, and it’s in our sketchbook. your quiet hours count.";
  return (
    <Screen title="drawings on my phone" short="drawings">
      <div className="landing" data-off={on ? undefined : ""}>
        <Phone screen={lock} tall={tall}>{on && <LockCard strokes={ink} />}</Phone>
      </div>
      <Group note={doors && note}>
        <SwitchRow icon="brush" tone="pink" label="their drawings on my lock screen" checked={on} disabled={!doors || locked || setPrefs.isPending} onChange={(next) => run(setPrefs.mutateAsync({ on: next }), null)} />
        {on && doors.push === "off" ? (
          <Row icon="bell" tone="lilac" label="your notifications are off" hint="without them nothing can come by itself" onClick={() => refused("notifications")} />
        ) : on && doors.card === "off" ? (
          <Row icon="lock" tone="lilac" label="live activities are off" hint="so a drawing comes as a notification" onClick={() => refused("lockscreen")} />
        ) : null}
        <Row to="/world/me/widgets" icon="widgets" tone="lilac" label="a widget on my home screen" detail={doors?.widget ? "it’s there ♡" : null} />
      </Group>

      <GroupTitle>what {name} draws on</GroupTitle>
      {wish && <p className="walls__wish">{name} would love to draw on your wallpaper ♡</p>}
      <div className="walls">
        <Wall label="lock screen" screen={lock} tall={tall} busy={give.isPending} onPick={() => setGiving("lock")} onBack={() => run(give.mutateAsync({ which: "lock", file: null }), "taken back, on both phones")} />
      </div>
      <p className="me-group__note">{`your own wallpaper, sealed before it leaves your phone. only ${name} sees it, and you can take it back.`}</p>
      <Note>{give.isPending ? "one moment…" : message}</Note>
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

function Wall({ label, screen, tall, busy, onPick, onBack }) {
  return (
    <div className="wall">
      <button type="button" className="wall__phone" disabled={busy} aria-label={screen ? `change the wallpaper of your ${label}` : `choose the wallpaper of your ${label}`} onClick={onPick}>
        <span><Phone screen={screen} tall={screen?.tall ?? tall} /></span>
        <i>{screen ? "change" : "choose"}</i>
      </button>
      <b>{label}</b>
      {screen ? <button type="button" className="wall__back" disabled={busy} onClick={onBack}>take it back</button> : <small>paper, for now</small>}
    </div>
  );
}
