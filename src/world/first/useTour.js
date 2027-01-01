// When the tour begins by itself: once, for somebody who just came in, when they stand on home with nothing else going on, and never
// before iOS has asked its own question about notifications (lib/pushQuestion.js), so the two can't cover each other.
import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { usePrefs, useSetPrefs } from "../../lib/days.js";
import { LOOK_FIRST, pushNotAskedYet } from "../../lib/pushQuestion.js";
import { openingShown } from "../../shared/opening/index.js";
import { keep, useKept } from "./kept.js";
import { tourDue } from "./steps.js";

/** How long the page just stands there first, and how long iOS's question is waited for at most (it may never come: no service). */
const SETTLE = 1600;
const PUSH_MOST = LOOK_FIRST + 15_000;

/** Nothing on the screen but the page itself. */
const calm = () =>
  !document.hidden &&
  !openingShown() &&
  !document.querySelector(".jy, .app-lock, [aria-modal='true']") &&
  !document.documentElement.classList.contains("edit-sheet-open") &&
  !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? "");

/** Starts it when its moment is there (`onStart`), and says whether it's still to come: until then the card waits too. */
export function useTourDue(firsts, { touring, onStart }) {
  const { pathname, search } = useLocation();
  const kept = useKept();
  const prefs = usePrefs({ enabled: firsts.together }).data ?? null;
  const save = useSetPrefs();
  const since = useRef(0); // when home was first seen without anything over it
  const due = Boolean(prefs) && firsts.show === "list" && tourDue({ now: Date.now(), cameAt: firsts.cameAt, seen: Boolean(kept.tour), gone: prefs?.hints?.tour === true });
  const home = /^\/world\/?$/.test(pathname) && !/[?&](at|edit|whose)=/.test(search); // (not where a notification or a step has just brought them)
  // (However it began: it was seen, on all of this person's phones. Killing the app in the middle is an answer too.)
  useEffect(() => {
    if (!touring || kept.tour) return;
    keep({ tour: Date.now() });
    if (prefs?.hints?.tour !== true) save.mutate({ hints: { tour: true } });
  }, [touring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!due || !home || touring) return undefined;
    since.current = 0;
    let asked = null; // (true once iOS has had its answer)
    const look = async () => {
      if (!calm()) return void (since.current = 0);
      since.current ||= performance.now();
      const for_ = performance.now() - since.current;
      asked ||= !(await pushNotAskedYet().catch(() => false));
      if (for_ > SETTLE && (asked || for_ > PUSH_MOST) && calm()) onStart();
    };
    const timer = setInterval(look, 400);
    return () => clearInterval(timer);
  }, [due, home, touring, onStart]);
  return due;
}
