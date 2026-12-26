// What opens over the play page and over the book (round 3): the canvas and one drawing, big. Both pages have them the
// same way; the address says which is up (`sketchbook=1`, and `look` or `doodle` with an id), so links and "back"
// work, and each goes out the way it came in, whoever closes it.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { tabDepth } from "../../shared/AppFrame.jsx";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { useScreens } from "../../lib/drawnScreens.js";
import { localStore } from "../../lib/deviceUser.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { SCREENS } from "../draw/ink.js";
import { useSendDrawing } from "../draw/useSendDrawing.js";
import { useKeepDoodle } from "../play/gallery/useArtworks.js";
import Easel from "./Easel.jsx";
import Viewer from "./Viewer.jsx";
import { halfDrawn } from "./draft.js";

const ASKED = "sketchbook:phone-told"; // the first drawing on their phone says how the first one arrives
const paintsOf = (text) => (text ?? "").split(",").filter((colour) => /^#[0-9a-f]{6}$/i.test(colour)).slice(0, 3);

/** What's said as it lands: only what will really happen (world/draw/ScreenArrivals.jsx, shared/quietHours.js). */
export function wordsFor(done, { name, quiet, first }) {
  if (done.kind === "book") return { title: "it’s in our book ♡", words: `${name} can find it there too.` };
  if (done.kind === "note") return { title: "sent ♡", words: `it’s in your chat, and in our book. it draws itself when ${name} opens it.` };
  if (first) return { title: "on its way ♡", words: `${name}’s phone asks once if your drawings may land there. after a yes, they cover the whole screen when ilov3u opens.` };
  if (quiet) return { title: "on its way ♡", words: `it’s quiet hours for ${name}, so it comes without a sound, and covers the screen later, when ilov3u opens.` };
  return { title: "on its way ♡", words: `it comes up on the lock screen, and covers everything when ilov3u opens, if ${name} lets it.` };
}

/**
 * `base`: this page's own address ({ gallery: "1" }, or {}); `param`: the name its open drawing goes by. `list`: what
 * the viewer steps through. `placeOf(id)`: where a drawing lies on the page. `spots`: where the canvas goes back into
 * (Easel.jsx). `bookInside`: Easel.jsx. Answers { draw, look, up, away, landed, inFront }: `up`: the id that's up.
 */
export function useDesk({ base = {}, param = "look", list, ready = true, placeOf, spots = {}, bookInside = null }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const clock = usePartnerClock();
  const screens = useScreens();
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
  const [landed, setLanded] = useState(null);

  const asked = params.get("sketchbook") === "1";
  const wanted = params.get(param);
  const paint = params.get("paint");
  const paints = useMemo(() => paintsOf(paint), [paint]);
  const address = (more = {}) => {
    const next = new URLSearchParams({ ...base, ...more }).toString();
    return `/world/play${next ? `?${next}` : ""}`;
  };
  const back = (steps = 1) => (tabDepth() >= steps ? navigate(-steps) : navigate(address(), { replace: true }));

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
    navigate(address({ [param]: id }));
  };
  const looked = () => {
    setSeen(null);
    setUp(null);
    if (new URLSearchParams(window.location.search).get(param)) back();
  };

  // ---------- the canvas ----------
  useEffect(() => {
    if (asked && !open) {
      const on = SCREENS.includes(params.get("on")) ? params.get("on") : undefined;
      const start = how.current ?? { place: on ? "phone" : (halfDrawn()?.place ?? "page"), on: on ?? halfDrawn()?.on };
      how.current = null;
      setAway(start.place);
      setOpen({ key: Date.now(), ...start, from: start.from ?? (start.place === "phone" ? spots.phone?.() : spots.page?.(null, Boolean(halfDrawn()))) ?? null });
    } else if (!asked && open) easel.current?.close();
  }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps
  /** { place, on, answer | strokes, from } */
  const draw = (next) => {
    if (asked || how.current) return; // a second tap on the way in
    how.current = next;
    navigate(address({ ...(wanted ? { [param]: wanted } : {}), sketchbook: "1", ...(next.place === "phone" ? { on: next.on ?? "lock" } : {}) }));
  };
  const leaving = (target, done) => {
    setAway(target);
    // It has gone somewhere: the drawing it began from isn't waiting beneath any more.
    if (done && seen) {
      setSeen(null);
      setUp(null);
    }
  };
  const closed = (done) => {
    if (done) {
      const first = done.kind === "phone" && !localStore.getItem(ASKED);
      if (first) localStore.setItem(ASKED, "1");
      const quiet = clock.quiet ? inQuietHours({ tz: clock.tz, quietStart: clock.quiet.start, quietEnd: clock.quiet.end }) : false;
      setLanded({ ...done, at: Date.now(), ...wordsFor(done, { name, quiet, first }) });
      done.sent?.then((went) => !went && setLanded((now) => (now?.id === done.id ? { ...now, title: "it hasn’t gone yet", words: "it waits in your chat. tap it there to try again." } : now)));
    }
    setOpen(null);
    setAway(null);
    const now = new URLSearchParams(window.location.search);
    if (now.get("sketchbook") === "1") back(done && now.get(param) ? 2 : 1);
  };
  const inFront = (
    <>
      {seen && list.some((piece) => piece.id === seen.id) && <Viewer ref={viewer} list={list} id={seen.id} from={from.current} placeOf={placeOf} onStep={(id) => navigate(address({ [param]: id }), { replace: true })} onOut={setUp} onClose={looked} onDraw={draw} />}
      {open && (
        <Easel
          key={open.key}
          ref={easel}
          slot={open.answer ? "back" : open.strokes ? "again" : "book"}
          start={{ place: open.place, on: open.on }}
          answer={open.answer ?? null}
          again={open.strokes ?? null}
          from={open.from}
          spots={seen ? { page: (done) => (done ? spots.page?.(done) : viewer.current?.sheet()), phone: (done) => (done ? spots.phone?.() : (open.from ?? null)), book: () => spots.book?.() } : { ...spots, page: (done) => (open.answer && !done ? open.from : spots.page?.(done, true)) }}
          phone={{ name, tz: clock.tz, screens: screens.data }}
          paints={paints}
          onPaints={() => setParams((next) => (next.delete("paint"), next), { replace: true })}
          bookInside={bookInside}
          send={send}
          keep={keep}
          onAway={leaving}
          onClose={closed}
        />
      )}
    </>
  );
  return { draw, look, up, away: open ? away : null, busy: Boolean(open) || Boolean(seen), landed, inFront };
}
