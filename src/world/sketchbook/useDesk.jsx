// What opens over the play page and over the book (round 3): the canvas and one drawing, big. Both pages have them the
// same way; the address says which is up (`sketchbook=1`, and `look` or `doodle` with an id), so links and "back"
// work, and each goes out the way it came in, whoever closes it.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useScreens, useTheirDoors } from "../../lib/drawnScreens.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { landing } from "../draw/doors.js";
import { useAskWallpaper, useSendDrawing } from "../draw/useSendDrawing.js";
import { useKeepDoodle } from "../play/gallery/useArtworks.js";
import Easel from "./Easel.jsx";
import Viewer from "./Viewer.jsx";
import { halfDrawn } from "./draft.js";

const paintsOf = (text) => (text ?? "").split(",").filter((colour) => /^#[0-9a-f]{6}$/i.test(colour)).slice(0, 3);

/** What's said as it lands: only what will really happen (world/draw/doors.js landing). */
export function wordsFor(done, { name, quiet, doors }) {
  if (done.kind === "book") return { title: "it’s in our book ♡", words: `${name} can find it there too.` };
  if (done.kind === "note") return { title: "sent ♡", words: `it’s in your chat, and in our book. it draws itself when ${name} opens it.` };
  const { door, words } = landing({ doors, name, quiet });
  return door ? { title: words, words: "it’s in our book too." } : { title: "on its way ♡", words: `${words}. it’s in our book too.` };
}

/** What opens lies over the page, which stays where it was (AppFrame.jsx). */
const OVER = { over: true };

/**
 * `base`: this page's own address ({ gallery: "1" }, or {}); `param`: the name its open drawing goes by. `list`: what
 * the viewer steps through. `placeOf(id)`: where a drawing lies on the page. `spots`: where the canvas goes back into
 * (Easel.jsx). Answers { draw, look, up, away, took, landed, inFront }: `up`: the id that's up; `took`: the canvas comes back with something sent or kept.
 */
export function useDesk({ base = {}, param = "look", list, ready = true, placeOf, spots = {} }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const clock = usePartnerClock();
  const screens = useScreens();
  const doors = useTheirDoors();
  const quietNow = clock.quiet ? inQuietHours({ tz: clock.tz, quietStart: clock.quiet.start, quietEnd: clock.quiet.end }) : false;
  const askWallpaper = useAskWallpaper();
  const send = useSendDrawing();
  const keepDoodle = useKeepDoodle();
  const keep = useCallback((page) => keepDoodle({ ...page, prompt: "a little doodle" }), [keepDoodle]);
  const easel = useRef(null);
  const viewer = useRef(null);
  const how = useRef(null); // what was tapped, for the canvas that's about to open
  const from = useRef(null); // and for the drawing
  const looking = useRef(false);
  const [open, setOpen] = useState(null); // the canvas
  const [seen, setSeen] = useState(null); // the drawing that's up: { id }
  const [up, setUp] = useState(null); // whose place on the page is empty meanwhile
  const [away, setAway] = useState(null);
  const [took, setTook] = useState(false); // the canvas is on its way back with something sent or kept
  const [landed, setLanded] = useState(null);

  const asked = params.get("sketchbook") === "1";
  const wanted = params.get(param);
  const paint = params.get("paint");
  const paints = useMemo(() => paintsOf(paint), [paint]);
  const address = (more = {}) => {
    const next = new URLSearchParams({ ...base, ...more }).toString();
    return `/world/play${next ? `?${next}` : ""}`;
  };
  const back = (steps = 1) => (tabDepth() >= steps ? navigate(-steps) : navigate(address(), { replace: true, state: OVER }));

  // ---------- one drawing ----------
  const known = wanted && list.some((piece) => piece.id === wanted) ? wanted : null;
  useEffect(() => {
    looking.current = false;
    if (known && !seen) setSeen({ id: known });
    else if (known && seen && seen.id !== known) setSeen({ id: known });
    else if (!wanted && seen) viewer.current?.close();
  }, [known, wanted]); // eslint-disable-line react-hooks/exhaustive-deps
  // Opened cold on one of these addresses, the launch picture waits for this (shared/opening).
  const shown = Boolean(open || seen || (ready && !asked && !known));
  useEffect(() => {
    if (!shown) return undefined;
    const frame = requestAnimationFrame(() => window.dispatchEvent(new CustomEvent("ilov3u:ink-ready")));
    return () => cancelAnimationFrame(frame);
  }, [shown]);
  // A link to something that's gone just lands on the page.
  useEffect(() => {
    if (wanted && ready && !known && !seen) navigate(address(), { replace: true });
  }, [wanted, known, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = (id, node = null) => {
    if (!id || wanted || looking.current) return;
    looking.current = true;
    from.current = node?.querySelector?.(".piece") ?? node;
    navigate(address({ [param]: id }), { state: OVER });
  };
  const looked = () => {
    setSeen(null);
    setUp(null);
    if (new URLSearchParams(window.location.search).get(param)) back();
  };

  // ---------- the canvas ----------
  useEffect(() => {
    if (asked && !open) {
      // `on`: their screen, so the card. Without it, what's half drawn; and a colour somebody mixed is for the sketchbook.
      const start = how.current ?? { place: params.get("on") ? "phone" : paint ? "page" : (halfDrawn()?.place ?? "phone") };
      how.current = null;
      setAway(start.place);
      setOpen({ key: Date.now(), ...start, from: start.from ?? (start.place === "phone" ? spots.phone?.() : spots.page?.(null, Boolean(halfDrawn()))) ?? null });
    } else if (!asked && open) easel.current?.close();
  }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps
  /** { place: "phone" (the card) or "page", answer | strokes, from } */
  const draw = (next) => {
    if (asked || how.current) return; // a second tap on the way in
    how.current = next;
    navigate(address({ ...(wanted ? { [param]: wanted } : {}), sketchbook: "1", ...(next.place === "phone" ? { on: "lock" } : {}) }), { state: OVER });
  };
  const leaving = (target, done) => {
    setAway(target);
    setTook(Boolean(done));
    // It has gone somewhere: the drawing it began from isn't waiting beneath any more.
    if (done && seen) {
      setSeen(null);
      setUp(null);
    }
  };
  const closed = (done) => {
    if (done) {
      setLanded({ ...done, at: Date.now(), ...wordsFor(done, { name, quiet: quietNow, doors }) });
      done.sent?.then((went) => {
        if (went) return;
        // A note waits in the chat, where it can be tried again; a card is half drawn again.
        if (done.kind === "phone") done.back();
        setLanded((now) => (now?.id === done.id ? { ...now, title: "it hasn’t gone yet", words: done.kind === "phone" ? "your card is still here. send it again in a moment?" : "it waits in your chat. tap it there to try again." } : now));
      });
    }
    setOpen(null);
    setAway(null);
    setTook(false);
    const now = new URLSearchParams(window.location.search);
    if (now.get("sketchbook") === "1") back(done && now.get(param) ? 2 : 1);
  };
  const inFront = (
    <>
      {seen && list.some((piece) => piece.id === seen.id) && <Viewer ref={viewer} list={list} id={seen.id} from={from.current} placeOf={placeOf} onStep={(id) => navigate(address({ [param]: id }), { replace: true, state: OVER })} onOut={setUp} onClose={looked} onDraw={draw} />}
      {open && (
        <Easel
          key={open.key}
          ref={easel}
          slot={open.answer ? "back" : open.strokes ? "again" : "pair"}
          start={{ place: open.place }}
          answer={open.answer ?? null}
          again={open.strokes ?? null}
          from={open.from}
          spots={seen ? { page: (done) => (done ? spots.page?.(done) : viewer.current?.sheet()), phone: (done) => (done ? spots.phone?.(done) : (open.from ?? null)) } : { ...spots, page: (done) => (open.answer && !done ? open.from : spots.page?.(done, true)) }}
          phone={{ name, tz: clock.tz, screens: screens.data, doors, quiet: quietNow }}
          askWallpaper={askWallpaper}
          paints={paints}
          onPaints={() => setParams((next) => (next.delete("paint"), next), { replace: true })}
          send={send}
          keep={keep}
          onAway={leaving}
          onClose={closed}
        />
      )}
    </>
  );
  return { draw, look, up, away: open ? away : null, took, busy: Boolean(open) || Boolean(seen), landed, inFront };
}
