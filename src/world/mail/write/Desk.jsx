import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { reducedMotion } from "../flight.js";
import { Sticker, stickerName } from "../stickers/Sticker.jsx";
import { STICKERS_MAX, STICKER_SIZE } from "../../../../shared/letters.js";
import { PlusMark, plusSaid } from "../../plus/gate.jsx";
import "./write.css";

// The writing desk, the same for a letter and a little note: the real paper on top, a calm row of tools under it, and
// under that what the chosen tool offers. The offers lie exactly where the iPhone's keyboard comes (--keys): it covers
// them while they write and leaves them as they were, so the two trade places without anything else moving, and
// nothing ever covers the words. (`data-rides-keyboard`: lib/keyboardSlide.js has nothing to slide here.)

/** Keeps the line being written in sight: its words lie under the field too (Page.jsx Grow), so they say where. */
function useCaret(stage) {
  useEffect(() => {
    const node = stage.current;
    if (!node) return undefined;
    let frame = 0;
    const look = () => {
      const field = document.activeElement;
      if (!node.contains(field) || !field.matches("textarea, input")) return;
      const words = field.nextElementSibling?.firstChild;
      let box = field.getBoundingClientRect();
      if (words?.nodeType === 3 && field.value) {
        const range = document.createRange();
        const at = Math.min(words.length, field.selectionEnd ?? words.length);
        range.setStart(words, at);
        range.setEnd(words, at);
        const line = [...range.getClientRects()].at(-1);
        if (line) box = line;
      } else box = { top: box.top, bottom: box.top + 36 };
      const view = node.getBoundingClientRect();
      const over = box.bottom + 22 - view.bottom;
      const under = view.top + 14 - box.top;
      if (over > 0) node.scrollTop += over;
      else if (under > 0) node.scrollTop -= under;
    };
    const soon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(look);
    };
    const late = () => {
      soon();
      setTimeout(look, 320); // the keyboard has come
    };
    node.addEventListener("input", soon);
    node.addEventListener("focusin", late);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("input", soon);
      node.removeEventListener("focusin", late);
    };
  }, [stage]);
}

/**
 * `tools`: [[key, name, icon], …]; `tool`: the chosen one; `tray`: what it offers. `children`: the page being written.
 * `flying`: the stickers on their way from the tray to the paper (StickerTray, useStickers).
 */
export default function Desk({ kind, tools, tool, onTool, tray, stage, flying, onBlank, children }) {
  useCaret(stage);
  const at = tools.findIndex(([key]) => key === tool);
  // The tray's contents come in from the side their tool lies on.
  const was = useRef(at);
  const from = at === was.current ? 0 : at > was.current ? 1 : -1;
  useEffect(() => {
    was.current = at;
  }, [at]);
  return (
    <div className="mail-desk" data-kind={kind} data-rides-keyboard="" data-sheet-no-drag="">
      <div ref={stage} className="mail-desk__stage" onPointerDown={(event) => !event.target.closest(".mail-stick") && onBlank?.()}>
        <div className="mail-desk__paper">{children}</div>
      </div>
      <div className="mail-desk__tools" role="radiogroup" aria-label="how it looks" style={{ "--n": tools.length, "--at": at }}>
        <span className="mail-desk__mark" aria-hidden="true" />
        {tools.map(([key, name, icon]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={tool === key}
            className="mail-desk__tool"
            onClick={() => {
              // The keyboard goes down, and there it is.
              document.activeElement?.matches?.("input, textarea") && document.activeElement.blur();
              haptic("selection");
              if (tool !== key) onTool(key);
            }}
          >
            <span className="mail-desk__icon" aria-hidden="true">
              {icon}
            </span>
            <span className="mail-desk__name">{name}</span>
          </button>
        ))}
      </div>
      <div className="mail-desk__tray">
        <div key={tool} className="mail-desk__offer" style={{ "--from": from }}>
          {tray}
        </div>
      </div>
      {flying.map((one) => (
        <Flying key={one.id} {...one} />
      ))}
    </div>
  );
}

// ---------- the offers: a sheet of drawn things that slides sideways, one ring that travels to the chosen one ----------

export function TrayGrid({ label, options, value, onChange, rows = 2, kind }) {
  const box = useRef(null);
  const at = options.findIndex(({ key }) => key === value);
  const settled = useRef(false);
  // The ones in sight are drawn at once, the others when the tray has come: it opens under the finger, not after it.
  const [all, setAll] = useState(options.length <= 10);
  useEffect(() => {
    if (all) return undefined;
    const timer = setTimeout(() => startTransition(() => setAll(true)), 460);
    return () => clearTimeout(timer);
  }, [all]);
  const near = Math.max(0, at);
  const centre = useCallback((smooth) => {
    const node = box.current;
    const chosen = node?.querySelector('[aria-checked="true"]');
    if (!chosen) return;
    node.scrollTo({ left: chosen.offsetLeft - (node.clientWidth - chosen.offsetWidth) / 2, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
  }, []);
  // Opened on a choice further along: it's in view from the start.
  useLayoutEffect(() => {
    centre(settled.current);
    settled.current = true;
  }, [value, centre]);
  return (
    <div ref={box} className="mail-offers" data-kind={kind} role="radiogroup" aria-label={label} style={{ "--rows": rows, "--col": Math.floor(Math.max(0, at) / rows), "--row": Math.max(0, at) % rows }}>
      <span className="mail-offers__ring" aria-hidden="true" data-none={at < 0 || undefined} />
      {options.map(({ key, label: name, art, mark }, i) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={`${name}${plusSaid(mark)}`}
          className="mail-offer"
          onClick={() => {
            if (value === key) return;
            haptic("selection");
            onChange(key);
          }}
        >
          <span className="mail-offer__art" aria-hidden="true">
            {all || Math.abs(i - near) < rows * 4 ? art : null}
          </span>
          <span className="mail-offer__name" aria-hidden="true">
            {name}
          </span>
          {mark && <PlusMark />}
        </button>
      ))}
    </div>
  );
}

// ---------- stickers: out of the tray, onto the paper ----------

/** A sticker on its way from the tray to its place (over everything, so nothing cuts it off). */
function Flying({ name, from, to, onDone }) {
  const node = useRef(null);
  useLayoutEffect(() => {
    const el = node.current;
    if (reducedMotion() || !el.animate) {
      onDone();
      return undefined;
    }
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const k = from.width / to.width;
    const run = el.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${k}) rotate(${from.turn ?? 0}deg)`, easing: "cubic-bezier(.4, 0, .2, 1)" },
        { transform: `translate3d(${dx * 0.2}px, ${dy * 0.2 - 22}px, 0) scale(${1.16}) rotate(${to.turn * 0.4 - 5}deg)`, offset: 0.62, easing: "cubic-bezier(.5, 0, .7, 1)" },
        { transform: `translate3d(0, 0, 0) scale(.95) rotate(${to.turn}deg)`, offset: 0.86, easing: "ease-out" },
        { transform: `translate3d(0, 0, 0) scale(1) rotate(${to.turn}deg)` },
      ],
      { duration: Math.min(460, 240 + Math.hypot(dx, dy) * 0.45), fill: "both" },
    );
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      onDone();
    };
    run.finished.then(end, () => {});
    const safety = setTimeout(end, 900);
    return () => {
      over = true;
      clearTimeout(safety);
      run.cancel();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const desk = node.current?.offsetParent?.getBoundingClientRect() ?? to.desk;
  return (
    <span ref={node} className="mail-flying" aria-hidden="true" style={{ left: to.left - desk.left, top: to.top - desk.top, width: to.width, height: to.width }}>
      <Sticker name={name} />
    </span>
  );
}

let made = 0;
export const withIds = (stickers = []) => stickers.map((s) => ({ ...s, id: `s${(made += 1)}` }));
export const withoutIds = (stickers = []) => stickers.map(({ id: _, ...s }) => s);

/** Where the next one lands when it's only tapped: near the paper's edges, off the words, never two on one spot. */
const LANDS = [[0.84, 0.72, 8], [0.16, 0.8, -9], [0.82, 0.3, -6], [0.5, 0.86, 5], [0.17, 0.34, 7], [0.66, 0.6, -8], [0.34, 0.64, 9], [0.88, 0.5, 4], [0.12, 0.56, -5], [0.58, 0.28, 6], [0.4, 0.42, -7], [0.72, 0.84, 10]];

/**
 * The stickers of a page being written. `list` and `setList` are the draft's own; `stage` is the desk's window on the
 * paper. Gives back what the page, the desk and the tray each need.
 */
export function useStickers({ list, setList, stage }) {
  const [chosen, setChosen] = useState(null);
  const [flying, setFlying] = useState([]);
  const latest = useRef(list);
  latest.current = list;
  const put = (next) => {
    latest.current = next;
    setList(next);
  };
  const page = () => stage.current?.querySelector(".page__sheet");

  /** Onto the paper. `from`: where on the screen it comes from; `at`: where it was dropped, else the next free spot. */
  const add = (name, from, at = null) => {
    const sheet = page()?.getBoundingClientRect();
    if (!sheet || latest.current.length >= STICKERS_MAX) return false;
    const view = stage.current.getBoundingClientRect();
    const [sx, sy, turn] = LANDS[latest.current.length % LANDS.length];
    const size = STICKER_SIZE.start;
    const top = Math.max(sheet.top, view.top);
    const bottom = Math.min(sheet.bottom, view.bottom);
    const x = at ? (at.x - sheet.left) / sheet.width : sx;
    const y = at ? (at.y - sheet.top) / sheet.width : (top + (bottom - top) * sy - sheet.top) / sheet.width;
    const tall = sheet.height / sheet.width;
    const one = { id: `s${(made += 1)}`, key: name, x: Math.min(0.98, Math.max(0.02, x)), y: Math.min(tall - 0.03, Math.max(0.03, y)), size, turn: at ? 0 : turn, coming: true };
    put([...latest.current, one]);
    const width = size * sheet.width;
    const desk = stage.current.parentElement.getBoundingClientRect();
    const land = () => {
      setFlying((all) => all.filter((f) => f.id !== one.id));
      put(latest.current.map((s) => (s.id === one.id ? { ...s, coming: undefined } : s)));
      setChosen(one.id);
      haptic("light");
    };
    const way = { id: one.id, name, from, to: { left: sheet.left + one.x * sheet.width - width / 2, top: sheet.top + one.y * sheet.width - width / 2, width, height: width, turn: one.turn, desk }, onDone: land };
    setFlying((all) => [...all, way]);
    return true;
  };
  const change = (id, patch) => put(latest.current.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const remove = (id) => {
    haptic("light");
    setChosen(null);
    put(latest.current.filter((s) => s.id !== id));
  };
  /** The one in the hand lies on top of the others. */
  const lift = (id) => {
    setChosen(id);
    if (latest.current.at(-1)?.id !== id) put([...latest.current.filter((s) => s.id !== id), latest.current.find((s) => s.id === id)]);
  };
  return { chosen, setChosen, flying, add, change, remove, lift, full: list.length >= STICKERS_MAX };
}

/** The tray of stickers: all of them in one strip, group after group without a hole between, their names over it. */
export function StickerTray({ groups, onAdd, full, count }) {
  const strip = useRef(null);
  const [group, setGroup] = useState(groups[0].key);
  const drag = useRef(null);
  const [held, setHeld] = useState(null);

  const sayWhere = () => {
    const node = strip.current;
    if (!node) return;
    const middle = node.scrollLeft + node.clientWidth * 0.35;
    let now = groups[0].key;
    for (const first of node.querySelectorAll("[data-group]")) if (first.offsetLeft <= middle) now = first.dataset.group;
    if (node.scrollLeft + node.clientWidth >= node.scrollWidth - 4) now = groups.at(-1).key;
    setGroup(now);
  };
  const go = (key) => {
    const part = strip.current?.querySelector(`[data-group="${key}"]`);
    haptic("selection");
    strip.current?.scrollTo({ left: part.offsetLeft - 16, behavior: reducedMotion() ? "auto" : "smooth" });
  };

  // Sideways it scrolls (the browser's own); up, it comes along with the finger.
  const down = (event, name) => {
    if (full || (event.pointerType === "mouse" && event.button !== 0)) return;
    const box = event.currentTarget.getBoundingClientRect();
    drag.current = { name, id: event.pointerId, x: event.clientX, y: event.clientY, box, out: false, node: event.currentTarget };
  };
  const move = (event) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const dx = event.clientX - d.x;
    const dy = event.clientY - d.y;
    if (!d.out) {
      if (dy > -9 || Math.abs(dx) > -dy) return;
      d.out = true;
      d.node.setPointerCapture?.(d.id);
      haptic("light");
      setHeld({ name: d.name, left: d.box.left, top: d.box.top, width: d.box.width, height: d.box.height });
    }
    d.at = { x: event.clientX, y: event.clientY };
    const ghost = d.node.closest(".mail-desk")?.querySelector(".mail-held");
    if (ghost) ghost.style.transform = `translate3d(${dx}px, ${dy - 18}px, 0) scale(1.18)`;
  };
  const up = (event) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.out) return;
    setHeld(null);
    d.node.dataset.dragged = "1";
    setTimeout(() => delete d.node.dataset.dragged, 60);
    const stage = d.node.closest(".mail-desk")?.querySelector(".mail-desk__stage")?.getBoundingClientRect();
    if (event.type === "pointercancel" || !d.at || !stage || d.at.y - 18 > stage.bottom || d.at.y < stage.top) return;
    const size = d.box.width * 1.18;
    const spot = { x: d.at.x + (d.box.left + d.box.width / 2 - d.x), y: d.at.y - 18 + (d.box.top + d.box.height / 2 - d.y) };
    onAdd(d.name, { left: spot.x - size / 2, top: spot.y - size / 2, width: size, height: size }, spot);
  };

  return (
    <div className="mail-stickers">
      <div className="mail-stickers__groups" role="group" aria-label="kinds of sticker">
        {groups.map(({ key, label, mark }) => (
          <button key={key} type="button" aria-pressed={group === key} aria-label={mark ? `${label}${plusSaid(mark)}` : undefined} onClick={() => go(key)}>
            {label}
            {mark && <PlusMark />}
          </button>
        ))}
      </div>
      <div ref={strip} className="mail-stickers__strip" data-full={full || undefined} onScroll={sayWhere}>
        {groups.flatMap(({ key, items }) =>
          items.map((name, i) => (
            <button
              key={name}
              type="button"
              className="mail-stickers__one"
              data-group={i === 0 ? key : undefined}
              aria-label={`${stickerName(name)} sticker`}
              aria-disabled={full || undefined}
              data-held={held?.name === name || undefined}
              onPointerDown={(event) => down(event, name)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={(event) => {
                if (event.currentTarget.dataset.dragged) return;
                if (full) return void haptic("light");
                const box = event.currentTarget.getBoundingClientRect();
                onAdd(name, { left: box.left, top: box.top, width: box.width, height: box.height });
              }}
            >
              <Sticker name={name} />
            </button>
          )),
        )}
      </div>
      {full && <p className="mail-stickers__full" role="status">{`${count} is all it can hold. take one off to add another ♡`}</p>}
      {held && <Held held={held} />}
    </div>
  );
}
function Held({ held }) {
  const node = useRef(null);
  const [desk, setDesk] = useState(null);
  useLayoutEffect(() => setDesk(node.current.closest(".mail-desk").getBoundingClientRect()), []);
  // (The tray itself is moved in as it opens; the one in the hand is laid out from the desk.)
  return (
    <span ref={node} className="mail-held" aria-hidden="true" style={desk ? { position: "fixed", left: held.left, top: held.top, width: held.width, height: held.height } : { opacity: 0 }}>
      <Sticker name={held.name} />
    </span>
  );
}
