// Which Home Screen widgets this phone's app has (ios/App/App/ToolsPlugin.swift widgetKinds), so the page about them shows no other. An app
// from before it has no such method, and the website no widgets at all: an empty list.
import { Capacitor, registerPlugin } from "@capacitor/core";

export const LATEST = "LatestFromThemWidget";
export const widgetKindsKey = ["widgetKinds"];
let plugin = null;

export async function widgetKinds() {
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("AppTools")) return [];
  try {
    const { kinds } = await (plugin ??= registerPlugin("AppTools")).widgetKinds();
    return Array.isArray(kinds) ? kinds.filter((kind) => typeof kind === "string") : [];
  } catch {
    return [];
  }
}
