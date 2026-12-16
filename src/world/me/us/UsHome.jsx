import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../../lib/api.js";
import { readCard, usePartnerCard } from "../../../lib/account.js";
import { useCheckin, useDistance, useSpaceValues, useStats, phoneDay } from "../../../lib/days.js";
import { useNotes } from "../../../lib/notes.js";
import { useSession } from "../../../lib/session.js";
import { keptCurrent, staleAfter } from "../../../lib/firstFrame.js";
import { haptic } from "../../../lib/native.js";
import { useLiveOrPoll } from "../../../lib/appLive.js";
import { daysBetween } from "../../../../shared/time.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { roundDistance } from "../../../../shared/distance.js";
import { clockText, milesHere } from "../../../../shared/phoneUnits.js";
import { todayOf } from "../../../../shared/feelings.js";
import { PLUS_ON } from "../../../../shared/limits.js";
import { gameTotals } from "../../play/together/gameTotals.js";
import { TodayTag, UsObject, todaySays } from "./Feeling.jsx";
import LoveLink, { useLinkPlay } from "./LoveLink.jsx";
import { Photo } from "./Photo.jsx";
import HalfSheet from "./HalfSheet.jsx";
import PartnerSheet from "./PartnerSheet.jsx";
import StorySheet from "./StorySheet.jsx";
import "./us.css";

// The Us tab (us-profile v2): one page for two people. At the top the two of them sit side by side
// as round photos tied by the yarn link, this person always on the left; under each photo is that
// person's half: name, form of address and today's tag (feeling and social battery). Then the numbers they
// share, the next hug, their story, settings, and the seal line. Each edits only their own half
// (HalfSheet); tapping the other half opens theirs to read (PartnerSheet). Everything here is
// read from sealed items on this phone: the server sees none of it.

const PENCIL = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.5 5.5l4 4L9 19H5v-4z" />
    <path d="M12.5 7.5l4 4" />
  </svg>
);

const shortDate = (instant, timeZone) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone }).format(instant).toLowerCase();
const longDate = (instant, timeZone) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone }).format(instant).toLowerCase();
const number = (n) => Number(n ?? 0).toLocaleString("en-GB");

const calm = () => typeof window !== "undefined" && (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.still === "1");

/** A number that counts up once from 0 when the tab opens (120 → 1020 ms), tabular so nothing jumps. */
function CountUp({ value, play }) {
  const [shown, setShown] = useState(() => (play && !calm() ? 0 : value));
  useEffect(() => {
    if (value == null || !play || calm()) {
      setShown(value);
      return undefined;
    }
    let frame = 0;
    const start = performance.now() + 120;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / 900));
      setShown(Math.round(value * ease(t)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, play]);
  return value == null ? "·" : number(shown);
}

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

function Half({ side, name, address, today, picture, ring, mine, onOpen, ghost }) {
  const says = [mine ? "you" : null, name, address].filter(Boolean).join(", ");
  const day = todaySays(today);
  const invite = mine && !today.feeling && today.battery == null;
  const label = `${says}.${day ? ` ${day}` : invite ? " how are you? set today’s feeling." : ""}`;
  return (
    <button type="button" className={`us-half us-half--${side}`} onClick={onOpen} aria-label={label} aria-description={mine ? "double tap to edit your half." : `double tap for ${name}’s details.`}>
      <span className="us-half__plate" aria-hidden="true" />
      <span className="us-half__photo">
        <Photo picture={picture} name={name} ring={ring} />
        {mine && (
          <span className="us-half__edit" aria-hidden="true">
            {PENCIL}
          </span>
        )}
      </span>
      <span className={`us-half__name${ghost ? " is-ghost" : ""}`}>{name}</span>
      {address && <span className="us-half__address">{address}</span>}
      <span className="us-half__bits">
        <TodayTag feeling={today.feeling} battery={today.battery} invite={invite} />
      </span>
    </button>
  );
}

/** Days together from "together since" (day 1 is the first day), and the next round day ahead. */
export function togetherDays(since, today = phoneDay()) {
  if (!since || since > today) return null;
  const days = daysBetween(since, today) + 1;
  const next = Math.ceil((days + 1) / 100) * 100;
  const at = Date.parse(`${since}T12:00:00Z`) + (next - 1) * 86_400_000;
  return { days, next, at };
}

function useGames() {
  const results = useQuery({ queryKey: ["me", "duo-results"], queryFn: () => api("/me/duo/results"), staleTime: staleAfter(60_000), refetchOnWindowFocus: () => !keptCurrent() });
  const stats = useStats();
  if (!results.data) return null;
  return gameTotals(results.data.results, results.data.me, { weekStart: stats.data?.weekStart, zone: phoneZone() }).allTime?.played ?? 0;
}

function Stats({ together, km, numbers, opened, onSetDay }) {
  const words = km != null ? roundDistance(km, { miles: milesHere() }) : null;
  const apart = words && !words.close ? words : null;
  const cells = [
    { key: "streak", label: "day streak", value: numbers.streak, art: "flame" },
    { key: "notes", label: "notes", value: numbers.notes, art: "jar" },
    { key: "letters", label: "letters", value: numbers.letters, art: "envelope" },
    { key: "games", label: "games", value: numbers.games, art: "controller" },
  ];
  const inside = (
    <>
      <div className="us-stat__words" aria-hidden="true">
        <p className="us-stat__label">days together</p>
        <p className="us-stat__caption">{together ? `day ${number(together.next)} on ${shortDate(together.at, "UTC")}` : "set the day it all started"}</p>
      </div>
      <div className="us-stat__value" aria-hidden="true">
        <UsObject name="heart" />
        {together ? (
          <b className="us-num">
            <CountUp value={together.days} play={opened} />
          </b>
        ) : (
          <span className="us-stat__add">+</span>
        )}
      </div>
    </>
  );
  const wide = apart ? "" : " us-stat--wide";
  // Not set yet: the card itself opens "our story", where the day is set.
  const daysCard = together ? (
    <div className={`us-card us-stat${wide}`} aria-label={`${number(together.days)} days together. day ${number(together.next)} on ${longDate(together.at, "UTC")}.`}>
      {inside}
    </div>
  ) : (
    <button type="button" className={`us-card us-stat us-stat--set${wide}`} onClick={onSetDay} aria-label="days together, not set yet. set the day it all started.">
      {inside}
    </button>
  );
  return (
    <>
      <div className={`us-stats${apart ? "" : " us-stats--one"}${opened ? " is-opening" : ""}`}>
        {daysCard}
        {apart && (
          <div className="us-card us-stat" aria-label={`${apart.text.replace("km", "kilometres").replace("mi", "miles")} apart.`}>
            <div className="us-stat__words" aria-hidden="true">
              <p className="us-stat__label">apart</p>
              <p className="us-stat__caption">give or take</p>
            </div>
            <div className="us-stat__value" aria-hidden="true">
              <UsObject name="plane" />
              <b className="us-num">{number(apart.value)}</b>
              <span className="us-stat__unit">{apart.unit}</span>
            </div>
          </div>
        )}
      </div>
      <div className={`us-card us-nums${opened ? " is-opening" : ""}`} aria-label={`our little numbers: ${cells.map((c) => `${number(c.value)} ${c.key === "streak" ? "day streak" : c.label}`).join(", ")}.`}>
        <p className="us-nums__title" aria-hidden="true">
          our little numbers
        </p>
        <div className="us-nums__grid" aria-hidden="true">
          {cells.map((cell) => (
            <div key={cell.key} className="us-nums__cell">
              <p className="us-nums__label">{cell.label}</p>
              <div className="us-nums__value">
                <UsObject name={cell.art} />
                <b className="us-num">
                  <CountUp value={cell.value ?? null} play={opened} />
                </b>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Ticket({ meeting }) {
  const zone = phoneZone();
  const at = meeting ? Date.parse(meeting.at) : NaN;
  const ahead = Number.isFinite(at) && at > Date.now();
  const days = ahead ? Math.max(0, daysBetween(phoneDay(), phoneDay(new Date(at)))) : null;
  const time = ahead ? clockText(at, { timeZone: zone }) : null;
  const when = ahead ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: zone }).format(at).toLowerCase().replace(",", "") : null;
  return (
    <Link className="us-ticket" to="/world/me/meet" aria-label={ahead ? `next hug, ${when}${meeting.place ? `, ${meeting.place}` : ""}, at ${time}. in ${days} ${days === 1 ? "day" : "days"}.` : "next hug: set the day you next see each other"}>
      <span className="us-ticket__main" aria-hidden="true">
        <span className="us-ticket__label">next hug</span>
        <span className="us-ticket__title">{ahead ? when : "when’s the next one?"}</span>
        <span className="us-ticket__meta">{ahead ? [meeting.place, time].filter(Boolean).join(" · ") : "it counts down on both phones"}</span>
      </span>
      <span className="us-ticket__stub" aria-hidden="true">
        <b>{ahead ? days : "♡"}</b>
        {ahead && <span>{days === 1 ? "day" : "days"}</span>}
      </span>
    </Link>
  );
}

function Story({ together, onEdit }) {
  const since = together?.since ?? null;
  const line = together?.story ?? "";
  return (
    <div className="us-card us-story">
      <div className="us-story__head">
        <p className="us-card__title">our story</p>
        <button type="button" className="us-story__edit" aria-label="edit our story" onClick={onEdit}>
          {PENCIL}
        </button>
      </div>
      <div className="us-story__body">
        <div>
          <p className={`us-story__line${line ? "" : " is-empty"}`}>{line || "how did you two begin? write it in a line."}</p>
          {since && <p className="us-meta">together since {longDate(Date.parse(`${since}T12:00:00Z`), "UTC")}</p>}
        </div>
        <UsObject name="flower" />
      </div>
    </div>
  );
}

/** The data for the page, from sealed items on this phone (none of it from the server). */
function useUsData() {
  useLiveOrPoll();
  const session = useSession().data;
  const paired = Boolean(session?.partner);
  const card = readCard();
  const partner = usePartnerCard().data ?? null;
  const values = useSpaceValues().data;
  const km = useDistance().data?.km ?? null;
  const mine = useCheckin("mine").data?.current ?? null;
  const theirs = useCheckin("theirs", { enabled: paired }).data?.current ?? null;
  const notes = useNotes().data?.counts ?? {};
  const streak = useStats().data?.streak;
  const games = useGames();
  const [, setTick] = useState(0);
  // A tag clears at its author's midnight: look again each minute while the tab is open.
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(timer);
  }, []);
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
    km,
    numbers: { streak, notes: notes.notes, letters: notes.letters, games },
  };
}

/**
 * The page itself, from plain values (UsLab draws it with samples): `me` and `partner` are cards
 * ({ name, picture, address, line, ring, birthday }), the todays are { feeling, battery }.
 */
export function UsView({ paired, me, partner, myToday, theirToday, together, meeting, km, numbers, sheet: initialSheet = null, still = false }) {
  const [sheet, setSheet] = useState(initialSheet); // "mine" | "theirs" | "story"
  const [heroRef, scale] = useHeroScale();
  const link = useLinkPlay();
  const days = togetherDays(together?.since);
  const myName = me?.name ?? "you";
  const theirName = partner?.name ?? "your person";
  const opened = link.play && !still;

  const beat = () => {
    link.onBeat();
    haptic("light");
    setTimeout(() => haptic("light"), 180);
  };

  return (
    <div className="app-section app-section--me us-home">
      <h1 className="sr-only">us</h1>
      <div className="us-page">
        <div ref={heroRef} className="us-hero" style={scale < 1 ? { zoom: scale } : undefined}>
          <LoveLink paired={paired} play={opened} run={link.run} onHeart={paired ? beat : undefined} />
          <Half side="mine" mine name={myName} address={me?.address} picture={me?.picture} ring={me?.ring} today={myToday} onOpen={() => setSheet("mine")} />
          {paired ? (
            <Half side="theirs" name={theirName} ghost={!partner?.name} address={partner?.address} picture={partner?.picture} ring={partner?.ring} today={theirToday} onOpen={() => setSheet("theirs")} />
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
        </div>

        <Stats together={days} km={km} numbers={numbers} opened={opened} onSetDay={() => setSheet("story")} />
        <Ticket meeting={meeting} />
        <Story together={together} onEdit={() => setSheet("story")} />
        <Link className="us-card us-row" to="/world/me/settings">
          <span className="us-row__icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" />
            </svg>
          </span>
          <span className="us-row__words">
            <b>settings</b>
            <span className="us-meta">{PLUS_ON ? "notifications, privacy, theme, plus" : "notifications, privacy, theme"}</span>
          </span>
          <svg className="us-row__chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>

        <p className="us-seal">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
          </svg>
          only you two can see this. sealed end to end.
        </p>
      </div>

      <HalfSheet open={sheet === "mine"} onClose={() => setSheet(null)} today={myToday} partnerName={theirName} partner={partner} paired={paired} card={me} />
      {paired && <PartnerSheet open={sheet === "theirs"} onClose={() => setSheet(null)} partner={partner} name={theirName} today={theirToday} onSent={beat} />}
      <StorySheet open={sheet === "story"} onClose={() => setSheet(null)} together={together} />
    </div>
  );
}

export default function UsHome() {
  return <UsView {...useUsData()} />;
}
