// The weather's morning notifications are planned on the phone itself (ios/App/App/Mornings.swift, request
// 542), so the phone has to know this person's quiet hours: said when they're known and when they change.
import { useEffect } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";

let plugin = null;

export function useMorningQuiet(account) {
  const known = account !== undefined && account !== null;
  const start = account?.quietHours?.start ?? null;
  const end = account?.quietHours?.end ?? null;
  useEffect(() => {
    if (!known || !Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("AppWeather")) return;
    plugin ??= registerPlugin("AppWeather");
    plugin.quiet(start && end ? { start, end } : {}).catch(() => {});
  }, [known, start, end]);
}
