// Received photos and videos under the person's Sensitive Content Warnings (phase 6b, App Review
// guideline 1.2). The phone decides (CorePlugin.mediaSensitivity: Apple's SensitiveContentAnalysis,
// run on the phone): with the setting off, nothing is analysed and nothing is asked again this
// session; on, each of the partner's photos and videos is checked once, and a sensitive one shows
// blurred with a tap to view (src/world/chat/media.jsx). Nothing about it leaves the phone, and no
// answer is kept past the session.
import { MEDIA_SCHEME } from "./media.js";
import { coreAvailable, defaultCore } from "./core.js";

const PAGE_FILE = new RegExp(`^${MEDIA_SCHEME}://item/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:/(full|thumb)(?:/(\\d{1,2}))?)?$`, "i");

/** The file an app link names ({ item, role, part }), or null (a preview on this phone, a GIF's link). */
export function fileOf(url) {
  const m = typeof url === "string" ? PAGE_FILE.exec(url) : null;
  return m ? { item: m[1].toLowerCase(), role: m[2] === "thumb" ? "thumb" : "full", part: Number(m[3] ?? 0) } : null;
}

/**
 * `ask(file)` answers { policy: "off" | "on", blur } (the plugin's mediaSensitivity), or is null
 * where there's no app (the website). `known(url)` says what's known now: "show", "blur" or
 * "pending" (the page blurs while it waits); `check(url)` asks once per link and answers the same.
 */
export function createSensitivity(ask) {
  let policy = ask ? null : "off";
  const verdicts = new Map();
  const waiting = new Map();
  const known = (url, { mine = false } = {}) => {
    if (mine || policy === "off" || !fileOf(url)) return "show";
    return verdicts.get(url) ?? "pending";
  };
  const check = (url, options = {}) => {
    const now = known(url, options);
    if (now !== "pending") return Promise.resolve(now);
    if (!waiting.has(url)) {
      const asked = (async () => {
        try {
          const answer = await ask(fileOf(url));
          policy = answer?.policy === "on" ? "on" : "off";
          const verdict = policy === "on" && answer.blur ? "blur" : "show";
          verdicts.set(url, verdict);
          return verdict;
        } catch {
          // The setting known to be on: blurred (a tap still shows it). Otherwise this build's app
          // can't answer (an older one): nothing is analysed this session.
          if (policy === "on") {
            verdicts.set(url, "blur");
            return "blur";
          }
          policy = "off";
          return "show";
        } finally {
          waiting.delete(url);
        }
      })();
      waiting.set(url, asked);
    }
    return waiting.get(url);
  };
  return {
    get policy() {
      return policy;
    },
    known,
    check,
  };
}

let shared = null;
/** The app's: over the core's plugin in the iPhone app; on the website everything shows. */
export function sensitivity() {
  shared ??= createSensitivity(coreAvailable() ? (file) => defaultCore().mediaSensitivity(file) : null);
  return shared;
}
