import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { said } from "../../lib/said.js";
import { tabOf } from "../../lib/appLinks.js";
import { aboutOf } from "../first/about.js";
import Float, { Coin } from "../first/Float.jsx";
import { keep, keptNow } from "../first/kept.js";
import { onOpenFirsts, onOpenWhats, onStartTour } from "../first/open.js";
import { MORE } from "../first/more.js";
import { hereOf, nextOf } from "../first/steps.js";
import { onSection, useClear } from "../first/useClear.js";
import { useFirsts } from "../first/useFirsts.js";
import { useJoy } from "../first/useJoy.js";
import { useMore } from "../first/useMore.js";
import { useTourDue } from "../first/useTour.js";
import { askPet, usePet } from "../pet/usePet.js";
import { party as burst } from "../../shared/party.js";
import { haptic } from "../../lib/native.js";
import { useWinNews, useWinNumbers } from "./us/useWins.js";
import "../first/card.css";

let here = null; // (fetched ahead: then it opens in the very moment it's tapped)
const list = () => import("../first/MovingIn.jsx").then((found) => ((here = found.default), found));
const MovingIn = lazy(list);
const isRoad = (key) => /^(win|cheer):/.test(key); // (the road's own)
const isMore = (key) => MORE.some((one) => one.key === key);
const WhatsWhat = lazy(() => import("../first/WhatsWhat.jsx"));
const Tour = lazy(() => import("../first/Tour.jsx"));

/** The road's little victories are listened for once the app has come to rest: counting them is nothing anybody waits for. */
function useLater(on, ms = 7000) {
  const [later, setLater] = useState(false);
  useEffect(() => {
    if (!on || later) return undefined;
    const timer = setTimeout(() => setLater(true), ms);
    return () => clearTimeout(timer);
  }, [on, later, ms]);
  return later;
}
// (Told by "moving in" already.)
const FIRSTS = new Set(["letters.1", "notes.1"]);
const NONE = new Set();

/** In a section where the next one is easy to do, the button hops a moment after they came, once a visit; what it means is said once. */
function useHop(step, clear) {
  const [hop, setHop] = useState(0);
  const [tip, setTip] = useState(null);
  const key = step?.key ?? null;
  useEffect(() => {
    if (!key || !clear) return setTip(null);
    let timer = setTimeout(() => {
      setHop((n) => n + 1);
      const said = keptNow().hinted ?? [];
      if (said.includes(key)) return;
      keep({ hinted: [...said, key] });
      timer = setTimeout(() => {
        setTip({ title: step.label, text: `right here, ${step.takes}` });
        timer = setTimeout(() => setTip(null), 4600);
      }, 500);
    }, 2600);
    return () => clearTimeout(timer);
  }, [key, clear]); // eslint-disable-line react-hooks/exhaustive-deps
  return { hop, tip };
}

/**
 * What waits for two who just came together (round 14; before that only the spare key and the name waited here, request 445 A2): once,
 * a look around; then "moving in", one small round button over all five sections (round 15: it lies in no page any more, so nothing
 * moves when it comes or goes), and the whole list that opens out of it (world/first). Never a wall in front of the space. Put away
 * it's gone; the settings open all of it again, and "what's what" (first/open.js).
 */
export default function FinishSetup() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null); // null: shut; { x, y } or {}: open, out of that place
  const [List, setList] = useState(null); // the list was opened once: from then on it's there, so it can go as it came
  const [out, setOut] = useState(false); // the list is on the screen: the button is in it
  const [lands, setLands] = useState(0); // … and it has just come back
  const [fresh, setFresh] = useState(false);
  const [closing, setClosing] = useState(false);
  const [tour, setTour] = useState(null); // "first": it began by itself; "again": somebody asked for it
  const [whats, setWhats] = useState(null); // (null: never opened)
  const firsts = useFirsts({ wanted: Boolean(sheet) || closing });
  const home = usePet();
  const more = useMore({ together: firsts.together, name: firsts.name, knows: firsts.knows, home, wanted: Boolean(sheet) || closing });
  useEffect(() => {
    if (!lands) return undefined;
    setFresh(true);
    const timer = setTimeout(() => setFresh(false), 700);
    return () => clearTimeout(timer);
  }, [lands]);
  const spot = useRef(null); // () => where the button is now
  const open = useCallback((from) => {
    setList((was) => was ?? here ?? MovingIn);
    setClosing(false);
    setSheet(from?.x ? from : (spot.current?.() ?? {}));
  }, []);
  useEffect(() => onOpenFirsts(() => open()), [open]);
  useEffect(() => onOpenWhats(() => setWhats(true)), []);
  useEffect(() => onStartTour(() => setTour("again")), []);
  const due = useTourDue(firsts, { touring: Boolean(tour), onStart: useCallback(() => setTour("first"), []) });

  // What it carries: the first things; then the second box, if they opened it; else the one thing that's still worth a word.
  const { early, need } = firsts;
  const second = !firsts.show && !early && Boolean(more.show);
  const at = second ? more : firsts;
  const { show } = at;
  // (Before the first tour the button isn't there yet: one thing at a time.)
  const want = Boolean(firsts.together && !due && tour !== "first" && (show || early || need));
  const listens = useLater(firsts.together);
  const counted = useWinNumbers({ on: listens, pet: home.pet ? home.name : null });
  const wins = useWinNews({ on: listens, ready: counted.ready, unknown: counted.unknown, numbers: counted.numbers, name: firsts.name, quiet: firsts.show === "list" ? FIRSTS : NONE });
  const clear = useClear(want || wins.news.length > 0, pathname);
  const seen = clear && !tour && !sheet && !closing;
  const joy = useJoy({
    news: [...(firsts.show ? firsts.news : []), ...(more.show ? more.news : []), ...(want ? wins.news.map((one) => one.key) : [])],
    more: wins.news,
    lists: [firsts.show ? firsts.list : [], more.show ? more.list : []],
    theirs: firsts.theirs,
    clear: seen,
    told: (keys) => (firsts.told(keys.filter((key) => !isMore(key) && !isRoad(key))), more.told(keys.filter(isMore)), wins.told(keys)),
    place: () => spot.current?.(),
  });
  // No button any more: the island at the top says it, and a small party comes out of it.
  const word = !want && seen ? (wins.news[0] ?? null) : null;
  useEffect(() => {
    if (!word) return undefined;
    const timer = setTimeout(() => {
      said({ title: word.title, text: word.text, to: "/world/me?open=thread" });
      haptic("success");
      askPet("cheer", { x: innerWidth / 2 });
      setTimeout(() => burst({ x: innerWidth / 2, y: 92 }), 420);
      wins.told(wins.news.map((one) => one.key));
    }, 900);
    return () => clearTimeout(timer);
  }, [word?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const easy = show === "list" ? hereOf(at.list, tabOf(pathname)) : null;
  const { hop, tip } = useHop(easy, seen && !joy);

  // The list is fetched while nothing else goes on, so it's there when it's tapped.
  useEffect(() => {
    if (!want) return undefined;
    const timer = setTimeout(() => list().catch(() => {}), 3500);
    return () => clearTimeout(timer);
  }, [want]);

  const step = joy ? { key: joy.key } : (easy ?? (show ? nextOf(at.list) : (early ?? need)));
  const party = show === "party" && !joy;
  const peek = useMemo(() => (party ? "duo" : step ? { key: step.key, about: aboutOf(step.key, firsts.facts) } : null), [party, step?.key, firsts.facts]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!firsts.together) return null;
  // (What's done but not told yet isn't counted yet: the ring fills when the button jumps.)
  const untold = joy ? 0 : at.news.filter((key) => at.list.some((one) => one.key === key)).length;
  const [done, of] = show ? [at.list.filter((one) => one.done).length - untold, at.list.length] : early ? [early.done, early.of] : [0, 0];
  const label = show || early ? `${second ? "little adventures" : "moving in"}, ${done} of ${of} ${second ? "done" : "unpacked"}${party ? (second ? "" : ". you’re all moved in") : step?.label ? `. next: ${step.label}` : ""}` : (need?.label ?? "");

  const putAway = () => {
    const key = show && !second ? firsts.list.find((one) => one.key === "key" && !one.done) : null;
    second ? more.stop() : show ? firsts.away() : firsts.later();
    said({ title: "put away", text: key ? "your spare key waits in the settings" : "it waits in the settings", mark: "out", to: "/world/me/settings" });
  };
  return (
    <>
      {want && onSection(pathname) && (
        <Float
          peek={peek}
          done={done}
          of={of}
          tone={second ? "more" : undefined}
          joy={joy}
          tip={party ? { title: second ? "that was all ten of them" : "you’re all moved in", text: "come and see" } : !show && need ? { title: need.label, text: need.why } : tip}
          hop={hop + lands}
          off={!clear && !out && !fresh}
          gone={out}
          back={fresh}
          label={label}
          onPlace={(where) => (spot.current = where)}
          onOpen={(from) => (joy?.go ? navigate(joy.go) : show || early ? open(from) : navigate(need.go))}
          onAway={putAway}
        />
      )}
      <Suspense fallback={null}>
        {List && (
          <List
            open={Boolean(sheet)}
            from={sheet}
            to={() => (want ? spot.current?.() : null)}
            seed={<Coin peek={peek} done={done} of={of} tone={second ? "more" : undefined} />}
            firsts={firsts}
            more={more}
            home={home}
            onClose={() => (setClosing(true), setSheet(null))}
            onBegin={() => setOut(true)}
            onClosed={() => (setClosing(false), setOut(false), setFresh(true), setLands((n) => n + 1))}
          />
        )}
        {whats !== null && <WhatsWhat open={whats} name={firsts.name} onClose={() => setWhats(false)} />}
        {tour && (
          <Tour
            name={firsts.name}
            more={firsts.show === "list"}
            onEnd={(then) => {
              setTour(null);
              if (then === "list") open();
            }}
          />
        )}
      </Suspense>
    </>
  );
}
