// Which signals the Home Screen widget shows (round 7): four on the small one, six on the wide one, in the order they're
// chosen here. This phone's own choice, kept in the App Group by AppTools (ios/App/App/ToolsPlugin.swift) as ids only: a key
// of shared/taps.js, or the id of one the two of them made. An app from before it has no such method: null, and nothing asks.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { WIDGET_SIZES, listOf } from "./widgetPlaces.js";

export { WIDGET_SIZES, placesOf, putIn } from "./widgetPlaces.js";
export const widgetSignalsKey = ["widgetSignals"];
let plugin = null;
const native = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppTools");
const clean = (said) => (said && (Array.isArray(said.four) || Array.isArray(said.six)) ? { four: listOf(said.four, 4), six: listOf(said.six, 6) } : null);

/** { four, six }: what was chosen (empty: nothing yet); null where the app can't. */
export async function widgetSignals() {
  if (!native()) return null;
  try {
    return clean(await (plugin ??= registerPlugin("AppTools")).widgetSignals());
  } catch {
    return null;
  }
}

/** Keeps one size's choice; the widget shows it at once. */
export async function setWidgetSignals(size, ids) {
  return clean(await (plugin ??= registerPlugin("AppTools")).setWidgetSignals({ [size]: listOf(ids, WIDGET_SIZES[size]) }));
}
