import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import Guard from "../../../shared/guard/Guard.jsx";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../../lib/api.js";
import { useCard, usePartnerCard } from "../../../lib/account.js";
import { useCheckin, useDistance, useSpaceValues, useStats } from "../../../lib/days.js";
import { useMilestones } from "../../../lib/milestones.js";
import { useWinNumbers } from "./useWins.js";
import { usePet } from "../../pet/usePet.js";
import { useNotes } from "../../../lib/notes.js";
import { usePartnerClock, useSession } from "../../../lib/session.js";
import { keptCurrent, staleAfter } from "../../../lib/firstFrame.js";
import { haptic } from "../../../lib/native.js";
import { useNow } from "../../../shared/useNow.js";
import { useLiveOrPoll } from "../../../lib/appLive.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { todayOf } from "../../../../shared/feelings.js";
import { gameTotals } from "../../play/together/gameTotals.js";
import { TodayTag, todaySays } from "./Feeling.jsx";
import LoveLink, { useLinkPlay } from "./LoveLink.jsx";
import { Photo } from "./Photo.jsx";
import NameTag from "./rings/NameTag.jsx";
import { ringOf } from "./rings/list.js";
import HalfSheet from "./HalfSheet.jsx";
import PartnerSheet from "./PartnerSheet.jsx";
import StorySheet from "./StorySheet.jsx";
import StreakFlame from "./StreakFlame.jsx";
import { useStreak } from "../../streak/useStreak.js";
import ApartCard from "./ApartCard.jsx";
import CountSheet from "./counts/CountSheet.jsx";
import DaysCard from "./DaysCard.jsx";
import PetCard from "../../pet/PetCard.jsx";
import QuestionCard from "./question/QuestionCard.jsx";
import ThreadSheet from "./ThreadSheet.jsx";
import ThumbHeart from "./thumb/ThumbHeart.jsx";
import UsTitle from "./UsTitle.jsx";
import { Scene, Settled } from "./scenes/Scene.jsx";
import { usePageTitle } from "../../../lib/pageTitle.js";
import MemoryGrid from "./MemoryGrid.jsx";
import { critterOf } from "./critters.jsx";
import CritterSheet, { useNewFriend } from "./CritterSheet.jsx";
import { MeetSheet } from "../MeetCard.jsx";
import "./us.css";
import "./profile.css";

// The Us tab (round 2). At the top its title, which the two of them can call what they like (UsTitle), the streak's
// flame and the settings; then the two of them, tied
// by the yarn link, this person always on the left, each with their half under it; one card for how far
// apart they are and when they meet (ApartCard), one for their days together (DaysCard, and the whole
// thread behind it); and from edge to edge below, everything they kept (MemoryGrid). Each edits only
// their own half (HalfSheet); tapping the other half opens theirs to read (PartnerSheet). Everything
// here is read from sealed items on this phone: the server sees none of it.

const PENCIL = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.5 5.5l4 4L9 19H5v-4z" />
    <path d="M12.5 7.5l4 4" />
  </svg>
);

/** The content box's scale on phones narrower than the mock's 354 pt (the pair box is drawn in points). */
function useHeroScale() {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const node = ref.current?.parentElement;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => setScale(Math.min(1, node.clientWidth / 354));
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, []);
  return [ref, scale];
}

/** The size the lettering stands at under a face (NameArt's measure: the page's own 22 px letters are 29 of it). */
const NAME_SIZE = 30;

function Half({ side, name, look, address, today, picture, ring, mine, onOpen, ghost }) {
  const says = [mine ? "you" : null, name, address].filter(Boolean).join(", ");
  const day = todaySays(today);
  const invite = mine && !today.feeling && today.battery == null;
  const label = `${says}.${day ? ` ${day}` : invite ? " how are you? set today’s feeling." : ""}`;
  return (
    <button type="button" className={`us-half us-half--${side}`} onClick={onOpen} aria-label={label} aria-description={mine ? "double tap to edit your half." : `double tap for ${name}’s details.`}>
      <span className="us-half__plate" aria-hidden="true" />
      <span className="us-half__photo">
        {/* (Two that belong together keep the same time, and the one on the right turns to the middle.) */}
        <Photo picture={picture} name={name} ring={ring} flip={!mine && Boolean(ringOf(ring)?.faces)} together />
        {mine && (
          <span className="us-half__edit" aria-hidden="true">
            {PENCIL}
          </span>
        )}
      </span>
      {look ? (
        <span className="us-half__name us-half__name--own">
          <NameTag name={name} look={look} size={NAME_SIZE} width={158} lines={2} />
        </span>
      ) : (
        <span className={`us-half__name${ghost ? " is-ghost" : ""}`}>{name}</span>
      )}
      {address && <span className="us-half__address">{address}</span>}
      <span className="us-half__bits">
        <TodayTag feeling={today.feeling} battery={today.battery} invite={invite} waiting={!mine} />
      </span>
    </button>
  );
}

function useGames() {
  const results = useQuery({ queryKey: ["me", "duo-results"], queryFn: () => api("/me/duo/results"), staleTime: staleAfter(60_000), refetchOnWindowFocus: () => !keptCurrent() });
  const stats = useStats();
  if (!results.data) return null;
  return gameTotals(results.data.results, results.data.me, { weekStart: stats.data?.weekStart, zone: phoneZone() }).allTime?.played ?? 0;
}

const NONE = [];

/** The data for the page, from sealed items on this phone (none of it from the server). */
function useUsData() {
  useLiveOrPoll();
  const session = useSession().data;
  const paired = Boolean(session?.partner);
  const card = useCard();
  const partner = usePartnerCard().data ?? null;
  const values = useSpaceValues().data;
  const distance = useDistance().data ?? null;
  const partnerZone = usePartnerClock().tz;
  const own = useMilestones().data;
  const mine = useCheckin("mine").data?.current ?? null;
  const theirs = useCheckin("theirs", { enabled: paired }).data?.current ?? null;
  const notes = useNotes().data?.counts ?? {};
  const streak = useStreak();
  const games = useGames();
  const home = usePet();
  const won = useWinNumbers({ pet: home.pet ? home.name : null }); // (the little victories: stats, letters, answers, the pet's days)
  const { letters = 0, notes: little = 0 } = notes;
  const numbers = useMemo(() => ({ ...won.numbers, letters: Math.max(won.numbers.letters, letters), notes: Math.max(won.numbers.notes, little), games: games ?? 0 }), [won.numbers, letters, little, games]);
  useNow(60_000); // (a tag clears at its author's midnight: look again each minute while the tab is open)
  const myToday = useMemo(() => todayOf(mine), [mine]);
  const theirToday = useMemo(() => todayOf(theirs), [theirs]);
  return {
    paired,
    me: card,
    partner,
    myToday,
    theirToday,
    together: values?.together ?? null,
    meeting: values?.meeting ?? null,
    distance,
    partnerZone,
    own: own ?? NONE,
    streak,
    numbers,
    times: won.times,
  };
}

/** The gear: its teeth turn a little when it's pressed. */
const Gear = () => (
  <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M10.3 3.6h3.4l.5 2.3 1.7.7 2-1.3 2.4 2.4-1.3 2 .7 1.7 2.3.5v0a0 0 0 0 1 0 0v3.2l-2.3.5-.7 1.7 1.3 2-2.4 2.4-2-1.3-1.7.7-.5 2.3h-3.4l-.5-2.3-1.7-.7-2 1.3-2.4-2.4 1.3-2-.7-1.7-2.3-.5v-3.2l2.3-.5.7-1.7-1.3-2 2.4-2.4 2 1.3 1.7-.7Z" />
    <circle cx="12" cy="13.4" r="3" transform="translate(0 -.1)" />
  </svg>
);

/** The page's look: a brush, with a little shine that comes up as it's pressed. */
const Brush = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19.8 4.2c-1-1-2.5-.7-3.7.4l-6.3 6.6 3 3 6.6-6.3c1.1-1.2 1.4-2.7.4-3.7Z" />
    <path d="M9.6 11.4c-2.5-.1-4.1 1.3-4.3 3.5-.1 1.7-.7 2.7-2 3.4 1.4 1.5 3.4 2.1 5.4 1.8 2.5-.4 4.2-2.3 4-5.6" />
    <path d="M6.2 3.2c.2 1.5.8 2.1 2.3 2.3-1.5.2-2.1.8-2.3 2.3C6 6.3 5.4 5.7 3.9 5.5 5.4 5.3 6 4.7 6.2 3.2Z" />
  </svg>
);

/**
 * The page itself, from plain values (UsLab draws it with samples): `me` and `partner` are cards
 * ({ name, picture, address, line, ring, birthday }), the todays are { feeling, battery }. `sheet` opens
 * one from a link: "meet" (the countdown's widget), "thread", "story", "mine"; `looks` the page's look (settings).
 */
export function UsView({ paired, me, partner, myToday, theirToday, together, meeting, distance, partnerZone, own = NONE, streak, numbers, times = null, asked = null, sheet: initialSheet = null, looks: openLooks = false, shelf = "all", still = false }) {
  const [sheet, setSheet] = useState(initialSheet); // "mine" | "theirs" | "story" | "meet" | "thread" | "critter"
  useEffect(() => {
    if (initialSheet) setSheet(initialSheet);
  }, [initialSheet, asked]); // (`asked`: each time a link asks for it, also for the same one again)
  const [heroRef, scale] = useHeroScale();
  const { scene = null, count = null } = usePageTitle().data ?? {};
  const [counting, setCounting] = useState(null); // the countdown's designs are open: { target, zone, share }
  const [looks, setLooks] = useState(false); // the page's look, open at its scenes
  // (Asked for from the settings: the page is seen first, then its look comes up from it.)
  useEffect(() => {
    if (!openLooks) return undefined;
    const timer = setTimeout(() => setLooks(true), 420);
    return () => clearTimeout(timer);
  }, [openLooks]);
  const link = useLinkPlay();
  const myName = me?.name ?? "you";
  const theirName = partner?.name ?? "your person";
  const opened = link.play && !still;
  const close = () => setSheet(null);
  useNewFriend(me, () => setSheet((was) => was ?? "critter"));
  // The page stays behind its own pages (KeptTabs.jsx): what lay open over it as one went there is closed when it's back.
  useEffect(
    () => () => {
      if (!/^\/world\/me\/./.test(window.location.pathname)) return;
      setSheet(null);
      setLooks(false);
      setCounting(null);
    },
    [],
  );
  const kinds = useMemo(() => [critterOf(me, partner), critterOf(partner, me, "bunny", "cat")], [me, partner]);
  const zone = phoneZone();
  const plan = useMemo(() => (meeting && !Number.isNaN(Date.parse(meeting.at)) ? { ...meeting, zone: meeting.zone || zone } : null), [meeting, zone]);
  const names = useMemo(() => [myName, theirName], [myName, theirName]);
  const [show] = useState(() => Object.fromEntries(["meet", "critter", "thread", "story"].map((one) => [one, () => setSheet(one)])));
  // (The large cards are drawn anew only when something of their own is new: the page is gone through at every visit, and with every
  // answer that comes in. They look at the day and the light as they're drawn, so the minute is theirs as well.)
  const minute = Math.floor(Date.now() / 60_000);

  const beat = () => {
    link.onBeat();
    haptic("light");
    setTimeout(() => haptic("light"), 180);
  };

  return (
    <div className="app-section app-section--me us-home">
      <Scene scene={scene} />
      <div className="us-page">
        <header className="us-bar">
          <UsTitle looks={looks} onLooks={setLooks} />
          <StreakFlame streak={streak?.days} today={streak?.today} broken={streak?.broken} dot={streak?.dot} mended={streak?.mended} partner={partner?.name} />
          <button type="button" className="us-bar__gear us-bar__look" aria-label="this page’s look, for both of you" aria-haspopup="dialog" onClick={() => (haptic("light"), setLooks(true))}>
            <Brush />
          </button>
          <Link className="us-bar__gear" to="/world/me/settings" aria-label="settings">
            <Gear />
          </Link>
        </header>
        <div ref={heroRef} className="us-hero" style={scale < 1 ? { zoom: scale } : undefined}>
          <LoveLink paired={paired} play={opened} run={link.run} />
          {paired && <ThumbHeart name={theirName} />}
          <Half side="mine" mine name={myName} look={me?.name ? me.nameLook : null} address={me?.address} picture={me?.picture} ring={me?.ring} today={myToday} onOpen={() => setSheet("mine")} />
          {paired ? (
            <Half side="theirs" name={theirName} look={partner?.name ? partner.nameLook : null} ghost={!partner?.name} address={partner?.address} picture={partner?.picture} ring={partner?.ring} today={theirToday} onOpen={() => setSheet("theirs")} />
          ) : (
            <Link className="us-half us-half--theirs us-half--waiting" to="/world/me/space" aria-label="your person isn’t here yet. invite them.">
              <span className="us-half__photo">
                <Photo slot />
              </span>
              <span className="us-half__name is-ghost">your person</span>
              <span className="us-half__address">not here yet</span>
              <span className="us-half__bits">
                <span className="us-invite-pill">invite them ♡</span>
              </span>
            </Link>
          )}
          <Settled scene={scene} />
        </div>

        <Guard kind="card" name="ApartCard">
          <ApartCard minute={minute} paired={paired} me={me} partner={partner} names={names} meeting={plan} distance={distance} partnerZone={partnerZone} onEdit={show.meet} onPick={show.critter} design={count} onLooks={setCounting} />
        </Guard>
        <Guard kind="card" name="DaysCard">
          <DaysCard minute={minute} since={together?.since ?? null} story={together?.story ?? ""} own={own} kinds={kinds} onOpen={show.thread} onSet={show.story} />
        </Guard>
        <Guard kind="card" name="PetCard">
          <PetCard paired={paired} partnerName={theirName} />
        </Guard>
        <Guard kind="card" name="QuestionCard">
          <QuestionCard minute={minute} paired={paired} me={me} partner={partner} />
        </Guard>
        <Guard kind="card" name="MemoryGrid">
          <MemoryGrid minute={minute} start={shelf} />
        </Guard>

        <p className="us-seal">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
          only you two can see this. sealed end to end.
        </p>
      </div>

      {/* A sheet that breaks closes; the next one opens as ever. */}
      <Guard kind="quiet" name="us sheets" at={`${sheet} ${Boolean(counting)}`} onBroke={() => (close(), setCounting(null))}>
        <HalfSheet open={sheet === "mine"} onClose={close} today={myToday} partnerName={theirName} partner={partner} paired={paired} card={me} />
        {paired && <PartnerSheet open={sheet === "theirs"} onClose={close} partner={partner} name={theirName} today={theirToday} onSent={beat} me={me} />}
        <ThreadSheet open={sheet === "thread"} since={together?.since ?? null} own={own} story={together?.story ?? ""} numbers={numbers} times={times} kinds={kinds} onClose={close} onStory={() => setSheet("story")} />
        <StorySheet open={sheet === "story"} onClose={close} together={together} />
        <CritterSheet open={sheet === "critter"} onClose={close} card={me} partner={partner} partnerName={theirName} />
        <CountSheet at={counting} design={count} onClose={() => setCounting(null)} />
        <MeetSheet open={sheet === "meet"} onClose={close} meeting={plan} mine={zone} theirs={partnerZone ?? zone} distance={distance} />
      </Guard>
    </div>
  );
}

export default function UsHome() {
  const [params] = useSearchParams();
  const open = params.get("open");
  const asked = useLocation().key;
  return <UsView {...useUsData()} asked={asked} sheet={["meet", "thread", "story", "mine"].includes(open) ? open : null} looks={open === "looks"} shelf={params.get("shelf") ?? "all"} />;
}
