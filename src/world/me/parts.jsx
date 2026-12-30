import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAppBack, useBackPath } from "../../shared/AppFrame.jsx";
import { parentPath, screenName } from "./screens.js";
import { DrawnIcon } from "./drawn/icons.jsx";
import { Piece } from "./Head.jsx";
import { PLAIN } from "./drawn/pieces.jsx";
import "./settings.css";

export { parentPath, screenName } from "./screens.js";

// The building blocks of the settings (round 10: a chest of drawers, settings.css): a group is a compartment with its label in a brass
// holder, a row is the front of a drawer (with a knob when it opens something), or a paper label when it only says something;
// a switch, and the pushed screen around every page with its shelf on top. Still the frame's lists and rows
// underneath (.app-list / .app-row, src/styles/app-shell.css).

/** One of the settings' little drawn things (drawn/icons.jsx). */
export const MeIcon = DrawnIcon;

/** The thing at the start of a row. (`tone` is from when it sat in a tinted tile: what's drawn brings its own colours.) */
export function RowIcon({ name }) {
  return (
    <span className="app-row__icon set-thing">
      <DrawnIcon name={name} />
    </span>
  );
}

function RowInside({ icon, tone, label, hint, detail, does, children }) {
  return (
    <>
      {icon && <RowIcon name={icon} tone={tone} />}
      <span className="app-row__text">
        <span className="me-row__label">{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      {detail != null && detail !== "" && <span className="app-row__detail">{detail}</span>}
      {does && <span className="app-row__detail set-verb">{does}</span>}
      {children}
    </>
  );
}

/**
 * One row. Give it `to` (an in-app link, with a chevron), `href` (leaves the app's sections; with
 * `external`, a page of the website, opened in Safari from the app), `onClick` (an action), or
 * nothing (a row that holds its own control, like a switch). `does`: the row is about somebody or something, and this word
 * at its end is what a tap does with it ("remove").
 */
export function Row({ to, href, external = false, onClick, icon, tone, label, hint, detail, does, danger = false, more, children, state }) {
  const opens = Boolean(to || more) && !danger;
  const className = `app-row me-row${danger ? " me-row--danger" : ""}${opens ? " app-row--more" : ""}${to || href || onClick ? (opens || danger || does ? "" : " set-does") : " set-says"}`;
  const inside = (
    <RowInside icon={icon} tone={tone} label={label} hint={hint} detail={detail} does={does}>
      {children}
    </RowInside>
  );
  if (to)
    return (
      <li className={className}>
        <Link to={to} state={state}>
          {inside}
        </Link>
      </li>
    );
  if (href)
    return (
      <li className={className}>
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {inside}
        </a>
      </li>
    );
  if (onClick)
    return (
      <li className={className}>
        <button type="button" onClick={onClick}>
          {inside}
        </button>
      </li>
    );
  return <li className={className}>{inside}</li>;
}

/** A row with a switch at its end (rose red once it's on, as everywhere in the settings). The whole row toggles it. */
export function SwitchRow({ icon, tone, label, hint, checked, onChange, disabled = false }) {
  return (
    <li className="app-row me-row me-row--switch">
      <label className="me-row__switch-label">
        {icon && <RowIcon name={icon} tone={tone} />}
        <span className="app-row__text">
          <span className="me-row__label">{label}</span>
          {hint && <small>{hint}</small>}
        </span>
        <input
          type="checkbox"
          role="switch"
          className="me-switch"
          checked={checked}
          disabled={disabled}
          aria-checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
      </label>
    </li>
  );
}

/** A compartment's name, on a card in its brass holder. */
export const GroupTitle = ({ children }) => (
  <h2 className="app-group-title set-label">
    <span>{children}</span>
  </h2>
);

/** A titled group of rows: a compartment of the chest, with an optional footnote under it. */
export function Group({ title, note, children, id }) {
  return (
    <section className="me-group" id={id} aria-label={title}>
      {title && <GroupTitle>{title}</GroupTitle>}
      <ul className="app-list">{children}</ul>
      {note && <p className="me-group__note">{note}</p>}
    </section>
  );
}

/** The chest's top: a board from edge to edge. The page's thing stands on it, and the thread goes over it and down through the labels. */
export const Shelf = () => <div className="set-shelf" aria-hidden="true" />;

/** Where the chest ends: its foot, and the floor it stands on. What belongs to the page's very end lies on that floor. */
export const Floor = ({ children }) => (
  <div className="set-floor">
    <span className="set-floor__foot" aria-hidden="true">
      <i />
      <i />
    </span>
    {children}
  </div>
);
/** The chest's lower doors: they fill what a short page leaves empty (none on a long one). */
export const Doors = () => (
  <div className="set-doors" aria-hidden="true">
    <i />
    <i />
  </div>
);

/** A screen pushed inside the us tab: the frame's back button, named after the screen it goes back to
    (#299 A3: widgets and notifications said "me", the tab's old name), and the large title. */
const opened = new Set(); // the pages seen since the app was started: only the first time their drawers come up one after the other
export function Screen({ title, short, subtitle, children, className = "", actions, art, artData, artOver, stage, shelf = null, foot = null }) {
  const location = useLocation();
  const parent = parentPath(location.pathname);
  const back = useAppBack(parent);
  const tab = screenName(useBackPath(parent));
  const at = art ?? location.pathname.replace(/\/$/, "");
  const [fresh] = useState(() => !opened.has(at));
  useEffect(() => void opened.add(at), [at]);
  return (
    <div className={`app-screen me-screen ${className}`.trim()} data-plain={PLAIN.has(at) || undefined} data-fresh={fresh || undefined}>
      <header className="app-section__head">
        <button type="button" className="app-screen__back" onClick={back}>
          {tab}
        </button>
        <h1 className="app-section__title" data-short={short}>
          {title}
        </h1>
        {actions && <div className="app-section__actions">{actions}</div>}
        {subtitle && <p className="app-section__subtitle">{subtitle}</p>}
        {stage !== undefined ? stage : <Piece name={at} data={artData}>{artOver}</Piece>}
      </header>
      <Shelf />
      {shelf}
      <div className="app-section__body set-chest">
        {children}
        <Doors />
      </div>
      <Floor>{foot}</Floor>
    </div>
  );
}

/** A short, warm status line under a group ("saved ♡", or what went wrong). */
export function Note({ children, tone = "soft", role = "status" }) {
  if (!children) return null;
  return (
    <p className={`me-note me-note--${tone}`} role={role}>
      {children}
    </p>
  );
}

