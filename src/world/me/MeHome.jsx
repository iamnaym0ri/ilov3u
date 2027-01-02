import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { usePrefs } from "../../lib/prefs.js";
import { useCard, usePartnerCard, useSpaceLife } from "../../lib/account.js";
import { useCheckin } from "../../lib/days.js";
import { chosenScheme } from "../../lib/scheme.js";
import { useSession } from "../../lib/session.js";
import { useSurprises } from "../../lib/surprises.js";
import { haptic } from "../../lib/native.js";
import { useToday } from "../../lib/world.js";
import { todayOf } from "../../../shared/feelings.js";
import { Credits } from "../../shared/WorldPrimitives.jsx";
import { StickerBook } from "../play/Stickers.jsx";
import { usePlayState } from "../play/playState.js";
import { openPet, usePet } from "../pet/usePet.js";
import { openFirsts, openWhats, startTour } from "../first/open.js";
import MeetCard from "./MeetCard.jsx";
import DrawerCard from "./DrawerCard.jsx";
import { companionLabel } from "./CharacterScreen.jsx";
import { COMPANIONS_ON } from "../../../shared/companions.js";
import { PencilIcon } from "../../shared/edit/EditPencil.jsx";
import { useResting } from "../../shared/resting.js";
import { Painted } from "../play/games/_solo/paint.jsx";
import { RUG, Rug, STAND, Stand } from "./drawn/pieces.jsx";
import { Group, Row, Screen } from "./parts.jsx";
import UsHome from "./us/UsHome.jsx";
import HalfSheet from "./us/HalfSheet.jsx";
import CritterSheet from "./us/CritterSheet.jsx";
import KeepDaysSheet from "./us/KeepDaysSheet.jsx";
import { CRITTERS, critterOf } from "./us/critters.jsx";
import { Photo } from "./us/Photo.jsx";
import { AccountGroup, LegalRow, PageRows, SafeGroup } from "./AccountScreens.jsx";
import { SCHEME_NAMES } from "./LookScreen.jsx";
import { useTogether } from "./together.js";
import FriendSheet from "./FriendSheet.jsx";
import NewSheet from "./NewSheet.jsx";
import { useUnseenNews } from "./news/seen.js";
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

/** From one stand to the other, a heart where it's tied; from there it hangs over the shelf's edge, to the first label. */
const TiedThread = () => (
  <svg className="set-us__thread" viewBox="0 0 302 190" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="set-heart" cx=".33" cy=".26" r=".85">
        <stop offset="0" stopColor="#ff9dab" />
        <stop offset=".34" stopColor="#e64863" />
        <stop offset="1" stopColor="#a01f40" />
      </radialGradient>
    </defs>
    {[["M121 60C126 74 138 82 151 82S176 74 181 60"], ["M151 102C150.500 116 151.500 124 151 134L151.500 141V190"]].map(([d]) => (
      <g key={d} fill="none" strokeLinecap="round">
        <path d={d} className="set-us__line" />
        <path d={d} className="set-us__twist" />
      </g>
    ))}
    <g className="set-us__heart">
      <path d="M151 84.500c-2.500-4.500-9-5.500-9.500-2.500-.3 2.300 5.500 3.500 9.500 2.500 4 1 9.800-.2 9.500-2.500-.5-3-7-2-9.500 2.500Z" fill="#dc4260" stroke="#7c1532" strokeWidth="1" strokeLinejoin="round" />
      <path d="M151 109.500C141.500 103 136.500 97.800 136.500 91.800A7.700 7.700 0 0 1 151 88.200a7.700 7.700 0 0 1 14.500 3.600C165.500 97.800 160.500 103 151 109.500Z" fill="url(#set-heart)" stroke="#7c1532" strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M151 104.800c-6.300-4.500-9.800-8.200-9.800-12.400a4.700 4.700 0 0 1 9.800-1.500 4.700 4.700 0 0 1 9.800 1.500c0 4.200-3.500 7.900-9.800 12.400Z" fill="none" stroke="#ffd3d6" strokeOpacity=".7" strokeWidth=".9" strokeDasharray="1.800 1.500" />
      <path d="M140.300 90.500c.5-1.900 1.800-3 3.500-3.300" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.500" strokeLinecap="round" />
    </g>
  </svg>
);

/**
 * At the top the two of them, each picture in its brass stand on the shelf, the thread tied from one to the other and going on down
 * through the chest. A tap opens this person's half.
 */
function UsStage({ me, partner, paired, onOpen }) {
  const mine = me?.name || "you";
  const theirs = partner?.name || "your person";
  const box = useRef(null);
  useResting(box);
  useTogether(box);
  const stand = (
    <span className="set-us__stand">
      <Painted id="set:stand" box={STAND} width={132}>
        <Stand />
      </Painted>
    </span>
  );
  return (
    <button ref={box} type="button" className="set-us" aria-haspopup="dialog" aria-label={`${paired ? `${mine} & ${theirs}` : mine}, your picture, name and birthday`} onClick={onOpen}>
      <span className="set-us__one">
        {stand}
        <Photo picture={me?.picture} name={mine} ring={me?.ring} size={104} />
        <span className="set-us__pen">
          <PencilIcon size={17} />
        </span>
      </span>
      {paired && (
        <span className="set-us__one">
          {stand}
          <Photo picture={partner?.picture} name={theirs} ring={partner?.ring} size={104} flip />
        </span>
      )}
      {paired && <TiedThread />}
    </button>
  );
}

/** Their names, on the shelf's edge under each. (Said by the button above them.) */
const Names = ({ mine, theirs }) => (
  <div className="set-names" aria-hidden="true">
    <span>
      <b>{mine}</b>
    </span>
    {theirs && (
      <span>
        <b>{theirs}</b>
      </span>
    )}
  </div>
);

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
  const unseen = useUnseenNews();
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
    <Screen
      title="settings"
      className="set-first"
      subtitle={closed ? null : "tap yourself: picture, name and birthday"}
      stage={closed ? null : <UsStage me={me} partner={partner} paired={paired} onOpen={() => ours("mine")} />}
      shelf={!closed && <Names mine={me?.name || "you"} theirs={paired ? partner?.name || "your person" : null} />}
      foot={
        <footer className="me-foot set-rug">
          <Painted id="set:rug" box={RUG} width={318} className="set-rug__art">
            <Rug />
          </Painted>
          <span className="me-foot__line">a little world, entirely yours.</span>
          <span>made with love ♡ · {VERSION}</span>
        </footer>
      }
    >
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
        <Row onClick={() => setSheet("new")} icon="gift" tone="pink" label="what’s new" more>
          {unseen && <span className="set-dot" role="img" aria-label="something new" />}
        </Row>
        {!closed && paired && <Row onClick={openFirsts} icon="box" tone="lilac" label="moving in" hint="your first things, and the room they fill" more />}
        {!closed && paired && <Row onClick={startTour} icon="home" tone="butter" label="a look around" hint="everything there is, and things to try" more />}
        {!closed && paired && <Row onClick={openWhats} icon="question" tone="sky" label="what’s what" hint="the little things nobody tells you" more />}
        <LegalRow />
        <Row onClick={() => setSheet("friend")} icon="plane" tone="sky" label="tell a friend" hint="sends our page, never anything of yours" more />
        <Row onClick={() => setCredits(true)} icon="palette" tone="peach" label="art & credits" more />
      </Group>

      {asked && <OurSheets sheet={sheet} onClose={close} me={me} partner={partner} paired={paired} />}
      <NewSheet open={sheet === "new"} onClose={close} />
      <FriendSheet open={sheet === "friend"} onClose={close} />
      <SignOutSheet open={sheet === "lock"} onClose={() => setSheet(null)} />
      <StickerBook open={sheet === "stickers"} onClose={close} state={play.data} top={closed ? null : <DrawerCard />} />
      {credits && <Credits onClose={() => setCredits(false)} />}
    </Screen>
  );
}

/** The settings that used to sit under the profile card (us-profile v2 moved them behind one row). */
export const SettingsHome = MySettings;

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
