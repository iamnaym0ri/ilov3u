// The couple's own emoji (request 409), in the keyboard's place (Dock.jsx): what they love, what was used lately, the
// ones they made and the ones their person did. A tap puts one at the caret. A finger resting on one shows it big, and
// slides on to the next; let go, and it can be loved, renamed, moved or deleted (EmojiCard.jsx). With a word in the
// search only the found ones are left.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { emojiAllowed, emojiLimit } from "../../../../shared/emoji.js";
import { LIMITS_ON } from "../../../../shared/limits.js";
import { useNames } from "../../../lib/account.js";
import { haptic } from "../../../lib/native.js";
import { PlusMark, plusSaid, usePlusGate } from "../../plus/gate.jsx";
import { usePaid } from "../../plus/usePlus.js";
import { ChatIcon } from "../parts.jsx";
import EmojiCard from "./EmojiCard.jsx";
import { Layer, useOurs } from "./EmojiText.jsx";
import { inOrder, setLoved, setOrder, useKept } from "./keep.js";
import "./list.css";

const REST_MS = 260;
const GO = "cubic-bezier(.22, 1, .36, 1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const Tile = memo(function Tile({ emoji, group, coming, i }) {
  return (
    <button type="button" className="otile" data-id={emoji.id} data-spot={`${group}:${emoji.id}`} data-coming={coming || undefined} aria-label={`:${emoji.name}:`} style={{ "--i": i % 5 }}>
      <img src={emoji.url} alt="" draggable="false" decoding="async" />
    </button>
  );
});

/** Two stickers on their sheet, a thread between them: the first time, or after the last was deleted. */
const Nothing = ({ sheet }) => (
  <svg className="onone__art" viewBox="0 0 180 104" width="180" height="104" aria-hidden="true">
    <g ref={sheet}>
    <path className="onone__sheet" d="M22 20c0-6 4-10 10-10h116c6 0 10 4 10 10v64c0 6-4 10-10 10H32c-6 0-10-4-10-10Z" />
    <path className="onone__curl" d="M158 66v18c0 6-4 10-10 10h-20c12-2 26-12 30-28Z" />
    <path className="onone__thread" d="M72 60c10 12 26 12 36-2" />
    <g className="onone__a">
      <path className="onone__edge" d="M40 48c0-16 8-22 18-22s20 6 20 22-8 24-20 24-18-8-18-24Z" />
      <path className="onone__one" d="M45 48c0-12 6-17 13.5-17s14.5 5 14.5 17-6 19-14.5 19S45 60 45 48Z" />
      <path className="onone__face" d="M53 47v2M64 47v2M56 54q3 3 5.5 0" />
    </g>
    <g className="onone__b">
      <path className="onone__edge" d="M122 74c-16-9-23-18-21-29 2-10 14-13 21-5 7-8 19-5 21 5 2 11-5 20-21 29Z" />
      <path className="onone__two" d="M122 67c-11-7-17-13-15.5-21 1.5-7 10.5-8 15.5 0 5-8 14-7 15.5 0 1.5 8-4.5 14-15.5 21Z" />
      <path className="onone__shine" d="M111.5 48c.5-2.5 2-3.7 4-4" />
    </g>
    </g>
  </svg>
);

/** From where each tile was to where it is now: one that's gone leaves no gap, one that moved glides. */
function useGliding(grid, key) {
  const was = useRef(new Map());
  const quiet = useRef(false); // they already stand where they're about to be written down
  useLayoutEffect(() => {
    const now = new Map();
    for (const node of grid.current?.querySelectorAll(".otile, .olist__title") ?? []) now.set(node.dataset.spot, [node.offsetLeft, node.offsetTop, node]);
    const before = was.current;
    was.current = now;
    const rest = quiet.current;
    quiet.current = false;
    if (!before.size || before.key !== key || rest || still()) return void (now.key = key);
    now.key = key;
    let moved = 0;
    for (const [spot, [x, y, node]] of now) {
      const old = before.get(spot);
      if (old && (old[0] !== x || old[1] !== y) && moved++ < 40) node.animate([{ transform: `translate3d(${old[0] - x}px, ${old[1] - y}px, 0)` }, { transform: "none" }], { duration: 280, easing: GO });
      else if (!old && node.dataset.coming === undefined) node.animate([{ transform: "scale(.5)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: GO });
    }
  });
  return quiet;
}

/**
 * `onPick(emoji)`; `onMake(paper)`: the little paper it's made on, for the way there; `used`: ids, last used first, as
 * they were when the list opened; `coming`: the id of a new one still on its way; `dockTop()`: the list's top on the screen.
 */
export default function OursSheet({ onPick, onMake, used, coming, searching, dockTop }) {
  const ours = useOurs();
  const kept = useKept();
  const names = useNames();
  const paid = usePaid();
  const gate = usePlusGate();
  const [query, setQuery] = useState("");
  const [near, setNear] = useState(null); // { id, spot, look }
  const [moving, setMoving] = useState(null); // the group being put in order
  const [hint, setHint] = useState("");
  const scroller = useRef(null);
  const search = useRef(null);
  const paper = useRef(null);
  const sheet = useRef(null);

  const word = query.trim().toLowerCase().replace(/^:|:$/g, "").replace(/\s+/g, "_");
  const groups = useMemo(() => {
    const all = inOrder(ours.list, kept.order);
    if (word) return [{ key: "found", title: "", list: [...all.filter((e) => e.name.startsWith(word)), ...all.filter((e) => !e.name.startsWith(word) && e.name.includes(word))] }];
    const pick = (ids) => ids.map((id) => ours.byId.get(id)).filter(Boolean);
    const loved = pick(kept.loved);
    const lately = pick(used).slice(0, 7);
    const more = ours.list.length > 7;
    return [
      { key: "loved", title: "favourites", list: loved, order: setLoved },
      { key: "used", title: "used lately", list: more ? lately : [] },
      { key: "mine", title: "made by you", list: all.filter((e) => e.mine), order: setOrder },
      { key: "theirs", title: `made by ${names.partner}`, list: all.filter((e) => !e.mine), order: setOrder },
    ].filter((group) => group.list.length);
  }, [ours, kept, used, word, names.partner]);
  const quiet = useGliding(scroller, word ? "found" : "all");

  // A new one lands where it can be seen.
  useLayoutEffect(() => {
    if (coming) scroller.current?.querySelector(`[data-spot="mine:${coming}"]`)?.scrollIntoView({ block: "nearest" });
  }, [coming]);
  useEffect(() => {
    if (!hint) return undefined;
    const gone = setTimeout(() => setHint(""), 3600);
    return () => clearTimeout(gone);
  }, [hint]);

  const room = emojiAllowed(ours.list.length, { on: LIMITS_ON, paid });
  function make() {
    if (!room && !gate.on) return setHint(`you two have ${emojiLimit({ on: LIMITS_ON, paid })}, the most there’s room for ♡`);
    if (!gate.may({ ok: room, reason: "emoji", name: "more than six of your own", kept: go })) return;
    go();
  }
  function go() {
    search.current?.blur();
    haptic("light");
    onMake(sheet.current ?? paper.current, word && !ours.byName.has(word) ? word : "");
  }

  // ---------- a finger on them ----------
  const latest = useRef({});
  latest.current = { groups, moving, near, lift };
  useEffect(() => {
    const box = scroller.current;
    if (!box) return undefined;
    let g = null;
    const tileAt = (x, y) => document.elementFromPoint(x, y)?.closest?.(".otile") ?? null;
    const press = (tile) => {
      g.tile?.removeAttribute("data-down");
      g.tile = tile;
      tile?.setAttribute("data-down", "");
    };
    const look = (tile) => {
      press(tile);
      if (tile) setNear({ id: tile.dataset.id, spot: tile.dataset.spot, look: true });
    };
    const down = (event) => {
      if (g || (event.pointerType === "mouse" && event.button !== 0)) return;
      const tile = event.target.closest?.(".otile");
      if (!tile) return;
      g = { id: event.pointerId, x: event.clientX, y: event.clientY, tile: null, mode: "tap" };
      if (latest.current.moving) {
        if (!tile.dataset.spot.startsWith(`${latest.current.moving}:`)) return void (g = null);
        g.mode = "move";
        g.drag = latest.current.lift(tile, event);
        box.setPointerCapture?.(event.pointerId);
        haptic("light");
        return;
      }
      press(tile);
      g.timer = setTimeout(() => {
        if (!g) return;
        g.mode = "look";
        haptic("medium");
        look(tile);
      }, REST_MS);
    };
    const move = (event) => {
      if (!g || event.pointerId !== g.id) return;
      if (g.mode === "move") return g.drag.to(event);
      if (g.mode === "look") {
        const tile = tileAt(event.clientX, event.clientY);
        if (tile && tile !== g.tile && box.contains(tile)) {
          haptic("light");
          look(tile);
        }
        return undefined;
      }
      if (Math.hypot(event.clientX - g.x, event.clientY - g.y) > 9) end();
      return undefined;
    };
    const end = () => {
      if (!g) return;
      clearTimeout(g.timer);
      g.tile?.removeAttribute("data-down");
      g = null;
    };
    const up = (event) => {
      if (!g || event.pointerId !== g.id) return;
      if (g.mode === "move") g.drag.drop();
      else if (g.mode === "look") {
        swallow = performance.now();
        setNear((now) => now && { ...now, look: false });
      }
      end();
    };
    const cancel = (event) => {
      if (!g || event.pointerId !== g.id) return;
      if (g.mode === "move") g.drag.drop();
      if (g.mode === "look") setNear(null);
      end();
    };
    let swallow = -1e9;
    const click = (event) => {
      if (performance.now() - swallow < 400) {
        event.stopPropagation();
        event.preventDefault();
      }
    };
    // Once it looks or moves, the finger is its own: iOS doesn't take it for a scroll.
    const touch = (event) => g && g.mode !== "tap" && event.cancelable && event.preventDefault();
    const menu = (event) => event.preventDefault();
    const all = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, contextmenu: menu };
    for (const [name, fn] of Object.entries(all)) box.addEventListener(name, fn);
    box.addEventListener("click", click, true);
    box.addEventListener("touchmove", touch, { passive: false });
    return () => {
      end();
      for (const [name, fn] of Object.entries(all)) box.removeEventListener(name, fn);
      box.removeEventListener("click", click, true);
      box.removeEventListener("touchmove", touch);
    };
  }, []);

  /** One in the hand: it follows the finger, the others make room, and it's put down where it's let go. */
  function lift(tile, event) {
    const box = scroller.current;
    const key = latest.current.moving;
    const group = latest.current.groups.find((one) => one.key === key);
    const tiles = [...box.querySelectorAll(`[data-spot^="${key}:"]`)];
    const spots = tiles.map((node) => [node.offsetLeft, node.offsetTop]);
    const from = tiles.indexOf(tile);
    const order = tiles.map((_, i) => i); // order[place] = which tile
    const start = { x: event.clientX, y: event.clientY + box.scrollTop };
    let at = { x: event.clientX, y: event.clientY };
    let place = from;
    let frame = 0;
    tile.setAttribute("data-held", "");
    const show = () => {
      const x = at.x - start.x;
      const y = at.y + box.scrollTop - start.y;
      tile.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.18)`;
      const middle = [spots[from][0] + x, spots[from][1] + y];
      let best = place;
      let least = Infinity;
      spots.forEach(([sx, sy], i) => {
        const far = Math.hypot(sx - middle[0], (sy - middle[1]) * 1.2);
        if (far < least) [least, best] = [far, i];
      });
      if (best === place) return;
      place = best;
      haptic("light");
      order.splice(order.indexOf(from), 1);
      order.splice(place, 0, from);
      order.forEach((which, i) => which !== from && (tiles[which].style.transform = i === which ? "" : `translate3d(${spots[i][0] - spots[which][0]}px, ${spots[i][1] - spots[which][1]}px, 0)`));
    };
    // Held at the edge, the list goes on under it.
    const edge = () => {
      const view = box.getBoundingClientRect();
      const bottom = Math.min(view.bottom, window.innerHeight) - 70;
      const by = at.y < view.top + 36 ? -6 : at.y > bottom ? 6 : 0;
      if (by) {
        box.scrollTop += by;
        show();
      }
      frame = requestAnimationFrame(edge);
    };
    frame = requestAnimationFrame(edge);
    return {
      to: (next) => {
        at = { x: next.clientX, y: next.clientY };
        show();
      },
      drop: () => {
        cancelAnimationFrame(frame);
        const [x, y] = [spots[place][0] - spots[from][0], spots[place][1] - spots[from][1]];
        tile.removeAttribute("data-held");
        tile.setAttribute("data-landing", "");
        tile.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        setTimeout(() => {
          // In their new order each is where it already stands: nothing moves as the list is written down.
          for (const node of tiles) {
            node.style.transition = "none";
            node.style.transform = "";
            node.removeAttribute("data-landing");
          }
          requestAnimationFrame(() => requestAnimationFrame(() => tiles.forEach((node) => (node.style.transition = ""))));
          if (place === from) return;
          quiet.current = true;
          const ids = order.map((which) => tiles[which].dataset.id);
          if (key === "loved") group.order([...ids, ...kept.loved.filter((id) => !ids.includes(id))]);
          else {
            const all = inOrder(ours.list, kept.order).map((e) => e.id);
            group.order([...ids, ...all.filter((id) => !ids.includes(id))]);
          }
        }, still() ? 0 : 200);
      },
    };
  }

  const pick = useCallback(
    (event) => {
      const tile = event.target.closest(".otile");
      if (!tile || latest.current.moving) return;
      const emoji = ours.byId.get(tile.dataset.id);
      if (!emoji) return;
      if (!still()) tile.firstElementChild.animate([{ transform: "scale(.82)" }, { transform: "scale(1.14)", offset: 0.5 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      onPick(emoji);
    },
    [ours, onPick],
  );

  const emoji = near && ours.byId.get(near.id);
  const empty = !ours.loading && ours.list.length === 0;
  return (
    <div className="sheet olist" data-moving={moving ?? undefined}>
      <div className="olist__bar" hidden={empty}>
        <label className="olist__search">
          <ChatIcon name="search" size={17} stroke={2} />
          <input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="find one" aria-label="find one by its name" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search" onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
          {(query || searching) && (
            <button type="button" aria-label="close the search" onPointerDown={(event) => event.preventDefault()} onClick={() => (setQuery(""), search.current?.blur())}>
              <ChatIcon name="close" size={13} stroke={2.4} />
            </button>
          )}
        </label>
        <button type="button" className="olist__make" onClick={make}>
          <span ref={paper} className="olist__paper" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          make one
          {gate.marks(room) && <><PlusMark /><span className="sr-only">{plusSaid(true)}</span></>}
        </button>
        <div className="olist__done" aria-hidden={!moving} inert={!moving}>
          <span>put them where you like</span>
          <button type="button" onClick={() => (haptic("light"), setMoving(null))}>
            done
          </button>
        </div>
      </div>
      <div ref={scroller} className="olist__all" onClick={pick}>
        {hint && <p className="olist__hint" role="status">{hint}</p>}
        {empty && !word ? (
          <div className="onone">
            <Nothing sheet={sheet} />
            <p>a whole little language, and only you two speak it</p>
            <button type="button" onClick={make}>
              make your first one
            </button>
          </div>
        ) : word && !groups.length ? (
          <div className="onone onone--word">
            <p>nothing called “{word}” yet</p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="olist__group" data-group={group.key} data-aside={(moving && moving !== group.key) || undefined} aria-label={group.title || "found"}>
              {group.title && <h3 className="olist__title" data-spot={`title:${group.key}`}>{group.title}</h3>}
              <div className="olist__grid">
                {group.list.map((one, i) => (
                  <Tile key={one.id} emoji={one} group={group.key} i={i} coming={coming === one.id && group.key === "mine"} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
      {emoji && (
        <Layer>
          <EmojiCard
            emoji={emoji}
            from={scroller.current?.querySelector(`[data-spot="${CSS.escape(near.spot)}"]`)}
            above={dockTop()}
            look={near.look}
            onMove={() => setMoving(near.spot.split(":")[0] === "used" || near.spot.split(":")[0] === "found" ? (emoji.mine ? "mine" : "theirs") : near.spot.split(":")[0])}
            onGone={() => setNear(null)}
            onClose={() => setNear(null)}
          />
        </Layer>
      )}
    </div>
  );
}
