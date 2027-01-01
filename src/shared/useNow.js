// The time, for what shows it: a clock, the light of the day, a pet's hunger.
//
// A section that isn't on screen keeps its page but not its timers (KeptTabs.jsx): its clocks stand. Back after five minutes, they'd
// show the old time until their next look. So they look once as the page is back: when all stands, not in the middle of the movement.
import { useEffect, useRef, useState } from "react";
import { gliding, onStands } from "./glide.js";

const minute = (ms) => Math.floor(ms / 60_000);

/** Calls `tell(ms)` every `every` ms while the app is in front, and at once (or when all stands) if it's a later minute than `told`. Returns how to stop it. */
export function followTime(tell, every, told) {
  const look = () => void (document.hidden || tell(Date.now()));
  let quit = () => {};
  const catchUp = () => (quit(), minute(Date.now()) !== minute(told) && look());
  if (gliding()) quit = onStands(catchUp);
  else catchUp();
  const timer = setInterval(look, every);
  document.addEventListener("visibilitychange", look);
  return () => (quit(), clearInterval(timer), document.removeEventListener("visibilitychange", look));
}

/** Now, looked at every `every` ms. */
export function useNow(every) {
  const [now, setNow] = useState(() => Date.now());
  const told = useRef(now);
  useEffect(() => followTime((ms) => setNow((told.current = ms)), every, told.current), [every]);
  return now;
}
