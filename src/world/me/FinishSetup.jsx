import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import Card from "../first/Card.jsx";
import { onOpenFirsts, onOpenWhats, onStartTour } from "../first/open.js";
import { useFirsts } from "../first/useFirsts.js";
import { useTourDue } from "../first/useTour.js";
import { usePlace } from "../first/place.js";
import "../first/card.css";

const MovingIn = lazy(() => import("../first/MovingIn.jsx"));
const WhatsWhat = lazy(() => import("../first/WhatsWhat.jsx"));
const Tour = lazy(() => import("../first/Tour.jsx"));

/**
 * What waits for two who just came together (round 14; before that only the spare key and the name waited here, request 445 A2): once,
 * a look around; then one small card on home and on Us, "moving in", and the list behind it (world/first). Never a wall in front of
 * the space. Put away it's gone; the settings open all of it again, and "what's what" (first/open.js).
 */
export default function FinishSetup() {
  const { pathname } = useLocation();
  const [sheet, setSheet] = useState(false);
  const [asked, setAsked] = useState(false); // the sheet was opened once: from then on it's there, so it can go as it came
  const [tour, setTour] = useState(null); // "first": it began by itself; "again": somebody asked for it
  const [whats, setWhats] = useState(null); // (null: never opened)
  const firsts = useFirsts({ wanted: sheet });
  const open = useCallback(() => {
    setAsked(true);
    setSheet(true);
  }, []);
  useEffect(() => onOpenFirsts(open), [open]);
  useEffect(() => onOpenWhats(() => setWhats(true)), []);
  useEffect(() => onStartTour(() => setTour("again")), []);
  const due = useTourDue(firsts, { touring: Boolean(tour), onStart: useCallback(() => setTour("first"), []) });
  // (Before the first tour the card isn't there yet: one thing at a time.)
  const want = Boolean(firsts.together && !due && tour !== "first" && (firsts.show || firsts.early || firsts.need));
  const place = usePlace(want, { path: pathname, covered: sheet });
  const box = useRef(null);
  const tall = useRef(0);
  useLayoutEffect(() => {
    if (want && box.current) tall.current = box.current.offsetHeight;
  });
  if (!firsts.together) return null;
  const here = /^\/world(\/me)?\/?$/.test(pathname);
  return (
    <>
      {here && place && (
        <div ref={box} className="fs-place" style={want ? undefined : { height: tall.current }}>
          {want && <Card firsts={firsts} quiet={Boolean(tour)} onOpen={open} />}
        </div>
      )}
      <Suspense fallback={null}>
        {asked && <MovingIn open={sheet} firsts={firsts} onClose={() => setSheet(false)} />}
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
