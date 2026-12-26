// Their whole journey (round 2), opened from the days card: a map that winds from what comes next down to day
// one, through the seasons those days really had. Every small victory is a bead on the path, every big one
// a charm; between them stand the things of the season and the photos they kept around then. Either of them
// can add a day of their own. Under it, the little victories: things they did, not days that passed.
import { useEffect, useMemo, useState } from "react";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import Sheet from "../../chat/theme/Sheet.jsx";
import { phoneDay } from "../../../lib/days.js";
import { useMediaUrl } from "../../../lib/chatMedia.js";
import { TITLE_MAX, milestoneBody, useSaveMilestone } from "../../../lib/milestones.js";
import { haptic } from "../../../lib/native.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { localDay } from "../../../../shared/time.js";
import { picturesOf, sortOf, useMemories } from "../../chat/memories/useMemories.js";
import { Bead, Charm, CHARM_KEYS, VICTORY } from "./charms.jsx";
import { Critter } from "./critters.jsx";
import { inDays, nice } from "./DaysCard.jsx";
import { Ground, Home, Pine, Tree } from "./land.jsx";
import { dayOfDate, howLong, milestones, victories, withOwn } from "./milestones.js";
import { placeOf, seasonOf } from "./sky.js";

const number = (n) => n.toLocaleString("en-GB");
const W = 390;
const FULL = { weekday: "short", day: "numeric", month: "long", year: "numeric" };

/** Rows from the top (furthest ahead) down to day one, each with its place on the winding path. */
function layOut(rows) {
  let y = 96;
  return rows.map((row, i) => {
    if (i && rows[i - 1].title !== row.title) y += 34; // room for the season's name
    const at = { ...row, x: W / 2 + Math.sin(i * 1.05 + 0.5) * 92, y };
    y += row.now ? 132 : row.big ? 112 : 84;
    return at;
  });
}
const curve = (points) => points.reduce((d, p, i) => (i ? `${d}C${points[i - 1].x} ${(points[i - 1].y + p.y) / 2} ${p.x} ${(points[i - 1].y + p.y) / 2} ${p.x} ${p.y}` : `M${p.x} ${p.y}`), "");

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
      deleteLabel="Take it off the journey"
    >
      <EditField label="what happened" hint={date && date < since ? "that’s before your day one" : "our first trip, the day we moved in, when we got the cat"}>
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

/** A photo kept around then, pinned beside the path. */
function Snap({ item, count, onOpen, words }) {
  const src = useMediaUrl(item.type === "video" ? item.poster : item);
  return (
    <button type="button" className="journey__snap" onClick={onOpen} aria-label={`${count === 1 ? "a picture" : `${count} pictures`} you kept around ${words}`}>
      <span>{src && <img src={src} alt="" loading="lazy" draggable={false} />}</span>
      {count > 1 && <b>{count}</b>}
    </button>
  );
}

/** What stands beside a stop on its free side: the season's own things, always the same for the same day. */
function Beside({ season, day, side }) {
  const pick = (day * 7 + 3) % 4;
  return (
    <svg className="journey__beside" width="84" height="70" viewBox="-42 -60 84 70" aria-hidden="true">
      {pick === 0 && (
        <>
          <Tree season={season} x={side * 6} s={1.25} i={day % 4} />
          <g transform={`translate(${-side * 22} 4)`}>
            <Ground season={season} i={2} />
          </g>
        </>
      )}
      {pick === 1 && (
        <>
          <Pine season={season} x={-9} s={1.15} i={day % 3} />
          <Pine season={season} x={15} y={3} s={0.85} i={(day + 1) % 3} />
        </>
      )}
      {pick === 2 && (
        <g transform="scale(1.6)">
          <Ground season={season} i={day % 4} />
        </g>
      )}
      {pick === 3 && (
        <>
          <Home s={0.92} lit={season === "winter" ? 1 : 0} season={season} roof={day % 2 ? "#d6304f" : "#8f78c9"} x={-side * 4} />
          <Tree season={season} x={side * 26} y={3} s={0.7} i={1} />
        </>
      )}
    </svg>
  );
}

/** One stop on the path, with what stands beside it. */
function Stop({ m, before, day, kinds, story, i, onEdit, onPicture }) {
  const left = m.x > W / 2;
  const picture = m.kept[0];
  const props = { className: "journey__stop", "data-big": m.big || m.now || undefined, "data-ahead": m.day > day || undefined, "data-now": m.now || undefined, "data-words": left ? "left" : "right" };
  const inner = (
    <>
      <span className="journey__mark">
        {m.now ? (
          <span className="journey__pair">
            <Critter name={kinds[0]} size={54} mood="happy" />
            <Critter name={kinds[1]} size={54} mood="happy" />
          </span>
        ) : m.big ? (
          <Charm name={m.charm} size={56} ghost={m.day > day} />
        ) : (
          <Bead name={m.bead} size={26} ghost={m.day > day} />
        )}
      </span>
      <span className="journey__words">
        <b>{m.now ? "you’re here" : m.label}</b>
        <span>{m.now ? `day ${number(m.day)}` : m.day > day ? inDays(m.day - day) : nice(m.date, FULL)}</span>
        {m.day === 1 && !m.own && !m.now && story && <q>{story}</q>}
      </span>
    </>
  );
  return (
    <li style={{ left: m.x, top: m.y, "--i": Math.min(i, 8) }}>
      {before?.title !== m.title && (
        // The season one walks into here, scrolling back in time: on the side the path leaves free.
        <span className="journey__season" style={{ left: ((before ? (before.x + m.x) / 2 : m.x) > W / 2 ? 74 : W - 74) - m.x, top: before ? (before.y - m.y) / 2 + 4 : -62 }}>
          {m.title}
        </span>
      )}
      {(picture || !m.now) && (
        <span className="journey__free" data-side={left ? "right" : "left"}>
          {picture ? <Snap item={picturesOf(picture.memory)[0]} count={m.kept.length} words={m.now ? "now" : nice(m.date)} onOpen={(event) => onPicture(picture.memory, event.currentTarget)} /> : <Beside season={m.season} day={m.day} side={left ? 1 : -1} />}
        </span>
      )}
      {onEdit ? (
        <button type="button" {...props} onClick={onEdit} aria-label={`${m.label}, ${nice(m.date)}. change it`}>
          {inner}
        </button>
      ) : (
        <span {...props}>{inner}</span>
      )}
    </li>
  );
}

export default function ThreadSheet({ open, since, own, story, numbers, kinds, onClose, onStory, onPicture }) {
  const today = phoneDay();
  const day = since ? dayOfDate(since, today) : 1;
  const [draft, setDraft] = useState(null);
  const memories = useMemories();
  const rows = useMemo(() => {
    if (!since) return [];
    const place = placeOf(phoneZone());
    const list = withOwn(milestones(since, day + 1100), since, own);
    const ahead = list.filter((m) => m.day > day);
    const near = ahead.slice(0, 2);
    const big = ahead.find((m) => m.big);
    if (big && !near.includes(big)) near.push(big);
    const all = [...near.sort((a, b) => b.day - a.day), { now: true, day, date: today }, ...list.filter((m) => m.day <= day).reverse()];
    // The pictures they kept from a stop up to the one after it (the row above).
    const pictures = (memories.data?.pages.flatMap((page) => page.items) ?? [])
      .filter((memory) => ["photo", "video"].includes(sortOf(memory)))
      .map((memory) => ({ memory, on: localDay(new Date(memory.snapshot.at ?? memory.createdAt), phoneZone()) }));
    let until = "9999";
    return layOut(
      all.map((row) => {
        const season = seasonOf(place, Date.parse(`${row.date}T12:00:00Z`));
        const kept = row.day > day ? [] : pictures.filter(({ on }) => on >= row.date && on < until);
        if (row.day <= day) until = row.date;
        // A winter keeps the year it began in, on both halves of the world's calendar.
        const year = Number(row.date.slice(0, 4)) - (season === (place.lat < 0 ? "summer" : "winter") && Number(row.date.slice(5, 7)) < 4 ? 1 : 0);
        return { ...row, season, title: `${season} ${year}`, kept };
      }),
    );
  }, [since, day, own, today, memories.data]);
  const wins = victories(numbers);
  if (!open || !since) return null;
  const knot = rows.findIndex((r) => r.now);
  const height = (rows.at(-1)?.y ?? 0) + 96;
  // One long ground whose colour follows the seasons.
  const ground = rows.map((r) => `var(--land-${r.season}) ${((r.y / height) * 100).toFixed(2)}%`).join(", ");
  return (
    <>
      <Sheet title="your journey" onClose={onClose} className="thread-sheet">
        <p className="thread__intro">
          <b>{number(day)} days.</b> {howLong(since, today)}, and still walking.
        </p>
        <div className="journey" style={{ height, "--ground": `linear-gradient(${ground})` }}>
          <div className="journey__map" style={{ width: W, height }}>
            <svg className="journey__path" width={W} height={height} viewBox={`0 0 ${W} ${height}`} aria-hidden="true">
              <path d={curve(rows)} className="journey__road" />
              <path d={curve(rows.slice(0, knot + 1))} className="days__ahead" />
              <path d={curve(rows.slice(knot))} className="journey__done" pathLength="1" />
            </svg>
            <ol>
              {rows.map((m, i) => (
                <Stop key={`${m.now ? "now" : m.day}-${m.id ?? m.label ?? ""}`} m={m} before={rows[i - 1]} day={day} kinds={kinds} story={story} i={i} onEdit={m.own ? () => setDraft(m) : m.day === 1 && !m.now ? onStory : null} onPicture={onPicture} />
              ))}
            </ol>
          </div>
        </div>
        <button type="button" className="thread__add" onClick={() => setDraft({})}>
          <Charm name="star" size={30} ghost /> add a day of your own
        </button>
        <h3 className="wins__title">little victories</h3>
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
      </Sheet>
      <OwnDay draft={draft} since={since} onClose={() => setDraft(null)} />
    </>
  );
}
