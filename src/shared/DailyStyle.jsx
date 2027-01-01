import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useSession } from "../lib/session.js";
import { usePrefs, useSetPrefs } from "../lib/prefs.js";
import { useCheckin } from "../lib/days.js";
import { usePartnerCard } from "../lib/account.js";
import { isAppShell } from "../lib/native.js";
import { EditSheet } from "./edit/EditPencil.jsx";
import { DEFAULT_TZ } from "../../shared/timeZone.js";
import { feelingTint, todayOf, usFeelingByKey } from "../../shared/feelings.js";

// This person's day, for the whole app: how they feel and their social battery (it tints the app), and the sheet that
// asks. Since round 4 that sheet is the Us tab's own picker (world/me/us/MoodPicker.jsx): the jar's "a note for your mood"
// and Us show the same faces with the same words, and what's chosen in one is chosen in the other at once.
const load = () => import("../world/me/us/MoodPicker.jsx");
const MoodPicker = lazy(load);
/** The day's face, drawn (it was an emoji until round 4). */
const Face = lazy(() => import("../world/me/us/Feeling.jsx").then(({ FeelingFace, feelVars }) => ({ default: ({ feeling, size }) => <span style={feelVars(feeling)}><FeelingFace feeling={feeling} size={size} /></span> })));
const TITLE = "how are you today?";
const DailyStyleContext = createContext({ current: null, copy: null, open: () => {} });
export const useDailyStyle = () => useContext(DailyStyleContext);

/** "since Tuesday" once a choice has carried over from an earlier day. */
export function sinceLabel(current, today) {
  if (!current?.setDay || !today || current.setDay === today) return null;
  const days = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${current.setDay}T12:00:00Z`)) / 86_400_000);
  if (days === 1) return "since yesterday";
  if (days < 7) return `since ${new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: DEFAULT_TZ }).format(new Date(`${current.setDay}T12:00:00Z`))}`;
  return `since ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: DEFAULT_TZ }).format(new Date(`${current.setDay}T12:00:00Z`))}`;
}

/** The sheet over whatever page asked. It saves as it's chosen; "done" only closes it. */
function MoodSheet({ open, current, onClose }) {
  const today = useMemo(() => todayOf(current), [current, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const them = usePartnerCard().data?.name || undefined;
  return (
    <EditSheet open={open} title={TITLE} onClose={onClose} doneOnly saveLabel="done" onSave={onClose}>
      <div className="us-picker">
        <Suspense fallback={null}>
          <MoodPicker today={today} them={them} />
        </Suspense>
      </div>
    </EditSheet>
  );
}

export function DailyStyleProvider({ children }) {
  const session = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const allowed = Boolean(session.data?.me);
  // The public page stays exactly what visitors see; this corner lives inside the couple's own world.
  const inWorld = location.pathname.startsWith("/world");
  // A sealed `mood` item in this person's own day since phase 5c (lib/days.js, shared/checkin.js).
  const query = useCheckin("mine", { enabled: allowed });
  const prefs = usePrefs();
  const setPrefs = useSetPrefs();
  const data = allowed && inWorld && query.error?.status !== 401 ? query.data : null;
  const current = data?.current ?? null;
  const [editing, setEditing] = useState(false);
  const small = prefs.data?.cornerSmall ?? false;
  // (The picker is there before its sheet comes up: it lies in the app, so that's a few milliseconds, once.)
  const open = useCallback(() => void load().catch(() => {}).then(() => setEditing(true)), []);
  const close = useCallback(() => setEditing(false), []);
  // The colours follow the Us tab's 16 feelings (an older corner key takes its nearest one).
  const feelingKey = feelingTint(current?.usFeeling);
  const energy = current ? String(current.energy) : null;
  useEffect(() => {
    const root = document.documentElement;
    const apply = (name, value) => { if (value) root.dataset[name] = value; else delete root.dataset[name]; };
    // Today's colour is gone (lists/110 fix 3): only the feeling tints the app.
    apply("feeling", feelingKey);
    apply("energy", energy);
    return () => { delete root.dataset.energy; delete root.dataset.feeling; };
  }, [feelingKey, energy]);
  useEffect(() => { if (!allowed || !inWorld) close(); }, [allowed, inWorld, close]);
  // The website's footer leaves room for the corner (styles/feeling-corner.css).
  const corner = allowed && inWorld && !isAppShell();
  useEffect(() => { document.documentElement.toggleAttribute("data-corner", Boolean(corner)); }, [corner]);
  // /world?quick=status opens straight to it: used by Home Screen shortcuts and widgets.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!allowed || !inWorld || params.get("quick") !== "status") return;
    open();
    params.delete("quick");
    navigate({ pathname: location.pathname, search: params.size ? `?${params}` : "", hash: location.hash }, { replace: true });
  }, [allowed, inWorld, location, navigate, open]);
  const since = sinceLabel(current, data?.day);
  const feeling = usFeelingByKey[current?.usFeeling];
  return <DailyStyleContext.Provider value={{ current, day: data?.day ?? null, copy: data?.copy ?? null, allowed, inWorld, since, open, editing, readOnly: Boolean(data?.readOnly) }}>
    {children}
    {corner && <aside className="daily-style-corner" data-small={small} aria-label="Your little feeling corner">
      <button className="daily-style-corner__toggle" onClick={open} aria-label={TITLE} aria-haspopup="dialog" aria-expanded={editing}>
        <span className="daily-style-corner__face" aria-hidden="true"><CornerFace feeling={feeling?.key} size={30} none="♡" /></span>
        {!small && <span><strong>your little corner</strong><small>{current ? `${feeling?.label ?? "feeling it out"}${since ? ` · ${since}` : ""}` : "how’s the world feeling?"}</small></span>}
      </button>
      <button className="daily-style-corner__size" aria-label={small ? "Expand your little corner" : "Make your little corner smaller"} onClick={() => setPrefs.mutate({ cornerSmall: !small })}>{small ? "+" : "−"}</button>
    </aside>}
    {allowed && inWorld && <MoodSheet open={editing} current={current} onClose={close} />}
  </DailyStyleContext.Provider>;
}

/** `none`: what stands there on a day without a feeling. */
const CornerFace = ({ feeling, size, none }) => (feeling ? <Suspense fallback={none}><Face feeling={feeling} size={size} /></Suspense> : none);

export function DailyStyleButton() {
  const { current, open, allowed, inWorld, editing } = useDailyStyle();
  if (!allowed || !inWorld) return null;
  const feeling = usFeelingByKey[current?.usFeeling];
  return <button className="daily-style-button" onClick={open} aria-label={TITLE} title={TITLE} aria-haspopup="dialog" aria-expanded={editing}>
    <span className="daily-style-dot" aria-hidden="true"><CornerFace feeling={feeling?.key} size={24} none="✿" /></span><span>Today</span>{current && <span className="sr-only">: {feeling?.label ?? "feeling it out"}</span>}
  </button>;
}
