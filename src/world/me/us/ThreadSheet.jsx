// The whole road (round 4; round 2's "your journey"): it opens out of the days card and closes back into it, one film. In the
// middle the two of them where they are today, walking in their own light: the very scene of the card. Below it the land
// they came through, hill after hill in the season it was, every day worth stopping for a place on the road, down to day
// one, where two ways became one. Above it what lies ahead: asleep on the clouds, dotted, built a little higher each day.
// Either of them can add a day of their own. At the very end the little victories: things they did, not days that passed.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { useModal } from "../../../shared/edit/modal.js";
import { still } from "../../../shared/edit/motion.js";
import { phoneDay } from "../../../lib/days.js";
import { useMediaUrl } from "../../../lib/chatMedia.js";
import { TITLE_MAX, milestoneBody, useSaveMilestone } from "../../../lib/milestones.js";
import { haptic } from "../../../lib/native.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { localDay } from "../../../../shared/time.js";
import { picturesOf, sortOf, useMemories } from "../../chat/memories/useMemories.js";
import { together } from "../../mail/flight.js";
import { Charm, CHARM_KEYS, VICTORY } from "./charms.jsx";
import { Together, inDays, nice, useSlowNow } from "./DaysCard.jsx";
import { Landmark, Tunnel, mistPens } from "./landmarks.jsx";
import { aheadOf, behindOf, builtOf, dayOfDate, milestones, victories, withOwn } from "./milestones.js";
import { BigTree, Bush, Cottage, FirTree, GRASS, House, Lamp, OfTheSeason, Tent, groundsOf, pens, r } from "./road.jsx";
import { showRoad, useRoadShown } from "./roadShown.js";
import StorySheet from "./StorySheet.jsx";
import { between, groundOf, inkOn, seasonOf } from "./sky.js";
import WalkScene, { useHere } from "./walk.jsx";
import "./roadPage.css";

const number = (n) => n.toLocaleString("en-GB");
const WIDE = 390; // the road page is drawn so wide; `--k` is one of these units on this phone
const u = (n) => `calc(${r(n)} * var(--k))`;
const FULL = { weekday: "short", day: "numeric", month: "long", year: "numeric" };

// ---------- a day of their own ----------

function OwnDay({ draft, onClose, since }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [charm, setCharm] = useState("star");
  const save = useSaveMilestone();
  useEffect(() => {
    if (!draft) return;
    setTitle(draft.label ?? "");
    setDate(draft.date ?? "");
    setCharm(draft.charm ?? "star");
  }, [draft]);
  const body = milestoneBody({ title, date, charm });
  return (
    <EditSheet
      open={Boolean(draft)}
      title={draft?.id ? "your day" : "a day of your own"}
      subtitle="it’s on both your phones, and nobody else’s."
      onClose={onClose}
      dirty={Boolean(title || date) && (title !== (draft?.label ?? "") || date !== (draft?.date ?? "") || charm !== (draft?.charm ?? "star"))}
      saveDisabled={!body || date < since}
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => save.mutateAsync({ id: draft?.id, title, date, charm }).then(() => haptic("success"))}
      onDelete={draft?.id ? () => save.mutateAsync({ id: draft.id, remove: true }) : undefined}
      deleteLabel="Take it off the road"
    >
      <EditField label="what happened, or will" hint={date && date < since ? "that’s before your day one" : "our first trip, the day we moved in, when we get the cat"}>
        <input type="text" value={title} maxLength={TITLE_MAX} onChange={(event) => setTitle(event.target.value)} />
      </EditField>
      <EditField label="the day">
        <input type="date" value={date} min={since} onChange={(event) => setDate(event.target.value)} />
      </EditField>
      <div className="edit-field">
        <span className="edit-field__label" id="charm-label">
          its charm
        </span>
        <div className="charm-pick" role="radiogroup" aria-labelledby="charm-label">
          {CHARM_KEYS.map((key) => (
            <button key={key} type="button" role="radio" aria-checked={charm === key} aria-label={key} onClick={() => (haptic("light"), setCharm(key))}>
              <Charm name={key} size={38} />
            </button>
          ))}
        </div>
      </div>
    </EditSheet>
  );
}

// ---------- the land behind them ----------

/** A photo kept around then, pinned beside the road. */
function Snap({ item, count, onOpen, words }) {
  const src = useMediaUrl(item.type === "video" ? item.poster : item);
  return (
    <button type="button" className="stop__snap" onClick={onOpen} aria-label={`${count === 1 ? "a picture" : `${count} pictures`} you kept around ${words}`}>
      <span>{src && <img src={src} alt="" loading="lazy" draggable={false} />}</span>
      {count > 1 && <b>{count}</b>}
    </button>
  );
}

/** The top of a hill: a soft wave, different for each. */
const crest = (i) => (x) => Math.sin(x / 62 + i * 2.1) * 5.5 + Math.sin(x / 29 + i * 1.3) * 2;
const hill = (i, foot) => {
  const y = crest(i);
  let d = `M-2 ${r(y(-2))}`;
  for (let x = 28; x <= WIDE + 30; x += 30) d += `Q${x - 15} ${r(2 * y(x - 15) - (y(x - 30) + y(x)) / 2)} ${x} ${r(y(x))}`;
  return foot == null ? d : `${d}V${foot}H-2Z`;
};
/**
 * The road by one place, all the way from the place above it to the one below: each hill draws the whole of both bends and
 * shows only what lies on it, so the road goes on over the edge without a seam. `before`, `after`: { x, h } of those two.
 */
function wayOf(x, h, before, after) {
  const [y, up, down] = [h / 2, -before.h / 2, h + after.h / 2];
  const [a, b] = [(y - up) * 0.56, (down - y) * 0.56];
  return `M${before.x} ${r(up)}C${before.x} ${r(up + a)} ${x} ${r(y - a)} ${x} ${r(y)}C${x} ${r(y + b)} ${after.x} ${r(down - b)} ${after.x} ${r(down)}`;
}
/** A few stones on the road. */
const Stones = ({ way, colour }) => (
  <g fill="none" stroke={colour} strokeLinecap="round">
    <path d={way} strokeWidth="3.200" strokeDasharray=".1 27" transform="translate(-7 2)" />
    <path d={way} strokeWidth="2.600" strokeDasharray=".1 37" strokeDashoffset="-12" transform="translate(8 5)" />
  </g>
);

/** What stands on the free side of the road there: always the same for the same day. */
function Scenery({ p, season, seed, y, right }) {
  const all = { p, season };
  const at = (x) => (right ? WIDE - x : x);
  const what = [
    <><BigTree {...all} x={at(34)} y={y} s={0.74} /><Bush {...all} x={at(66)} y={y + 8} s={0.6} /></>,
    <><FirTree {...all} x={at(24)} y={y - 4} s={0.95} /><FirTree {...all} x={at(52)} y={y + 5} s={0.7} /></>,
    <><House {...all} kind={seed % 2 ? "lavender" : "red"} x={at(38)} y={y + 2} s={0.66} /></>,
    <><OfTheSeason {...all} x={at(30)} y={y + 4} s={0.9} /><Lamp p={p} x={at(66)} y={y + 6} s={0.74} /></>,
    <><Cottage p={p} x={at(24)} y={y - 6} s={1.25} roof="#d98a3f" /><Cottage p={p} x={at(56)} y={y + 4} s={1.05} roof="#5f8fb8" /></>,
    <><Tent p={p} x={at(40)} y={y + 2} s={0.62} /></>,
    <><BigTree {...all} x={at(26)} y={y - 2} s={0.5} /><FirTree {...all} x={at(54)} y={y + 6} s={0.6} /></>,
  ];
  return what[seed % what.length];
}

/** One hill with its piece of the road and one place on it. */
const Hill = memo(function Hill({ name, id, row, i, x, before, after, beforeH, afterH, look, day, drawn, onOpen, onPicture, onUnfold }) {
  const { h, season, title, newSeason } = row;
  const p = look.p;
  const colour = look.ground(season, row.nth);
  const ink = inkOn(colour);
  const right = x > WIDE / 2; // the road is on the right here: the words are on the left
  const dir = right ? -1 : 1;
  const y = h / 2;
  const snow = season === "winter";
  const way = wayOf(x, h, { x: before, h: beforeH }, { x: after, h: afterH });
  const picture = row.kept?.[0];
  const seed = (row.day ?? row.fold) * 5 + row.nth * 3 + 1;
  const edge = right ? { right: u(WIDE - (x + dir * (row.big || row.fold ? 104 : 72))) } : { left: u(x + dir * (row.big || row.fold ? 104 : 72)) };
  const words = row.fold ? (
    <>
      <b>{number(row.items.length)} more along here</b>
      <span>
        {nice(row.items[0].date, { month: "short", year: "numeric" })} to {nice(row.items.at(-1).date, { month: "short", year: "numeric" })}
      </span>
    </>
  ) : (
    <>
      <b>{row.label}</b>
      <span>{row.day === day ? "today" : nice(row.date, FULL)}</span>
    </>
  );
  return (
    <li className="stop" data-row="" data-key={name} data-big={row.big || undefined} style={{ height: u(h), color: ink, zIndex: i + 2 }}>
      {drawn && (
        <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id={`${id}h${i}`}>
              <path d={hill(i, h + 26)} />
            </clipPath>
          </defs>
          <path d={hill(i)} fill="none" stroke="#46152a" strokeWidth="7" opacity=".1" transform="translate(0 -2)" />
          <path d={hill(i, h + 26)} fill={colour} />
          <path d={hill(i)} fill="none" stroke="#fff" strokeWidth="2" opacity={r(0.14 + look.light * 0.34)} transform="translate(0 1)" />
          <g clipPath={`url(#${id}h${i})`}>
            <path d={way} fill="none" stroke={p.t(snow ? "#c3d5e4" : "#d5b583")} strokeWidth="31" strokeLinejoin="round" />
            <path d={way} fill="none" stroke={p.t(snow ? "#fbfdff" : "#f5e2c0")} strokeWidth="27" strokeLinejoin="round" />
            <Stones way={way} colour={p.t(snow ? "#d3e0ec" : "#dcbf92")} />
            <path d={way} fill="none" stroke={look.light > 0.4 ? "#c32344" : "#f0607a"} strokeWidth="2.600" strokeLinejoin="round" />
          </g>
          <path d={`M${r(WIDE - x)} ${h - 20}l-2.500-6M${r(WIDE - x + 3)} ${h - 20}l.5-8M${r(WIDE - x + 6)} ${h - 20}l3-5.500M${r(x + dir * -58)} ${h - 12}l-2-5M${r(x + dir * -58 + 2.500)} ${h - 12}l.4-7M${r(x + dir * -58 + 5)} ${h - 12}l2.600-4.500`} fill="none" stroke={p.t(GRASS[season])} strokeWidth="1.800" strokeLinecap="round" />
          {row.fold ? <Tunnel p={p} colour={look.ground(season, row.nth + 1)} x={x} y={y + 8} /> : row.big && <ellipse cx={x + dir * 52} cy={y + 18} rx="44" ry="9" fill={p.t(snow ? "#fbfdff" : "#f5e2c0")} />}
          {!picture && !row.fold && <Scenery p={p} season={season} seed={seed} y={y + 16} right={right} />}
        </svg>
      )}
      {newSeason && (
        <span className="stop__season" style={right ? { left: u(14) } : { right: u(14) }}>
          {title}
        </span>
      )}
      {drawn && picture && (
        <span className="stop__kept" style={right ? { right: u(9), top: u(y - 44) } : { left: u(9), top: u(y - 44) }}>
          <Snap item={picturesOf(picture.memory)[0]} count={row.kept.length} words={nice(row.date ?? row.items[0].date)} onOpen={(event) => onPicture(picture.memory, event.currentTarget)} />
        </span>
      )}
      {drawn && !row.fold && (
        <span className="stop__place" style={{ left: u(x + dir * (row.big ? 54 : 44) - (row.big ? 50 : 32)), top: u(y + 19 - (row.big ? 84 : 54)), width: u(row.big ? 100 : 64), "--i": i % 5 }}>
          <Landmark m={row} p={p} season={season} />
        </span>
      )}
      {row.own || row.fold ? (
        <button type="button" className="stop__words" data-side={right ? "left" : "right"} style={{ top: u(y + 2), ...edge }} onClick={() => (haptic("light"), row.fold ? onUnfold(row) : onOpen(row))} aria-label={row.fold ? `${row.items.length} more places along here. show them.` : `${row.label}, ${nice(row.date)}. change it`}>
          {words}
        </button>
      ) : (
        <span className="stop__words" data-side={right ? "left" : "right"} style={{ top: u(y + 2), ...edge }}>
          {words}
        </span>
      )}
    </li>
  );
});

/** Day one: two ways that became one, and how it began in their own words. */
function DayOne({ id, row, i, before, beforeH, look, story, onStory }) {
  const { season, date } = row;
  const p = look.p;
  const colour = look.ground(season, row.nth);
  const snow = season === "winter";
  const [road, edge] = [p.t(snow ? "#fbfdff" : "#f5e2c0"), p.t(snow ? "#c3d5e4" : "#d5b583")];
  const mid = WIDE / 2;
  const H = 208;
  const a = (beforeH / 2 + 78) * 0.56;
  const up = `M${before} ${r(-beforeH / 2)}C${before} ${r(-beforeH / 2 + a)} ${mid} ${r(78 - a)} ${mid} 78V124`;
  const [left, right] = [`M${mid} 118C${mid} 160 118 142 62 168S-4 206-20 210`, `M${mid} 118C${mid} 160 272 142 328 168S394 206 410 210`];
  const ways = [up, left, right];
  return (
    <li className="stop stop--first" data-row="" style={{ color: inkOn(colour), zIndex: i + 2, "--ground": colour }}>
      <svg className="stop__land" viewBox={`0 0 ${WIDE} ${H}`} style={{ height: u(H) }} aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={`${id}first`}>
            <path d={hill(i, H + 26)} />
          </clipPath>
        </defs>
        <path d={hill(i)} fill="none" stroke="#46152a" strokeWidth="7" opacity=".1" transform="translate(0 -2)" />
        <path d={hill(i, H + 4)} fill={colour} />
        <path d={hill(i)} fill="none" stroke="#fff" strokeWidth="2" opacity={r(0.14 + look.light * 0.34)} transform="translate(0 1)" />
        <g clipPath={`url(#${id}first)`} fill="none" strokeLinejoin="round" strokeLinecap="round">
          {ways.map((d) => <path key={`e${d}`} d={d} stroke={edge} strokeWidth="31" />)}
          {ways.map((d) => <path key={`r${d}`} d={d} stroke={road} strokeWidth="27" />)}
          <path d={left} stroke={look.light > 0.4 ? "#c32344" : "#f0607a"} strokeWidth="2.600" />
          <path d={right} stroke={look.light > 0.4 ? "#8f78c9" : "#b9a2ec"} strokeWidth="2.600" />
          <path d={up} stroke={look.light > 0.4 ? "#c32344" : "#f0607a"} strokeWidth="2.600" />
        </g>
        <BigTree p={p} season={season} x={52} y={126} s={0.82} />
        <Bush p={p} season={season} x={92} y={134} s={0.8} />
        <House p={p} season={season} kind="lavender" x={336} y={128} s={0.72} />
        <Bush p={p} season={season} x={292} y={136} s={0.62} />
      </svg>
      <span className="stop__place" style={{ left: u(mid - 62), top: u(26), width: u(124), "--i": 0 }}>
        <Landmark m={row} p={p} season={season} />
      </span>
      <button type="button" className="stop__begin" onClick={() => (haptic("light"), onStory())} aria-label={`day one, ${nice(date, FULL)}. ${story ? `${story}. change it` : "how did it begin? write it down"}`}>
        <b>day one</b>
        <span>{nice(date, FULL)}</span>
        {story ? <q>{story}</q> : <em>how did it begin? write your line</em>}
      </button>
    </li>
  );
}

// ---------- what lies ahead ----------

const CLOUD = "M30 98C4 98-4 72 13 60 2 38 30 20 52 31 62 7 100 3 115 22 138 3 176 5 187 25 212 10 246 18 248 40 276 31 302 50 293 71 300 88 284 98 266 98Z";
const Soon = memo(function Soon({ m, i, day, built, before, after, look, season, last }) {
  const h = 124;
  const x = i % 2 ? 252 : 138; // where the dotted way goes behind its cloud
  const [top, end] = [(before + x) / 2, (x + after) / 2];
  const up = last ? `M${x} ${h / 2}` : `M${r(top)} 0C${r(top + (x - before) * 0.26)} 10 ${x} ${h * 0.24} ${x} ${h / 2}`;
  return (
    <li className="soon" data-row="" style={{ height: u(h), "--i": i }}>
      <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">
        <path d={`${up}C${x} ${h * 0.76} ${r(end - (after - x) * 0.26)} ${h - 10} ${r(end)} ${h}`} fill="none" stroke={look.night ? "#ffd3da" : "#c32344"} strokeWidth="3" strokeLinecap="round" strokeDasharray=".1 8" />
      </svg>
      <span className="soon__cloud" style={{ [i % 2 ? "right" : "left"]: u(18), width: u(306), height: u(102), top: u(11) }}>
        <svg viewBox="0 0 306 102" aria-hidden="true" focusable="false">
          <path d={CLOUD} fill={look.cloud} />
          <path d="M24 88C70 96 120 90 160 92S250 94 282 84" fill="none" stroke={look.cloudShade} strokeWidth="4" strokeLinecap="round" opacity=".7" />
        </svg>
        <span className="soon__place" style={{ width: u(m.big ? 98 : 78), left: u(m.big ? 13 : 22), bottom: u(12) }}>
          <Landmark m={m} p={look.p} mist={look.mist} season={season} built={Math.min(0.98, built)} />
        </span>
        <span className="soon__words">
          <b>{m.label}</b>
          <span>{nice(m.date, { day: "numeric", month: "long", year: "numeric" })}</span>
          <em>{inDays(m.day - day)}</em>
        </span>
      </span>
    </li>
  );
});

// ---------- at the end ----------

function Ring({ share, icon, done }) {
  const around = 2 * Math.PI * 20;
  return (
    <svg className="wins__ring" data-done={done || undefined} width="52" height="52" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="20" className="wins__track" strokeWidth="3.4" />
      <circle cx="24" cy="24" r="20" className="wins__fill" strokeWidth="3.4" strokeLinecap="round" strokeDasharray={around} strokeDashoffset={around * (1 - share)} transform="rotate(-90 24 24)" />
      <g transform="translate(12 12)" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {VICTORY[icon]}
      </g>
    </svg>
  );
}

const Wins = memo(function Wins({ wins, onAdd }) {
  return (
    <section className="road-end" data-row="">
      <button type="button" className="road-end__add" onClick={onAdd}>
        <Charm name="star" size={30} ghost /> add a day of your own
      </button>
      <h3>little victories</h3>
      <ul className="wins">
        {wins.map((win) => (
          <li key={win.key} data-none={!win.level || undefined}>
            <Ring share={win.next ? win.next.share : 1} icon={win.icon} done={!win.next} />
            <span>
              <b>{win.won.at(-1) ?? win.next.words}</b>
              <small>{!win.next ? "all of them, wow" : win.level ? `${number(win.next.left)} more to ${number(win.next.at)}` : "waiting for you two"}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
});

// ---------- opening and closing ----------

const OUT = 30; // the clip goes so far past the screen's edges that its round corners are never seen there
/** Everything that moves between the card and the screen, as [node, from, to]. `at`: where "today" is on the page now. */
function filmOf({ whole, foot, footIn, head, headIn, behind }, at, card) {
  const H = whole.offsetHeight;
  const W = whole.offsetWidth;
  const k = card.width / W;
  const y = (v) => `translate3d(0, ${v.toFixed(2)}px, 0)`;
  const [up, down] = [at.top + OUT, at.top + at.height - (H + OUT)];
  return [
    [whole, `translate3d(${card.left.toFixed(2)}px, ${(card.top - at.top * k).toFixed(2)}px, 0) scale(${k.toFixed(5)})`, "translate3d(0px, 0px, 0) scale(1)"],
    [foot, y(down), y(0)],
    [footIn, y(-down), y(0)],
    [head, y(up), y(0)],
    [headIn, y(-up), y(0)],
    // (The first hill lies over the edge of the scene: on the card there's none yet.)
    [behind, y(34 * k), y(0)],
  ];
}
const cardScene = () => document.querySelector(".days .walk");
const onScreen = (node) => {
  const box = node?.getBoundingClientRect();
  return box && box.width && box.bottom > 90 && box.top < innerHeight - 90 ? box : null;
};

function Road({ open, since, own, story, numbers, kinds, onClose, onPicture, gone }) {
  const id = "road";
  const today = phoneDay();
  const day = dayOfDate(since, today);
  const now = useSlowNow();
  const here = useHere(now);
  const shown = useRoadShown();
  const [draft, setDraft] = useState(null);
  const [telling, setTelling] = useState(false); // "our story", from day one
  const [opened, setOpened] = useState(() => new Set());
  const [ready, setReady] = useState(false); // the film is over: everything may be drawn
  const [away, setAway] = useState(null); // today is out of sight: "up" or "down" there
  const memories = useMemories();
  const root = useRef(null), whole = useRef(null), foot = useRef(null), footIn = useRef(null), head = useRef(null), headIn = useRef(null);
  const scroll = useRef(null), stage = useRef(null), band = useRef(null), bar = useRef(null), behind = useRef(null);
  const film = useRef(null);
  const leaving = useRef(false);
  useModal(root, true, () => close());

  const list = useMemo(() => withOwn(milestones(since, day + 1100), since, own), [since, day, own]);
  const { place, light, cast, sky, ground } = here;

  /** The colours of the page: everything in the light of now. */
  const look = useMemo(() => {
    const p = { ...pens(light, cast), lamp: light < 0.6 };
    const night = light < 0.4;
    return {
      p,
      light,
      night,
      mist: mistPens(p, night),
      cloud: night ? "#c9cdee" : light < 0.8 ? "#fff1ee" : "#ffffff",
      cloudShade: night ? "#a9aedb" : light < 0.8 ? "#f3d3d4" : "#dcebf6",
      ground: (season, i) => {
        const [, middle, near] = groundsOf(season, light, p);
        return between(middle, near, i % 2 ? 0 : 0.42);
      },
      // From their sky up into the morning that isn't there yet.
      ahead: `linear-gradient(to top, ${sky.top}, ${between(sky.top, night ? "#6f62b0" : "#ffffff", night ? 0.42 : 0.4)} 46%, ${between(sky.top, night ? "#d58fa8" : "#ffe6dc", night ? 0.66 : 0.72)} 80%, ${night ? "#f5b9a2" : "#ffeadf"})`,
    };
  }, [light, cast, sky.top]);

  const ahead = useMemo(() => aheadOf(list, day), [list, day]);
  const rows = useMemo(() => {
    const pictures = (memories.data?.pages.flatMap((page) => page.items) ?? [])
      .filter((memory) => ["photo", "video"].includes(sortOf(memory)))
      .map((memory) => ({ memory, on: localDay(new Date(memory.snapshot.at ?? memory.createdAt), phoneZone()) }));
    let until = "9999";
    let was = null;
    let n = 0; // where each would be with everything unfolded: nothing changes sides as a stretch unfolds
    const behind = behindOf(list, day, opened);
    const long = day > 1100; // years of it: a sign for each year is enough
    return behind.map((m) => {
      const date = m.date ?? m.items[Math.floor(m.items.length / 2)].date;
      const from = m.date ?? m.items[0].date;
      const at = Date.parse(`${date}T12:00:00Z`);
      const season = groundOf(place, at);
      // The pictures they kept from here up to the place above it.
      const kept = m.day === 1 ? [] : pictures.filter(({ on }) => on >= from && on < until);
      until = from;
      const name = seasonOf(place, at);
      // A winter keeps the year it began in, on both halves of the world's calendar.
      const year = Number(date.slice(0, 4)) - (name === (place.lat < 0 ? "summer" : "winter") && Number(date.slice(5, 7)) < 4 ? 1 : 0);
      const title = long ? date.slice(0, 4) : `${name} ${year}`;
      const newSeason = title !== was;
      was = title;
      const nth = n;
      n += m.fold ? m.items.length : 1;
      return { ...m, nth, season, title, newSeason, kept, h: m.fold ? 124 : m.big ? 132 : 102 };
    });
  }, [list, day, opened, memories.data, place]);
  const wins = useMemo(() => victories(numbers), [numbers]);
  // The road goes from one side to the other; it comes up to them in the middle.
  const side = (i) => {
    if (i < 0 || i >= rows.length - 1) return WIDE / 2;
    const { nth } = rows[i];
    return nth % 2 ? 283 + ((nth * 5) % 3) * 4 : 107 - ((nth * 7) % 3) * 4;
  };

  // ---------- where they are ----------
  const barHigh = () => bar.current.offsetHeight;
  const wanted = () => Math.round(barHigh() + Math.min(250, (scroll.current.offsetHeight - barHigh()) * 0.32));
  const bandAt = () => band.current.offsetTop - scroll.current.scrollTop;
  /**
   * Today far out of sight: the way there is made short. What's seen now stays where it is, what lies in between is left
   * out, and today waits a little over one screen away. Returns how to put it all back.
   */
  const nearer = useCallback(() => {
    const H = scroll.current.offsetHeight;
    const y = bandAt();
    if (Math.abs(y) < H * 1.25) return () => {};
    const hop = y - Math.sign(y) * H * 1.1;
    const all = [...stage.current.querySelectorAll("[data-row]")];
    const seen = new Set(all.filter((node) => { const box = node.getBoundingClientRect(); return box.bottom > -40 && box.top < H + 40; }));
    scroll.current.style.overflow = "hidden"; // (a flick still under way stops here)
    scroll.current.scrollTop += hop;
    const before = all.map((node) => node.style.zIndex);
    all.forEach((node, i) => {
      const box = node.getBoundingClientRect();
      if (seen.has(node)) Object.assign(node.style, { transform: `translate3d(0, ${hop}px, 0)`, zIndex: 200 + i });
      else if (node !== band.current && box.bottom > -40 && box.top < H + 40) node.style.visibility = "hidden";
    });
    return () => all.forEach((node, i) => Object.assign(node.style, { transform: "", visibility: "", zIndex: before[i] }));
  }, []);
  const toToday = useCallback(() => {
    haptic("light");
    const back = nearer();
    const from = bandAt();
    const node = scroll.current;
    node.style.overflow = "hidden";
    node.scrollTop += from - wanted();
    const by = from - bandAt();
    const finish = () => (back(), (node.style.overflow = ""));
    if (still()) return void finish();
    stage.current.animate([{ transform: `translate3d(0, ${by}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration: 620, easing: "cubic-bezier(.65, 0, .35, 1)" }).onfinish = finish;
  }, [nearer]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the film ----------
  const parts = () => ({ whole: whole.current, foot: foot.current, footIn: footIn.current, head: head.current, headIn: headIn.current, behind: behind.current });
  const play = (list, ms, easing, extra = [], delay = 0) => together([...list.map(([node, from, to]) => node.animate([{ transform: from }, { transform: to }], { duration: ms, delay, easing, fill: "both" })), ...extra]);
  useLayoutEffect(() => {
    const node = scroll.current;
    node.scrollTop = band.current.offsetTop - wanted();
    showRoad(true, () => band.current);
    haptic("light");
    const card = onScreen(cardScene());
    const chrome = [...root.current.querySelectorAll("[data-chrome]")];
    if (still() || !card) {
      const fade = whole.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still() ? 160 : 240, easing: "ease-out" });
      root.current.dataset.open = "";
      setReady(true);
      return () => fade.cancel();
    }
    root.current.style.setProperty("--grow", String(whole.current.offsetWidth / card.width));
    const at = { top: bandAt(), height: band.current.offsetHeight };
    const motion = play(filmOf(parts(), at, card), 640, "cubic-bezier(.5, 0, .16, 1)", [
      ...chrome.map((one) => one.animate([{ opacity: 0, transform: "translate3d(0, -14px, 0)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 360, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "both" })),
      // The nearest places come up as the way to them opens.
      ...[...stage.current.querySelectorAll(".place:not(.place .place)")].filter((one) => onScreen(one)).map((one) => {
        const far = Math.abs(one.getBoundingClientRect().top - at.top - at.height / 2);
        return one.animate([{ transform: "translate3d(0, 22%, 0) scale(.5)", opacity: 0 }, { transform: "translate3d(0, -4%, 0) scale(1.05)", opacity: 1, offset: 0.62 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 120 + far * 0.55, easing: "cubic-bezier(.3, 0, .3, 1)", fill: "both" });
      }),
    ]);
    film.current = motion;
    motion.finished.then(() => {
      if (leaving.current) return;
      motion.drop();
      film.current = null;
      if (root.current) root.current.dataset.open = "";
      setReady(true);
    }).catch(() => {});
    return () => motion.drop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = () => {
    showRoad(false, () => band.current);
    gone();
  };
  function close() {
    if (leaving.current) return;
    leaving.current = true;
    onClose();
  }
  useLayoutEffect(() => {
    if (open) return undefined;
    leaving.current = true;
    delete root.current.dataset.open;
    // Not yet all the way open: back the way it came.
    if (film.current) {
      film.current.back(1.35);
      film.current.finished.then(leave).catch(() => {});
      return undefined;
    }
    // (The page behind may have been scrolled by something that opened from here: the card is looked for again.)
    const card = onScreen(cardScene());
    if (still() || !card) {
      const fade = root.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still() ? 140 : 200, easing: "ease-in", fill: "both" });
      fade.finished.then(leave).catch(() => {});
      return () => fade.cancel();
    }
    root.current.style.setProperty("--grow", String(whole.current.offsetWidth / card.width));
    const extra = [...root.current.querySelectorAll("[data-chrome]")].map((one) => one.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: "ease-in", fill: "both" }));
    // Somewhere else on the road: back to today first, and closing around it as it arrives.
    let wait = 0;
    if (Math.abs(bandAt() - wanted()) > scroll.current.offsetHeight * 0.3) {
      nearer();
      const from = bandAt();
      scroll.current.style.overflow = "hidden";
      scroll.current.scrollTop += from - wanted();
      wait = 210;
      extra.push(stage.current.animate([{ transform: `translate3d(0, ${from - bandAt()}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration: 470, easing: "cubic-bezier(.55, 0, .2, 1)", fill: "both" }));
    }
    const motion = play(filmOf(parts(), { top: bandAt(), height: band.current.offsetHeight }, card).map(([node, from, to]) => [node, to, from]), 500, "cubic-bezier(.6, 0, .2, 1)", extra, wait);
    motion.finished.then(leave).catch(() => {});
    return () => motion.drop();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page under it rests while nobody can see it.
  useEffect(() => {
    if (!ready || !open) return undefined;
    const page = document.querySelector(".us-home");
    page?.setAttribute("data-resting", "");
    return () => page?.removeAttribute("data-resting");
  }, [ready, open]);

  // ---------- what's on screen ----------
  const [near, setNear] = useState(() => new Set());
  useEffect(() => {
    const node = scroll.current;
    if (typeof IntersectionObserver === "undefined") return undefined;
    const all = [...stage.current.querySelectorAll("[data-row]")];
    // Drawn a screen before they come into sight (once the film is over), and never undone; what's out of sight doesn't move.
    const soon = new IntersectionObserver((reports) => {
      const keys = reports.filter((one) => one.isIntersecting).map((one) => one.target.dataset.key).filter(Boolean);
      if (ready && keys.length) setNear((had) => (keys.every((key) => had.has(key)) ? had : new Set([...had, ...keys])));
    }, { root: node, rootMargin: "700px 0px" });
    const eye = new IntersectionObserver((reports) => reports.forEach((one) => one.target.toggleAttribute("data-resting", !one.isIntersecting)), { root: node });
    all.forEach((one) => (soon.observe(one), eye.observe(one)));
    const at = new IntersectionObserver((reports) => {
      const one = reports.at(-1);
      setAway(one.isIntersecting ? null : one.boundingClientRect.top < 0 ? "up" : "down");
    }, { root: node, rootMargin: "-90px 0px -60px" });
    at.observe(band.current);
    return () => (soon.disconnect(), eye.disconnect(), at.disconnect());
  }, [rows, ready]);

  // ---------- a stretch unfolds ----------
  const grown = useRef(null);
  const unfold = useCallback((row) => {
    grown.current = { fold: row.fold, tops: new Map([...stage.current.querySelectorAll("[data-key], .stop--first")].map((one) => [one.dataset.key ?? "first", one.offsetTop])) };
    setNear((had) => new Set([...had, ...row.items.map((m) => String(m.id ?? m.day))]));
    setOpened((had) => new Set([...had, row.fold]));
  }, []);
  useLayoutEffect(() => {
    const was = grown.current;
    grown.current = null;
    if (!was || still()) return;
    // Like a fan: they all lie where the tunnel was, one over the other, and slide out as the hills below move on.
    const H = scroll.current.offsetHeight;
    const from = was.tops.get(`fold${was.fold}`);
    let n = 0;
    for (const node of stage.current.querySelectorAll("[data-key], .stop--first")) {
      const had = was.tops.get(node.dataset.key ?? "first");
      if (node.offsetTop - scroll.current.scrollTop > H * 2.4) break;
      const by = (had ?? from) - node.offsetTop;
      if (by) node.animate([{ transform: `translate3d(0, ${by}px, 0)` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.65, 0, .35, 1)" });
      if (had == null) {
        for (const one of node.querySelectorAll(".stop__words, .stop__place, .stop__kept")) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 220 + Math.min(n, 6) * 40, easing: "ease-out", fill: "backwards" });
        n += 1;
      }
    }
  }, [opened]);

  const reached = list.filter((m) => m.day === day);
  const add = useCallback(() => (haptic("light"), setDraft({})), []);
  const soonest = ahead.length - 1;
  const sideAhead = (i) => (i < 0 ? 460 : i % 2 ? 252 : 138); // (the first one is reached from the right: that's where they walk)
  return createPortal(
    <div ref={root} className="road-page" role="dialog" aria-modal="true" aria-label={`your road. ${number(day)} days together.`} tabIndex={-1} style={{ "--k": `calc(min(100vw, 560px) / ${WIDE})` }}>
      <div ref={whole} className="road-page__whole">
        <div ref={foot} className="road-page__clip">
          <div ref={footIn} className="road-page__in">
            <div ref={head} className="road-page__clip road-page__clip--head">
              <div ref={headIn} className="road-page__in">
                <div ref={scroll} className="road-page__scroll">
                  <div ref={stage} className="road-page__stage">
                    <div className="road-page__ahead" style={{ background: look.ahead }}>
                      <p className="road-page__rest">the rest isn’t written yet ♡</p>
                      <ol reversed>
                        {[...ahead].reverse().map((m, j) => {
                          const i = soonest - j;
                          return <Soon key={m.id ?? m.day} m={m} i={i} day={day} built={builtOf(list, m, day)} before={i === soonest ? sideAhead(i) : sideAhead(i + 1)} after={sideAhead(i - 1)} look={look} season={groundOf(place, Date.parse(`${m.date}T12:00:00Z`))} last={i === soonest} />;
                        })}
                      </ol>
                    </div>
                    <div ref={band} className="road-page__today" data-row="" aria-label={`today, day ${number(day)}`}>
                      <WalkScene kinds={kinds} here={here} words={`day ${number(day)}`} glad={reached.length > 0} on={shown.on} after={cardScene}>
                        <Together day={day} since={since} today={today} />
                      </WalkScene>
                      <span className="road-page__under" style={{ background: look.ground(rows[0].season, 0) }} />
                      <svg className="road-page__on" viewBox="0 0 390 253" data-chrome="" aria-hidden="true" focusable="false">
                        <path d="M299 0C330 14 357 46 366 84S378 128 398 141" fill="none" stroke={look.night ? "#ffd3da" : "#c32344"} strokeWidth="3" strokeLinecap="round" strokeDasharray=".1 8" />
                      </svg>
                    </div>
                    <ol ref={behind} className="road-page__behind" reversed>
                      {rows.map((row, i) => {
                        const key = row.fold ? `fold${row.fold}` : String(row.id ?? row.day);
                        const first = i === rows.length - 1;
                        return first ? (
                          <DayOne key="first" id={id} row={row} i={i} before={i ? side(i - 1) : WIDE / 2} beforeH={i ? rows[i - 1].h : 60} look={look} story={story} onStory={() => setTelling(true)} />
                        ) : (
                          <Hill key={key} name={key} id={id} row={row} i={i} x={side(i)} before={side(i - 1)} after={side(i + 1)} beforeH={i ? rows[i - 1].h : 60} afterH={i === rows.length - 2 ? 156 : rows[i + 1].h} look={look} day={day} drawn={near.has(key) || i < 4} onOpen={setDraft} onPicture={onPicture} onUnfold={unfold} />
                        );
                      })}
                    </ol>
                    <Wins wins={wins} onAdd={add} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <header ref={bar} className="road-page__bar" data-chrome="">
        <button type="button" onClick={close} aria-label="close">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <h2>our road</h2>
        <button type="button" onClick={add} aria-label="add a day of your own">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </header>
      <button type="button" className="road-page__back" data-on={(open && ready && away) || undefined} data-way={away ?? "up"} inert={!away} onClick={toToday}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500" /></svg>
        back to today
      </button>
      <OwnDay draft={draft} since={since} onClose={() => setDraft(null)} />
      <StorySheet open={telling} onClose={() => setTelling(false)} together={{ since, story }} />
    </div>,
    document.body,
  );
}

export default function ThreadSheet(props) {
  const wants = Boolean(props.open && props.since && props.since <= phoneDay());
  const [here, setHere] = useState(wants);
  if (wants && !here) setHere(true);
  const gone = useCallback(() => setHere(false), []);
  // (The day may be taken away while the road is open: it closes with the one it had.)
  const since = useRef(null);
  if (wants) since.current = props.since;
  return here && since.current ? <Road {...props} since={since.current} open={wants} gone={gone} /> : null;
}
