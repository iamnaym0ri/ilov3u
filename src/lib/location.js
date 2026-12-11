// The phone's approximate location for distance (phase 5c, decision M6): the app's LocationPlugin
// (ios/App/App/LocationPlugin.swift) asks "while using the app" only, with approximate accuracy
// (NSLocationDefaultAccuracyReduced), and takes one fix when asked: never in the background, never
// a map. Without the app (the website) there's none.
import { registerPlugin } from "@capacitor/core";
import { isNativeApp } from "./native.js";

let plugin = null;
const native = () => (isNativeApp() ? (plugin ??= registerPlugin("AppLocation")) : null);

const unavailable = () => {
  const error = new Error("Location is only in the iPhone app.");
  error.code = "unavailable";
  return Promise.reject(error);
};

export const location = {
  /** { status: "notDetermined" | "denied" | "restricted" | "whenInUse", reduced: boolean } */
  status: () => native()?.status() ?? unavailable(),
  /** Asks for "while using the app" (once; after that, Settings decides): { granted, denied }. */
  request: () => native()?.request() ?? unavailable(),
  /** One approximate fix { lat, lon, accuracy } (`ask`: ask first when not yet decided). */
  current: ({ ask = false } = {}) => native()?.current({ ask }) ?? unavailable(),
};
