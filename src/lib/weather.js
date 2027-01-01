// The weather over each of them (round 4), for the distance card on Us. Each phone asks Apple's WeatherKit about its own
// rough place (the app's WeatherPlugin, "AppWeather") and hands the answer to the partner sealed: it rides in this
// person's own `distance` item, so it comes and goes with the "show it" switch, asks for no push, and our server never
// sees it. A phone that doesn't know the field leaves it alone.
//
//   distance   { on, setAt, unavailable?, weather?: { sky, wind, temp, at } }
//     sky   one of SKIES      wind   0 still, 1 a breeze, 2 windy, 3 a storm of wind
//     temp  whole °C          at     seconds, when Apple said so
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { registerPlugin } from "@capacitor/core";
import { DISTANCE, newestDistance } from "../../shared/distance.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore, useSame } from "./fromStore.js";
import { soonest } from "./moments.js";
import { isNativeApp } from "./native.js";
import { regionState } from "./region.js";

export const SKIES = Object.freeze(["clear", "partly", "cloud", "fog", "drizzle", "rain", "storm", "snow", "sleet"]);
/** Older than this it's left out: the sky itself goes on by the clock. */
export const WEATHER_OLD_MS = 3 * 3_600_000;
/** And asked for again after this, when the app is opened or comes back. */
export const WEATHER_AGAIN_MS = 45 * 60_000;
export const COLD = 5;
export const HOT = 30;
const weatherKey = ["core", "weather"];

/** A weather as it's kept, or null when it isn't one. */
export function weatherOf(raw) {
  if (!raw || !SKIES.includes(raw.sky)) return null;
  const [temp, at] = [Number(raw.temp), Number(raw.at)];
  if (raw.temp == null || !Number.isFinite(temp) || Math.abs(temp) > 70 || !Number.isFinite(at) || at <= 0) return null;
  return { sky: raw.sky, wind: Math.min(3, Math.max(0, Math.round(Number(raw.wind)) || 0)), temp: Math.round(temp), at: Math.floor(at) };
}
/** Each one's newest, when it isn't too old: `{ mine, theirs }`. Only while both of them show the distance. */
export function weathersOf(items, now = Date.now()) {
  const own = [newestDistance(items, "mine"), newestDistance(items, "theirs")];
  if (!own.every((item) => item?.body?.on === true)) return { mine: null, theirs: null };
  const [mine, theirs] = own.map((item) => weatherOf(item.body.weather)).map((w) => (w && now - w.at * 1000 < WEATHER_OLD_MS && w.at * 1000 - now < 600_000 ? w : null));
  return { mine, theirs };
}

// ---------- the phone's own ----------

let plugin = null;
const native = () => (isNativeApp() ? (plugin ??= registerPlugin("AppWeather")) : null);
const UNIT = "ilov3u:fahrenheit";

/** Whether this phone shows temperatures in °F (its own setting, as the last answer said). */
export function fahrenheitHere() {
  try {
    return globalThis.localStorage?.getItem(UNIT) === "1";
  } catch {
    return false;
  }
}
/** "4°", in the phone's own unit. */
export const degrees = (temp, fahrenheit = fahrenheitHere()) => `${fahrenheit ? Math.round(temp * 1.8 + 32) : temp}°`.replace("-", "−");

/** What it's like here now: `{ sky, wind, temp, at }`, or null (an older build, no location, no answer). */
export async function weatherHere() {
  const answer = await Promise.resolve(native()?.now?.()).catch(() => null);
  if (typeof answer?.fahrenheit === "boolean") {
    try {
      localStorage.setItem(UNIT, answer.fahrenheit ? "1" : "0");
    } catch {
      // Storage refused: °C until the next answer.
    }
  }
  return weatherOf(answer);
}

let sharing = null;
/** With distance on for both: this phone's weather goes into its own item again when it's getting old. One at a time: asked again while
 * Apple is still answering (as the app opens, and a moment later as it's known that both show it), it's the same answer. */
export const shareWeatherNow = (now = Date.now()) => (sharing ??= shareWeather(now).finally(() => (sharing = null)));
async function shareWeather(now) {
  if (!coreAvailable() || !(await regionState()).distanceAllowed) return { shared: false, reason: "region" };
  const core = defaultCore();
  const items = await core.items({ kinds: [DISTANCE] });
  const mine = newestDistance(items, "mine");
  if (mine?.body?.on !== true || newestDistance(items, "theirs")?.body?.on !== true) return { shared: false, reason: "off" };
  const had = weatherOf(mine.body.weather);
  if (had && now - had.at * 1000 < WEATHER_AGAIN_MS) return { shared: false, reason: "fresh" };
  const weather = await weatherHere();
  if (!weather) return { shared: false, reason: "unavailable" };
  // (Asked again: the switch may have been turned off while Apple was answering.)
  const still = newestDistance(await core.items({ kinds: [DISTANCE] }), "mine");
  if (still?.id !== mine.id || still.body?.on !== true) return { shared: false, reason: "off" };
  await core.edit(still.id, { ...still.body, weather });
  return { shared: true };
}

/** The morning notes (below): planned anew by this phone while both show the distance, taken away when either stops. */
async function planMornings() {
  const phone = native();
  if (!phone || !coreAvailable()) return;
  const items = await defaultCore().items({ kinds: [DISTANCE] });
  const on = (await regionState()).distanceAllowed && bothShow(items);
  await phone.mornings({ on, cold: MORNING.cold, hot: MORNING.hot });
}

/** Whether both of them show the distance. */
export const bothShow = (items) => ["mine", "theirs"].every((who) => newestDistance(items, who)?.body?.on === true);

/** While the app is in front: when it opens, whenever it comes back and once both show the distance (never in the background). */
export function useShareWeather(active) {
  const queryClient = useQueryClient();
  const { data: both } = useQuery({
    queryKey: ["core", "weather-both"],
    enabled: Boolean(active) && coreAvailable(),
    ...fromStore([DISTANCE]),
    queryFn: async () => bothShow(await defaultCore().items({ kinds: [DISTANCE] })),
  });
  useEffect(() => {
    if (!active || !coreAvailable()) return undefined;
    let stopped = false;
    const run = () => {
      if (document.hidden) return;
      shareWeatherNow()
        .catch(() => null)
        .then((done) => !stopped && done?.shared && queryClient.invalidateQueries({ queryKey: weatherKey }));
      planMornings().catch(() => {});
    };
    run();
    document.addEventListener("visibilitychange", run);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", run);
    };
  }, [active, both, queryClient]);
}

/** Apple's own mark and its legal page, which must stand wherever its weather is shown: `{ mark: { light, dark }, legal }` or null. */
export const useWeatherMark = () =>
  useQuery({ queryKey: ["weather-mark"], enabled: isNativeApp(), staleTime: 86_400_000, meta: { persist: false }, queryFn: () => Promise.resolve(native()?.attribution?.()).then((said) => (said?.mark?.light ? said : null), () => null) }).data ?? null;

const NONE = Object.freeze({ mine: null, theirs: null });
/** `{ mine, theirs }`: each `{ sky, wind, temp, at }`, or null when there's none that's fresh enough. */
export function useWeather() {
  const { data } = useQuery({
    queryKey: weatherKey,
    enabled: coreAvailable(),
    ...fromStore([DISTANCE], { next: ({ mine, theirs }, at) => soonest([mine, theirs].map((one) => (one ? one.at * 1000 + WEATHER_OLD_MS : 0)), at) }),
    queryFn: async () => weathersOf(await defaultCore().items({ kinds: [DISTANCE] })),
  });
  return useSame(data ?? NONE);
}

// ---------- kind words ----------

/** "cold", "hot" or null. */
export const feltAs = (weather) => (!weather ? null : weather.temp <= COLD ? "cold" : weather.temp >= HOT ? "hot" : null);

/** What "tell them to stay warm" says in the chat, a different one each day. */
export const TELL = Object.freeze({
  cold: ["stay warm today, okay? ♡", "thick socks today, please ♡", "wear the big scarf for me ♡", "come home warm ♡"],
  hot: ["stay cool today, okay? ♡", "drink some water for me ♡", "find some shade today, please ♡", "no melting, i need you whole ♡"],
});
export const tellWords = (felt, now = Date.now()) => TELL[felt][Math.floor(now / 86_400_000) % TELL[felt].length];

/**
 * A person's own phone in the morning, when their day will be cold (5° or less at its warmest before noon) or hot (30° or
 * more). The iPhone part (AppWeather.mornings) plans it for the next mornings and takes the next line of the list each time
 * (never the same twice in a row). No number: Apple's degrees are only shown with Apple's weather mark, and a notification has none.
 */
export const MORNING = Object.freeze({
  cold: ["it’s a cold one this morning. stay warm ♡", "cold today. scarf weather, love", "brr. something warm in your hands first?", "cold outside. two pairs of socks, nobody will know", "a cold one today. come home warm ♡", "cold this morning. the big coat has been waiting for this"],
  hot: ["it’ll be hot today. stay cool ♡", "a warm day ahead. drink some water before you go", "a hot one today. walk on the shady side", "hot later. ice cream counts as lunch today", "sunny and hot. don’t forget your hat, love", "hot today. slow steps, cold drinks ♡"],
});
