// The frame every solo game shares: its ground runs through the whole screen, the header holds the
// sound and one more button (what the game is, or pause), and every card (help, pause, the end of a
// round) rises from the bottom, where the thumb is.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { prefersLessMotion } from "../../../../shared/effects.js";
import { useSheetSlot } from "../GameSheet.jsx";
import { setSound, useSound } from "./sound.js";
import { Bests, Little, useBests, useUs } from "./us.jsx";
import "./solo.css";

const ICONS = {
  on: (
    <>
      <path d="M4 9.6h3.3L12 5.7v12.6l-4.7-3.9H4z" fill="currentColor" strokeWidth="1.6" />
      <path d="M15.4 9.2c1.1 1.7 1.1 3.9 0 5.6M18 6.9c2.3 3.1 2.3 7.1 0 10.2" />
    </>
  ),
  off: (
    <>
      <path d="M4 9.6h3.3L12 5.7v12.6l-4.7-3.9H4z" fill="currentColor" strokeWidth="1.6" />
      <path d="m15.8 9.6 4.8 4.8m0-4.8-4.8 4.8" />
    </>
  ),
  pause: <path d="M8.6 6v12M15.4 6v12" strokeWidth="3.4" />,
  help: <path d="M8.7 9.2c.1-2.1 1.5-3.4 3.4-3.4 2 0 3.4 1.2 3.4 3 0 2.4-3.3 2.6-3.3 5.2M12.2 18v.1" strokeWidth="2.5" />,
  undo: <path d="M8.5 7.5 4.6 11.4l3.9 3.9M5 11.4h8.4a4.8 4.8 0 0 1 0 9.6H10.6" transform="translate(.4 -2.2)" />,
  hint: <path d="M12 3.5c.7 4.6 2.6 7 7.6 8.2-5 1.2-6.9 3.6-7.6 8.8-.7-5.2-2.6-7.6-7.6-8.8 5-1.2 6.9-3.6 7.6-8.2Z" fill="currentColor" strokeWidth="1.2" />,
  again: <path d="M18.6 9A7.2 7.2 0 1 0 19 14.4M19.2 4.6v4.8h-4.8" />,
  pencil: <path d="m15.4 4.8 3.8 3.8L8.8 19H5v-3.8zM13 7.2l3.8 3.8" />,
  rub: <path d="m4.4 14.6 8.4-8.4 6 6-6.4 6.4H8.4zM9.2 9.8l6 6M12.6 18.8h7" />,
  close: <path d="m6.5 6.5 11 11m0-11-11 11" />,
  grid: <path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z" fill="currentColor" strokeWidth="1.4" />,
};
export const Icon = ({ name, size = 22 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    {ICONS[name]}
  </svg>
);

/** A round button in the header. */
export const HeadButton = ({ icon, label, children, ...rest }) => (
  <button type="button" className="solo-head" aria-label={label} {...rest}>
    {children ?? <Icon name={icon} />}
  </button>
);

export function SoundButton() {
  const on = useSound();
  return <HeadButton icon={on ? "on" : "off"} label={on ? "sound on" : "sound off"} aria-pressed={on} onClick={() => setSound(!on)} />;
}

/** What the game puts in the sheet's header, at the right. */
export function HeadTools({ children }) {
  const slot = useSheetSlot();
  return slot ? createPortal(children, slot) : null;
}

/** Pinches, double taps and the text magnifier never reach the page while a game is under the finger. */
export function useStill(root) {
  useEffect(() => {
    const node = root.current;
    if (!node) return undefined;
    const stop = (event) => event.preventDefault();
    node.addEventListener("gesturestart", stop);
    node.addEventListener("gesturechange", stop);
    return () => {
      node.removeEventListener("gesturestart", stop);
      node.removeEventListener("gesturechange", stop);
    };
  }, [root]);
}

const LEAVE_MS = 170;
/** Keeps something on screen while it leaves: [shown, leaving]. */
export function useLeaving(open) {
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open || !shown) return undefined;
    const timer = setTimeout(() => setShown(false), prefersLessMotion() ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [open, shown]);
  return [open || shown, shown && !open];
}

/**
 * A card at the bottom of the game. `veil`: how much of the game it covers with a soft shade ("soft"
 * leaves the board readable, for the end of a round). `top`: what sits on its upper edge.
 */
export function Card({ open, title, children, onClose, top = null, veil = "deep", className = "", label }) {
  const [shown, leaving] = useLeaving(open);
  const id = useId();
  const panel = useRef(null);
  const kept = useRef(null);
  if (open) kept.current = { title, children, top };
  useEffect(() => {
    if (!open) return undefined;
    panel.current?.focus({ preventScroll: true });
    if (!onClose) return undefined;
    // The first Escape closes the card, the next one the game (GameSheet hears it on the document).
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);
  if (!shown || !kept.current) return null;
  const now = kept.current;
  return (
    <div className="solo-veil" data-veil={veil} data-leaving={leaving || undefined} role="presentation" onClick={(event) => event.target === event.currentTarget && onClose?.()}>
      <section ref={panel} className={`solo-card ${className}`.trim()} role="dialog" aria-modal="true" aria-label={label} aria-labelledby={label ? undefined : id} tabIndex={-1}>
        {now.top}
        {now.title && (
          <h2 id={id} className="solo-card__title">
            {now.title}
          </h2>
        )}
        {now.children}
      </section>
    </div>
  );
}

/** The one thing to do. */
export const Go = ({ children, className = "", ...rest }) => (
  <button type="button" className={`solo-go ${className}`.trim()} {...rest}>
    {children}
  </button>
);
/** The quieter things beside it. */
export const Quiet = ({ icon, children, className = "", ...rest }) => (
  <button type="button" className={`solo-quiet ${className}`.trim()} {...rest}>
    {icon && <Icon name={icon} size={19} />}
    {children}
  </button>
);

/**
 * A tool: undo, surprise, colours, keep. With words it's a small key, without any a round one (`label` says what it is). `main`: the
 * one that matters most in the row, in red.
 */
export const Tool = ({ icon, label, main = false, children, className = "", ...rest }) => (
  <button type="button" className={`solo-tool ${className}`.trim()} aria-label={label} data-main={main || undefined} data-round={!children || undefined} {...rest}>
    {typeof icon === "string" ? <Icon name={icon} size={20} /> : icon}
    {children && <span>{children}</span>}
  </button>
);
/** The row they stand in: `left` what takes back, `children` what goes on. */
export const Tools = ({ left, children, className = "" }) => (
  <div className={`solo-tools ${className}`.trim()}>
    <span>{left}</span>
    <span>{children}</span>
  </div>
);
/** Drawers to pull out, by name; the open one has the ground of what's in it. `tabs`: [[id, name, dot?]]. */
export function Tabs({ label, value, tabs, onChange, className = "" }) {
  const row = useRef(null);
  useEffect(() => {
    const on = row.current?.querySelector("[aria-selected=true]");
    if (on) row.current.scrollTo({ left: on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2, behavior: prefersLessMotion() ? "auto" : "smooth" });
  }, [value]);
  return (
    <div ref={row} className={`solo-tabs ${className}`.trim()} role="tablist" aria-label={label}>
      {tabs.map(([id, name, dot]) => (
        <button key={id} type="button" role="tab" aria-selected={id === value} onClick={() => id !== value && onChange(id)}>
          {name}
          {dot && <i aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

/** A few choices in a row (sizes, tempo). `options`: [[value, label, small?]]. */
export function Choice({ label, value, options, onChange, className = "" }) {
  const at = Math.max(0, options.findIndex(([key]) => key === value));
  return (
    <div className={`solo-choice ${className}`.trim()} role="group" aria-label={label} style={{ "--count": options.length, "--at": at }}>
      <span className="solo-choice__here" aria-hidden="true" />
      {options.map(([key, name, small]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => key !== value && onChange(key)}>
          <b>{name}</b>
          {small && <small>{small}</small>}
        </button>
      ))}
    </div>
  );
}

/** Hearts left in a run. */
export function Hearts({ left, of = 3 }) {
  return (
    <span className="solo-hearts" role="img" aria-label={`${left} of ${of} hearts left`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 24 22" width="20" height="18" aria-hidden="true" data-full={i < left || undefined}>
          <path d="M12 20S3 14.4 3 8.2A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 9 2.2C21 14.4 12 20 12 20Z" />
        </svg>
      ))}
    </span>
  );
}

/**
 * The hand that shows the first move, on the board itself: "tap" presses where it stands, "left",
 * "right", "down" and "up" stroke that way. It lies under the finger's own touches (it takes none).
 */
export function Hand({ move = "tap", x, y, children }) {
  return (
    <span className="solo-hand" data-move={move} style={{ left: x, top: y }} aria-hidden="true">
      <i />
      <svg viewBox="0 0 48 56" width="44" height="51">
        <path
          d="M18 33V11.4C18 8 20.2 5.8 23 5.8S28 8 28 11.4V25c1.4-2 5.9-1.7 6.6 1.3 1.7-1.7 5.8-.9 6.2 2.3 1.7-1 4.8.2 4.8 3.4v6C45.6 47 40 52.5 32 52.5c-8 0-11.5-3.5-14.5-8.5l-7.2-10.4c-1.8-2.9 1.7-6.1 4.5-4z"
          fill="#fffaf7"
          stroke="#46152a"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M28 26v5M34.6 27.6v4M40.8 30v3" fill="none" stroke="#46152a" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {children}
    </span>
  );
}

/** The line under the board: what to do now, or what just happened. A new `say` arrives, it never jumps. */
export const Say = ({ children, at, tone }) => (
  <p className="solo-say" role="status">
    <span key={at ?? String(children)} data-tone={tone}>
      {children}
    </span>
  </p>
);

/** Help and pause are the same card. `paused` waits for "keep going"; `rules`: three short lines at most. */
function Rules({ children }) {
  return <div className="solo-rules">{children}</div>;
}

/**
 * The end of a round: both little ones on the card's edge (yours is glad), what it came to, both
 * bests, and "again" under the thumb. `count`: a number that rolls up to its place; `best`: true when
 * this round is your new best.
 */
export function EndCard({ open, game, count = null, unit = "", title, line, best = false, local = 0, say, again = "again", onAgain, more = null, children, top = true }) {
  const us = useUs();
  const { theirs } = useBests(game);
  const past = best && theirs && count != null && count > theirs && us.them.name;
  return (
    <Card
      open={open}
      veil="soft"
      className="solo-end"
      label={title ?? `${count} ${unit}`}
      top={
        top && (
          <span className="solo-end__two" aria-hidden="true" data-best={best || undefined}>
            <Little who="me" size={66} mood={best ? "happy" : "awake"} sit={!best} />
            <Little who="them" size={66} mood={best ? "happy" : "awake"} sit={!best} flip />
          </span>
        )
      }
    >
      {best && <span className="solo-end__new">your best yet</span>}
      {count != null ? (
        <p className="solo-end__count">
          <b>
            <CountUp to={count} play={open} />
          </b>
          {unit && <span>{unit}</span>}
        </p>
      ) : (
        <h2 className="solo-card__title">{title}</h2>
      )}
      {(line || past) && <p className="solo-end__line">{past ? `past ${us.them.name}’s ${theirs}` : line}</p>}
      {children}
      {game && <Bests game={game} local={local} say={say} only={best && count != null} />}
      <Go onClick={onAgain}>{again}</Go>
      {more && <div className="solo-row">{more}</div>}
    </Card>
  );
}

/** A number that climbs to its place the first time it's shown. */
function CountUp({ to, play }) {
  const node = useRef(null);
  const done = useRef(null);
  useLayoutEffect(() => {
    if (!play || done.current === to || !node.current) return undefined;
    done.current = to;
    if (prefersLessMotion() || to < 3) return undefined;
    let frame = 0;
    const start = performance.now() + 160;
    const long = Math.min(900, 340 + to * 6);
    node.current.textContent = "0";
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / long));
      if (node.current) node.current.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, play]);
  return <span ref={node}>{to}</span>;
}

/**
 * The frame. `status`: the round's own numbers, at the left of the slim line under the header;
 * `best`: this phone's best (both bests stand at the right). `rules`: what "?" (or pause) shows.
 * `onPause` turns the "?" into a pause button; `paused` shows its card.
 */
export default function Solo({ game, className = "", ground, status, best = 0, bests = true, say, tools, rules, onPause, paused = false, pausedLine, onResume, onRestart, pausedMore, onHelp, extra, children, ...rest }) {
  const root = useRef(null);
  const [help, setHelp] = useState(false);
  useStill(root);
  const show = useCallback((on) => {
    setHelp(on);
  }, []);
  const hear = useRef(onHelp);
  hear.current = onHelp;
  useEffect(() => {
    hear.current?.(help);
  }, [help]);
  const close = useCallback(() => show(false), [show]);
  return (
    <div ref={root} className={`solo ${className}`.trim()} data-game={game} data-ground={ground ?? game} {...rest}>
      <HeadTools>
        {tools}
        <SoundButton />
        {onPause ? <HeadButton icon="pause" label="pause" onClick={onPause} disabled={paused} /> : rules && <HeadButton icon="help" label="how it goes" onClick={() => show(true)} />}
      </HeadTools>
      {(status != null || bests) && (
        <div className="solo-line">
          <div className="solo-line__now" aria-live="off">
            {status}
          </div>
          {bests && <Bests game={game} local={best} say={say} />}
        </div>
      )}
      <div className="solo-stage">{children}</div>
      <Card open={help} title="how it goes" onClose={close}>
        <Rules>{rules}</Rules>
        <Go onClick={close}>got it</Go>
      </Card>
      {onPause && (
        <Card open={paused} title="paused" top={<PausedLittle />}>
          {pausedLine && <p className="solo-end__line">{pausedLine}</p>}
          {rules && <Rules>{rules}</Rules>}
          {extra}
          <Go onClick={onResume} disabled={!onResume}>
            {onResume ? "keep going" : "one moment…"}
          </Go>
          {(onRestart || pausedMore) && (
            <div className="solo-row">
              {onRestart && (
                <Quiet icon="again" onClick={onRestart}>
                  start over
                </Quiet>
              )}
              {pausedMore}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/** Theirs naps on the card while you're away. */
export const PausedLittle = () => (
  <span className="solo-end__two solo-end__two--one" aria-hidden="true">
    <Little who="them" size={70} mood="asleep" sit />
  </span>
);

export { Bests, Little, useBests, useUs };
