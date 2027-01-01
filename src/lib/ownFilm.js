// The shrine's own film from the moment it was chosen in the app (round 13). iOS's picker gives it to the phone, which makes
// it small and silent, seals it and puts it up by itself (lib/sendJobs.js); its bytes don't come through the page. Here is
// what the shrine and its editor show of it meanwhile: its picture at once, the finished film as soon as it's made (about 6 MB,
// read once), and the same one on when the look names the item it became, so nothing blinks.
import { useSyncExternalStore } from "react";
import { BACKDROP_VIDEO_SECONDS } from "../../shared/shrine.js";
import { useFilmBytes } from "./filmBytes.js";
import { itemOf, pickOf, stageUrl } from "./media.js";
import { dropPick, heardOf, itemOfJob, letJobGo, onFilm, onPick, retryJob, sendJob } from "./sendJobs.js";

/** The last few, by their pick: `{ id, still, url, progress, failed, item, was }`. Changed only by making a new one. */
const films = new Map();
const ears = new Set();
const listen = (fn) => {
  ears.add(fn);
  return () => ears.delete(fn);
};
const change = (id, news) => {
  films.set(id, { ...films.get(id), ...news });
  ears.forEach((fn) => fn());
};

async function read(id, address) {
  if (films.get(id).reads) return;
  films.get(id).reads = true;
  try {
    const response = await fetch(address);
    if (!response.ok) throw new Error(`film ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    if (films.has(id)) change(id, { url });
    else URL.revokeObjectURL(url);
  } catch {
    // Its picture stays, and once it went the film is read as any other.
  }
}

/** What the phone says of it, in the editor (a pick) or on its way (a file of a job). */
function take(id, { failed, picture, full, progress, isGood = false }) {
  const one = films.get(id);
  if (!one) return;
  if (failed) return change(id, { failed });
  // The one chosen before it, never saved: nobody needs it now that this one can be used.
  const before = isGood && one.was?.file?.pick;
  if (before) {
    dropPick(before);
    one.was = films.get(before)?.was ?? null;
  }
  if (picture !== one.still || progress !== one.progress) change(id, { still: picture ?? one.still, progress: progress ?? one.progress });
  if (full) read(id, full);
}
const ofPick = (a) => take(a.id, { failed: a.failed, picture: a.previewUrl, full: a.full, progress: a.getting ? (a.progress ?? 0) : 100, isGood: Boolean(a.width) });
const ofJob = (job) => job.files?.forEach((file) => take(file.id, { picture: file.thumb, full: file.full, progress: 100 }));
let listens = false;

function follow(id, was) {
  if (!listens) {
    listens = true;
    onPick(ofPick);
    onFilm(ofJob);
  }
  if (!films.has(id)) {
    films.set(id, { id, still: null, url: null, progress: 0, failed: null, item: null, was });
    // (Undo in the editor can bring back the one before; more than that nobody asks for.)
    const oldest = films.size > 3 ? films.keys().next().value : null;
    if (oldest) {
      if (films.get(oldest).url) URL.revokeObjectURL(films.get(oldest).url);
      films.delete(oldest);
    }
  }
}
/** One the picker has just given. `was`: what the editor goes back to if it can't be used. Gives the address the look names it by. */
export function filmPicked(attachment, was) {
  follow(attachment.id, was);
  ofPick(attachment);
  return stageUrl(attachment.id);
}
/** One still on its way from before the app was closed. Gives its pick. */
export function filmWaiting(job) {
  const { pick } = typeof job.note === "string" ? JSON.parse(job.note || "{}") : (job.note ?? {});
  follow(pick, null);
  ofJob(job);
  return pick;
}

/** Once its picture is there, or `ms` have gone by: why it can't be used, or null. */
export const filmSeen = (id, ms) =>
  new Promise((done) => {
    const timer = setTimeout(end, ms);
    ears.add(look);
    function end() {
      clearTimeout(timer);
      ears.delete(look);
      done(films.get(id)?.failed ?? null);
    }
    function look() {
      const one = films.get(id);
      if (!one || one.still || one.failed) end();
    }
    look();
  });

const filmOf = (src) => {
  const id = pickOf(src);
  if (id) return films.get(id) ?? null;
  const item = films.size ? itemOf(src) : null;
  return (item && [...films.values()].find((one) => one.item === item && one.url)) || null;
};
/**
 * What to show for a film's address: `film` for a <video> (null until it can be played), and for one that was just chosen its
 * picture, how far it is, and why it can't be used.
 */
export function useOwnFilm(src, on = true) {
  const one = useSyncExternalStore(listen, () => (on ? filmOf(src) : null), () => null);
  const stored = useFilmBytes(src, on && !one && !pickOf(src));
  return one ? { id: one.id, film: one.url, still: one.still, progress: one.progress, failed: one.failed, was: one.was } : { film: stored, still: null, progress: 100, failed: null };
}

const FEW = `a video here can be up to ${BACKDROP_VIDEO_SECONDS} seconds ♡ trim it in Photos, then choose it again`;
/** Why it can't be used, in words. */
export const filmTrouble = (why) => ({ long: FEW, disk: "your phone is full just now" })[why] ?? "that video didn’t open. try another one?";
/** Trying again wouldn't help with these. */
const FINAL = ["long", "big", "unread", "lost"];

/** On its way: `itemRef()` gives `media:<item id>` (null: not wanted any more). Asked again after it failed, it tries again. */
export function sendFilm(clientId, { pick, isThere = false } = {}) {
  let sent = isThere;
  let failed = false;
  return async function itemRef() {
    try {
      if (!sent) {
        const gone = films.get(pick)?.failed;
        if (gone) throw Object.assign(new Error("It can't be used"), { why: gone });
        await sendJob({ clientId, kind: "media", body: { clientId }, note: { what: "backdrop", pick }, files: [{ id: pick, type: "video", previewUrl: films.get(pick)?.still ?? null }] });
        sent = true;
      } else if (failed) await retryJob(clientId);
      failed = false;
      return await itemOfJob(clientId);
    } catch (error) {
      failed = true;
      const why = error?.why ?? (error?.code === "bad_input" ? "lost" : error?.code);
      if (!FINAL.includes(why)) throw error;
      letJobGo(clientId);
      throw Object.assign(error, { words: filmTrouble(why), isFinal: true });
    }
  };
}
/** The look names it as `ref` from now on: the phone may forget the job, and the page goes on with the film it has. */
export function filmKept(clientId, pick, ref) {
  if (films.has(pick)) change(pick, { item: itemOf(ref) });
  heardOf(clientId);
}
