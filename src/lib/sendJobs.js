// Photos and films on their way, on the phone's side of the app (ios/App/App/SendPlugin.swift, "AppSend"; the bridge is
// in CONTRACT.md of round 13). iOS's own picker gives a pick per photo or film; the phone makes it small, seals it and
// sends it by itself, also while the app is left or closed. The page only draws: it hears how far each one is, and asks
// for the ones still on their way when it starts. A film's bytes never come to the page.
//
// Without the plugin (a browser, an app build before it) nothing here runs, and the chat goes the way it always did.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { PIECE, base64 } from "./media.js";

const plugin = registerPlugin("AppSend");
/** Whether this app sends photos and films by itself. */
export const sendsByItself = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppSend");

/** What's known of each pick in the tray, and of each message on its way, by its clientId (oldest first). */
const picks = new Map();
const jobs = new Map();
const heard = { pick: new Set(), job: new Set(), sent: new Set(), film: new Set() };
const tell = (what, value) => heard[what].forEach((fn) => fn(value));
const hear = (what, fn) => {
  heard[what].add(fn);
  return () => heard[what].delete(fn);
};
/** `fn(attachment | { id, failed: why })` whenever more is known of a photo or film in the tray. */
export const onPick = (fn) => hear("pick", fn);
/** `fn(job)` whenever a message on its way got further, and `fn({ clientId, id })` once it went. */
export const onJob = (fn) => hear("job", fn);
export const onSent = (fn) => hear("sent", fn);

/** A pick as the tray and the message draw it. */
export function attachmentOf(pick) {
  const picture = pick.thumb ?? null;
  return {
    id: pick.id,
    native: true,
    type: pick.type === "video" ? "video" : "image",
    getting: pick.state === "loading",
    progress: pick.progress ?? 0,
    ...(pick.width ? { width: pick.width, height: pick.height } : {}),
    ...(pick.duration ? { duration: pick.duration } : {}),
    ...(pick.mime ? { mime: pick.mime } : {}),
    previewUrl: picture,
    full: pick.full ?? null,
  };
}

const early = new Set(); // (said to have failed before the page knew of it)
function takePick(news) {
  if (news.state === "failed") {
    if (!picks.delete(news.id)) early.add(news.id);
    return tell("pick", { id: news.id, failed: news.why ?? "unread" });
  }
  const pick = { ...picks.get(news.id), ...news };
  // (Two events may cross: the ring in the tray never runs back.)
  pick.progress = Math.max(picks.get(news.id)?.progress ?? 0, news.progress ?? 0);
  picks.set(news.id, pick);
  return tell("pick", attachmentOf(pick));
}
function takeJob(news) {
  const was = jobs.get(news.clientId);
  if (!was) return; // (taken back a moment ago)
  const again = was.state === "failed" && news.state !== "failed";
  const job = { ...was, ...news, progress: again ? (news.progress ?? 0) : Math.max(was.progress ?? 0, news.progress ?? 0) };
  jobs.set(news.clientId, job);
  if (!job.kind) return tell("job", job);
  tell("film", job);
  if (job.state === "failed") answer(job.clientId);
}
const went = new Set();
function takeSent(news) {
  went.add(news.clientId);
  const job = jobs.get(news.clientId);
  if (job?.kind) {
    jobs.set(news.clientId, { ...job, id: news.id });
    return answer(news.clientId);
  }
  if (jobs.delete(news.clientId)) tell("sent", news);
}

let begun = null;
/** Once, before anything else: listens, and asks for what's still on its way from before (it knows it by then). */
export function begin() {
  if (!sendsByItself()) return Promise.resolve();
  return (begun ??= (async () => {
    await Promise.all([plugin.addListener("pick", takePick), plugin.addListener("job", takeJob), plugin.addListener("sent", takeSent)]);
    const { jobs: waiting = [] } = await plugin.start();
    // (One may have gone while the answer was on its way here.)
    for (const job of waiting) if (!jobs.has(job.clientId) && !went.has(job.clientId)) jobs.set(job.clientId, job);
  })().catch(() => {}));
}

/** The messages on their way, in the order they were sent. */
export const waitingJobs = () => [...jobs.values()].filter((job) => !job.kind);
export const jobOf = (clientId) => jobs.get(clientId) ?? null;

// ---------- the tray ----------

/**
 * iOS's picker: the chosen ones the moment it closes, in their order. Each says more of itself as it's got ready. `use`
 * "backdrop": for the shrine (a film of 15 seconds at most, made small and silent for it).
 */
export async function pickPhotos(limit, use = null) {
  await begin();
  const { picks: chosen = [] } = await plugin.pick({ limit, ...(use ? { use } : {}) });
  return chosen.filter((one) => !early.delete(one.id)).map((one) => {
    const pick = { state: "loading", ...one, ...picks.get(one.id) };
    picks.set(one.id, pick);
    return attachmentOf(pick);
  });
}

const isFilm = (file) => file.type.startsWith("video/") || /\.(mov|mp4|m4v)$/i.test(file.name ?? "");
/** A pasted or dropped file, handed over in small pieces: a pick like any other, there at once. */
export async function givePick(file) {
  await begin();
  const type = isFilm(file) ? "video" : "image";
  const { id } = await plugin.take({ type, mime: file.type });
  const pick = { id, type, state: "loading", ...picks.get(id) };
  picks.set(id, pick);
  (async () => {
    let at = 0;
    do {
      const piece = new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer());
      at += piece.length;
      await plugin.takePiece({ id, data: base64(piece), last: at >= file.size || !piece.length });
      if (!piece.length) break;
    } while (at < file.size);
  })().catch(() => {
    plugin.drop({ id }).catch(() => {});
    takePick({ id, state: "failed", why: "unread" });
  });
  return attachmentOf(pick);
}

/** Out of the tray: whatever ran for it stops. */
export function dropPick(id) {
  picks.delete(id);
  plugin.drop({ id }).catch(() => {});
}

// ---------- on its way ----------

/**
 * Hands a message to the phone, which has it for good once this resolves. `files`: its attachments in order; none: words
 * that go right behind the message before them. `note` comes back with the job as it is.
 */
export async function sendJob({ clientId, body, viewOnce = false, files = [], note = {}, at = Date.now(), kind = null }) {
  await begin();
  const job = {
    clientId, ...(kind ? { kind } : {}), body, viewOnce, note, at, state: "going", why: null, progress: 0,
    files: files.map((a) => ({ id: a.id, type: a.type, width: a.width, height: a.height, duration: a.duration, mime: a.mime, thumb: a.previewUrl, full: a.full, progress: 0 })),
  };
  jobs.set(clientId, job);
  try {
    await plugin.send({ clientId, body: JSON.stringify(body), viewOnce, files: files.map((a) => a.id), note: JSON.stringify(note), at, ...(kind ? { kind } : {}) });
  } catch (error) {
    jobs.delete(clientId);
    throw error;
  }
  files.forEach((a) => picks.delete(a.id));
}

export async function retryJob(clientId) {
  const job = jobs.get(clientId);
  if (job) jobs.set(clientId, { ...job, state: "going", why: null, progress: 0 });
  await plugin.retry({ clientId });
}

/** Taken back before it went. False: it had just gone. */
export async function takeBackJob(clientId) {
  jobs.delete(clientId);
  const { gone = true } = (await plugin.takeBack({ clientId }).catch(() => ({}))) ?? {};
  return gone;
}

// ---------- a film that isn't a message (the shrine's own, lib/ownFilm.js) ----------
// It goes the same way, but becomes an item of kind `media` that something else names. The phone keeps what it became until
// `heardOf`, so nothing is lost when the page or the app goes in between.

/** `fn(job)` whenever such a film got further. */
export const onFilm = (fn) => hear("film", fn);
export const filmJobs = () => [...jobs.values()].filter((job) => job.kind);

const waits = new Map(); // clientId -> those who wait for its item
const answer = (clientId) => {
  const all = waits.get(clientId) ?? [];
  waits.delete(clientId);
  all.forEach((go) => go());
};
/** `media:<item id>` once it went, null when it was taken back; throws an error with the phone's `why` when it couldn't. */
export async function itemOfJob(clientId) {
  for (;;) {
    const job = jobs.get(clientId);
    if (!job) return null;
    if (job.id) return `media:${job.id}`;
    if (job.state === "failed") throw Object.assign(new Error("It didn't go"), { why: job.why });
    await new Promise((go) => waits.set(clientId, [...(waits.get(clientId) ?? []), go]));
  }
}
/** What it became is written down: the phone may forget it. */
export function heardOf(clientId) {
  jobs.delete(clientId);
  plugin.heard({ clientId }).catch(() => {});
}
/** Not wanted any more. It may just have gone: then `itemOfJob` still says as what. */
export async function letJobGo(clientId) {
  const { gone = true } = (await plugin.takeBack({ clientId }).catch(() => ({}))) ?? {};
  if (!gone || jobs.get(clientId)?.id) return;
  jobs.delete(clientId);
  answer(clientId);
}
