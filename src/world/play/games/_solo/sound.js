// One sound switch for every solo game. The three shelves each kept their own (and still do, under
// the names they always had, so an older version of the app reads them right): off in one is off here,
// and a tap on the switch writes all of them. (The luck shelf kept its own for the phone, not the person.)
import { useSyncExternalStore } from "react";
import { localStore } from "../../../../lib/deviceUser.js";

const read = (key) => {
  try {
    return localStore.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStore.setItem(key, value);
  } catch {
    // It just isn't remembered.
  }
};

const luck = (value) => {
  try {
    return value ? localStorage.setItem("ilov3u:luck-sound", value) : localStorage.getItem("ilov3u:luck-sound");
  } catch {
    return null;
  }
};

const listeners = new Set();
export const soundOn = () => luck() !== "off" && read("ilov3u:brain:sound") !== "false" && read("ilov3u:dex:sound") !== "0" && read("ilov3u.pastime.muted") !== "true";
export function setSound(on) {
  write("ilov3u:brain:sound", on ? "true" : "false");
  write("ilov3u:dex:sound", on ? "1" : "0");
  write("ilov3u.pastime.muted", on ? "false" : "true");
  luck(on ? "on" : "off");
  listeners.forEach((hear) => hear(on));
}
export function onSound(hear) {
  listeners.add(hear);
  return () => listeners.delete(hear);
}
export const useSound = () => useSyncExternalStore(onSound, soundOn, () => true);
