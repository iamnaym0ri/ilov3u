// What of our memories to see (round 7): one small button beside the tabs opens a sheet, and every choice in it works at
// once, on the list behind it. What's on stands over the list as small chips; a tap takes one away. Kept while the app is
// open, never saved: a filter somebody forgot must not hide things tomorrow.
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import Sheet from "../../chat/theme/Sheet.jsx";
import { NO_FILTER, filterOn, monthWords } from "../../chat/memories/shelf.js";
import { Seg } from "../../mail/soft.jsx";

/** The words for one choice that's on. */
function wordsFor(key, filter, { them, today }) {
  if (key === "order") return "oldest first";
  if (key === "from") return filter.from === "me" ? "from you" : `from ${them}`;
  if (key === "by") return filter.by === "me" ? "kept by you" : `kept by ${them}`;
  if (key === "bundles") return "only bundles";
  return { week: "this week", month: "this month" }[filter.when] ?? monthWords(filter.when, today);
}

export function FilterButton({ filter, onOpen }) {
  const on = filterOn(filter).length;
  return (
    <button type="button" className="mm-filter" data-on={on > 0 || undefined} aria-haspopup="dialog" aria-label={on ? `filter, ${on} on` : "filter"} onClick={onOpen}>
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7.500h8.500M17.500 7.500H20M4 16.500h2.500M11.500 16.500H20" />
        <circle cx="15" cy="7.500" r="2.500" />
        <circle cx="9" cy="16.500" r="2.500" />
      </svg>
      {on > 0 && <i aria-hidden="true">{on}</i>}
    </button>
  );
}

export function FilterChips({ filter, them, today, onChange }) {
  const on = filterOn(filter);
  if (!on.length) return null;
  return (
    <div className="mm-chips" role="group" aria-label="the filter that’s on">
      {on.map((key) => (
        <button key={key} type="button" aria-label={`${wordsFor(key, filter, { them, today })}, take this away`} onClick={() => (haptic("light"), onChange({ [key]: NO_FILTER[key] }))}>
          {wordsFor(key, filter, { them, today })}
          <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" aria-hidden="true">
            <path d="m1.200 1.200 6.600 6.600M7.800 1.200 1.200 7.800" />
          </svg>
        </button>
      ))}
    </div>
  );
}

/** A choice that stands half over the edge comes in. */
const comeIn = ({ currentTarget: button }) => {
  const strip = button.parentElement;
  strip.scrollTo({ left: button.offsetLeft - strip.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2, behavior: still() ? "instant" : "smooth" });
};

const Part = ({ title, children }) => (
  <section className="mm-part">
    <h3>{title}</h3>
    {children}
  </section>
);

/** `kinds`: [{ key, short, icon, count }], `kind`: the tab that's on; `months`: those that have something. */
export function FilterSheet({ filter, kinds, kind, months, them, today, count, onChange, onKind, onClose }) {
  const set = (change) => (haptic("light"), onChange(change));
  const whens = [["any", "any time"], ["week", "this week"], ["month", "this month"], ...months.filter((month) => month !== today.slice(0, 7)).map((month) => [month, monthWords(month, today)])];
  const on = filterOn(filter).length > 0;
  return (
    <Sheet
      title={
        <>
          what to see <small aria-live="polite">{count === 0 ? "nothing like that yet" : count === 1 ? "one memory" : `${count} memories`}</small>
          {on && (
            <button type="button" onClick={() => set(NO_FILTER)} aria-label="clear the filter">
              clear
            </button>
          )}
        </>
      }
      onClose={onClose}
      className="mm-sheet"
    >
      <div className="mm-kinds" style={{ "--of": kinds.length }} role="radiogroup" aria-label="what kind">
        {kinds.map((one) => (
          <button key={one.key} type="button" role="radio" aria-checked={one.key === kind} aria-label={`${one.label}, ${one.count}`} onClick={() => one.key !== kind && (haptic("light"), onKind(one.key))}>
            <span>{one.icon}</span>
            {one.short}
          </button>
        ))}
      </div>
      <Part title="in order">
        <Seg className="mail-tabs--tall" label="in order" value={filter.order} options={[["new", "newest first"], ["old", "oldest first"]]} onChange={(order) => set({ order })} />
      </Part>
      <Part title="from">
        <Seg className="mail-tabs--tall" label="who it’s from" value={filter.from} options={[["both", "both"], ["me", "you"], ["them", them]]} onChange={(from) => set({ from })} />
      </Part>
      <Part title="kept by">
        <Seg className="mail-tabs--tall" label="who kept it" value={filter.by} options={[["both", "either"], ["me", "you"], ["them", them]]} onChange={(by) => set({ by })} />
      </Part>
      <Part title="when">
        <div className="mm-whens" role="radiogroup" aria-label="when it was">
          {whens.map(([key, words]) => (
            <button key={key} type="button" role="radio" aria-checked={filter.when === key} onClick={(event) => (comeIn(event), filter.when !== key && set({ when: key }))}>
              {words}
            </button>
          ))}
        </div>
      </Part>
      <button type="button" className="mm-switch" role="switch" aria-checked={filter.bundles} onClick={() => set({ bundles: !filter.bundles })}>
        <span>
          <b>only bundles</b>
          <small>pictures that were sent together</small>
        </span>
        <i aria-hidden="true" />
      </button>
    </Sheet>
  );
}
