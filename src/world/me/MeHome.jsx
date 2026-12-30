import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { usePrefs } from "../../lib/prefs.js";
import { useCard, usePartnerCard, useSpaceLife } from "../../lib/account.js";
import { useCheckin } from "../../lib/days.js";
import { chosenScheme } from "../../lib/scheme.js";
import { useSession } from "../../lib/session.js";
import { useSurprises } from "../../lib/surprises.js";
import { haptic } from "../../lib/native.js";
import { share } from "../../lib/tools.js";
import { useToday } from "../../lib/world.js";
import { BRAND } from "../../../shared/brand.js";
import { todayOf } from "../../../shared/feelings.js";
import { Credits } from "../../shared/WorldPrimitives.jsx";
import { StickerBook } from "../play/Stickers.jsx";
import { usePlayState } from "../play/playState.js";
import { openPet, usePet } from "../pet/usePet.js";
import MeetCard from "./MeetCard.jsx";
import DrawerCard from "./DrawerCard.jsx";
import { companionLabel } from "./CharacterScreen.jsx";
import { COMPANIONS_ON } from "../../../shared/companions.js";
import { Group, Row, Screen } from "./parts.jsx";
import UsHome from "./us/UsHome.jsx";
import HalfSheet from "./us/HalfSheet.jsx";
import CritterSheet from "./us/CritterSheet.jsx";
import KeepDaysSheet from "./us/KeepDaysSheet.jsx";
import { CRITTERS, critterOf } from "./us/critters.jsx";
import { Photo } from "./us/Photo.jsx";
import { AccountGroup, LegalRow, PageRows, SafeGroup } from "./AccountScreens.jsx";
import { SCHEME_NAMES } from "./LookScreen.jsx";
import NewSheet from "./NewSheet.jsx";
import SignOutSheet from "./SignOutSheet.jsx";
import { useLiveOrPoll } from "../../lib/appLive.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { RoomRow } from "../plus/room.jsx";
import { askHow } from "../../shared/music/how.js";
import { useListens } from "../../shared/music/listen.js";
import { SERVICE_NAMES } from "../../shared/music/ways.js";
import "./settings.css";

/* global __APP_BUNDLE_VERSION__ */
const VERSION = typeof __APP_BUNDLE_VERSION__ === "string" ? __APP_BUNDLE_VERSION__ : "dev";

// Old settings links (/world/settings#surprises, now /world/me#surprises) open their screen. Only
// screens that exist (phase 6c: the public page, sharing and faves anchors went with their rows).
const ANCHORS = {
  surprises: "notifications",
  "app-icon": "icon",
  widget: "widgets",
};

const NOTIFY_DETAIL = { on: "on", off: "off", denied: "off", checking: "", unavailable: "" };

/** At the top, as the iPhone's own settings do it: the two of them. A tap opens this person's half. */
function UsRow({ me, partner, paired, onOpen }) {
  const mine = me?.name || "you";
  const theirs = partner?.name || "your person";
  return (
    <button type="button" className="app-card set-us" aria-haspopup="dialog" onClick={onOpen}>
      <span className="set-us__faces" data-two={paired || undefined}>
        <Photo picture={me?.picture} name={mine} ring={me?.ring} size={56} life="none" />
        {paired && <Photo picture={partner?.picture} name={theirs} ring={partner?.ring} size={56} life="none" flip />}
      </span>
      <span className="set-us__words">
        <b>{paired ? `${mine} & ${theirs}` : mine}</b>
        <small>your picture, name and birthday</small>
      </span>
    </button>
  );
}

/** What opens over the settings, once something was asked for: this person's half, their little one, the days that count. */
function OurSheets({ sheet, onClose, me, partner, paired }) {
  const mine = useCheckin("mine").data?.current ?? null;
  const name = partner?.name ?? "your person";
  return (
    <>
      <HalfSheet open={sheet === "mine"} onClose={onClose} today={todayOf(mine)} partnerName={name} partner={partner} paired={paired} card={me} />
      <CritterSheet open={sheet === "critter"} onClose={onClose} card={me} partner={partner} partnerName={name} />
      <KeepDaysSheet open={sheet === "days"} onClose={onClose} />
    </>
  );
}

/** This person's settings, in the order people look for them. The same for both of them. */
function MySettings() {
  const prefs = usePrefs();
  const surprises = useSurprises();
  const listens = useListens();
  const session = useSession().data;
  const life = useSpaceLife({ enabled: Boolean(session?.space?.id) });
  const paired = Boolean(session?.partner);
  // (The seven days after somebody left: it can only be read, so nothing of the two of them can be changed.)
  const closed = life.data?.space?.status === "closing" || session?.space?.readOnly === true;
  const me = useCard();
  const partner = usePartnerCard().data ?? null;
  const pet = usePet();
  const [sheet, setSheet] = useState(null);
  const [asked, setAsked] = useState(false); // one of OurSheets was opened: from then on they're there, so they can go as they came
  const [credits, setCredits] = useState(false);
  const companion = prefs.data ? companionLabel(prefs.data.companion) : "";
  // The sticker book the two of them share (games and the little drawer give them out): it lives here
  // since play's header lost its button.
  const play = usePlayState();
  const stickers = play.data?.collected?.length ?? 0;
  const drawer = useToday().data?.drawer;
  const ours = (which) => {
    haptic("light");
    setAsked(true);
    setSheet(which);
  };
  const close = () => setSheet(null);

  return (
    <>
      {!closed && <UsRow me={me} partner={partner} paired={paired} onOpen={() => ours("mine")} />}

      <Group title="this phone">
        {PLUS_ON && <Row to="/world/me/plus" icon="sparkle" tone="butter" label="ilov3u plus" />}
        {LIMITS_ON && PLUS_ON && <RoomRow />}
        <Row to="/world/me/notifications" icon="bell" tone="pink" label="notifications" detail={NOTIFY_DETAIL[surprises.state] ?? ""} />
        <Row to="/world/me/look" icon="look" tone="butter" label="how it looks" hint="light or dark, app icon, animations" detail={SCHEME_NAMES[chosenScheme()]} />
        {COMPANIONS_ON && <Row to="/world/me/companion" icon="friend" tone="mint" label="your companion" detail={companion} />}
        <Row to="/world/me/widgets" icon="widgets" tone="sky" label="home screen widgets" />
        <Row to="/world/me/drawings" icon="brush" tone="peach" label="drawings on my phone" />
        <Row onClick={() => askHow()} icon="music" tone="lilac" label="how you listen" detail={SERVICE_NAMES[listens] ?? ""} more />
      </Group>

      <Group title="you two">
        {!closed && <Row onClick={() => ours("critter")} icon="friend" tone="mint" label="your little one" detail={CRITTERS.find((one) => one.key === critterOf(me, partner))?.label ?? ""} more />}
        {!closed && pet.ready && paired && <Row onClick={() => openPet(pet.pet ? "care" : "adopt")} icon="paw" tone="peach" label={pet.pet ? pet.name : "a pet for you two"} hint={pet.pet ? "your pet: its name, collar and basket" : "one little animal you look after together"} more />}
        {!closed && <Row to="/world/me?open=looks" icon="view" tone="sky" label="our page’s look" />}
        {!closed && <Row onClick={() => ours("days")} icon="calendar" tone="pink" label="days that count" more />}
        <Row to="/world/me/stats" icon="chart" tone="lilac" label="our stats" />
        <Row onClick={() => setSheet("stickers")} icon="sticker" tone="butter" label="our sticker book" hint={!closed && drawer && !drawer.opened ? "today’s little drawer is still shut" : ""} detail={stickers ? String(stickers) : ""} more />
      </Group>

      <SafeGroup />
      <AccountGroup onSignOut={() => setSheet("lock")} />

      <Group title="ilov3u">
        <Row onClick={() => setSheet("new")} icon="gift" tone="pink" label="what’s new" more />
        <LegalRow />
        <Row onClick={() => share({ text: "ilov3u, a little world for two ♡", url: BRAND.appStoreUrl || BRAND.siteUrl })} icon="plane" tone="sky" label="tell a friend" hint="sends our page, never anything of yours" />
        <Row onClick={() => setCredits(true)} icon="palette" tone="peach" label="art & credits" more />
      </Group>

      <footer className="me-foot">
        <span className="me-foot__line">a little world, entirely yours.</span>
        <span>made with love ♡ · {VERSION}</span>
      </footer>

      {asked && <OurSheets sheet={sheet} onClose={close} me={me} partner={partner} paired={paired} />}
      <NewSheet open={sheet === "new"} onClose={close} />
      <SignOutSheet open={sheet === "lock"} onClose={() => setSheet(null)} />
      <StickerBook open={sheet === "stickers"} onClose={close} state={play.data} top={closed ? null : <DrawerCard />} />
      {credits && <Credits onClose={() => setCredits(false)} />}
    </>
  );
}

/** The settings that used to sit under the profile card (us-profile v2 moved them behind one row). */
export function SettingsHome() {
  return (
    <Screen title="settings">
      <MySettings />
    </Screen>
  );
}

/** Until we meet (the countdown and distance), behind the Us tab's "next hug" ticket. */
export function MeetScreen() {
  useLiveOrPoll();
  return (
    <Screen title="next hug" subtitle="it counts down on both your phones">
      <MeetCard />
      {/* lists/100 B (LEGAL-IN-APP.md section 3): distance, explained in the policy's section 5. */}
      <PageRows links={[{ name: "privacy", section: 5, label: "how distance works" }]} />
    </Screen>
  );
}

export default function MeHome() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const screen = ANCHORS[location.hash.slice(1)];
    if (screen) navigate(`/world/me/${screen}`, { replace: true });
  }, [location.hash, navigate]);

  return <UsHome />;
}
