// mochi's hands: the core bridge (core-rpc, ilov3u's engine behind JSON lines) and the HTTP
// it needs, as the app's CoreHost does on a phone: the engine says which requests to make, this
// makes them against the API and hands each answer back. Media is sealed by the core and uploaded
// here, the same three steps as ios/Core/Sources/Ilov3uKit/CoreMedia.swift.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** Nothing waits for ever: a request, an upload, and an answer from the bridge (sealing a file is its longest). */
const REQUEST_MS = 20_000;
const UPLOAD_MS = 60_000;
const CORE_MS = 60_000;

/** The bridge process: `call(op, args)` resolves with its result. It's restarted if it dies, or if it stops answering. */
export function startCore(bin, { log = () => {}, patience = CORE_MS } = {}) {
  let child = null;
  let next = 1;
  const waiting = new Map();
  const boot = () => {
    child = spawn(bin, [], { stdio: ["pipe", "pipe", "inherit"] });
    createInterface({ input: child.stdout }).on("line", (text) => {
      let answer;
      try {
        answer = JSON.parse(text);
      } catch {
        return;
      }
      const w = waiting.get(answer.id);
      if (!w) return;
      waiting.delete(answer.id);
      if (answer.ok) w.resolve(answer.result);
      else w.reject(Object.assign(new Error(answer.error), { core: true }));
    });
    child.stdin.on("error", () => {}); // (a write to one that just died: its exit says the rest)
    child.on("error", (error) => log(`the core bridge can't start: ${error.message}`));
    child.on("exit", (code) => {
      log(`core bridge stopped (${code}); every open account is opened again on its next use`);
      for (const w of waiting.values()) w.reject(new Error("the core bridge stopped"));
      waiting.clear();
      child = null;
      onRestart?.();
    });
  };
  let onRestart = null;
  boot();
  return {
    call(op, args = {}) {
      if (!child) boot();
      const id = next++;
      return new Promise((resolve, reject) => {
        const late = setTimeout(() => {
          log(`the core bridge didn't answer "${op}" in ${patience / 1000} s: starting it again`);
          child?.kill("SIGKILL"); // (its exit turns everything that waits away)
        }, patience);
        late.unref?.();
        waiting.set(id, { resolve: (value) => (clearTimeout(late), resolve(value)), reject: (error) => (clearTimeout(late), reject(error)) });
        child.stdin.write(`${JSON.stringify({ id, op, ...args })}\n`);
      });
    },
    onRestart(fn) {
      onRestart = fn;
    },
    stop() {
      child?.kill();
    },
  };
}

/**
 * The API as mochi's account: JSON calls with its session, renewed when it runs out. `save` is called with each new one, to
 * be written down before anything else happens: an old one doesn't work twice. An answer that got lost is asked for again with
 * the same one; a session that's really over throws with `over: true`.
 */
export function apiFor(base, session, { save = () => {}, pause = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const headers = () => ({ "x-ilov3u": "1", "content-type": "application/json", authorization: `Bearer ${session.access}`, "x-ilov3u-device": session.deviceId });
  let renewing = null;
  async function renew() {
    for (let round = 0; ; round += 1) {
      let res;
      try {
        res = await fetch(`${base}/auth/refresh`, { method: "POST", signal: AbortSignal.timeout(REQUEST_MS), headers: { "x-ilov3u": "1", "content-type": "application/json" }, body: JSON.stringify({ refreshToken: session.refresh }) });
        if (res.status >= 500) throw new Error(`refresh answered ${res.status}`);
      } catch (error) {
        if (round >= 3) throw error;
        await pause(1000 * 2 ** round);
        continue;
      }
      if (!res.ok) throw Object.assign(new Error(`refresh answered ${res.status}`), { over: res.status === 401 || res.status === 403 || res.status === 404 });
      const a = await res.json();
      session.access = a.accessToken;
      session.refresh = a.refreshToken;
      save();
      return;
    }
  }
  /** One renewal at a time: two at once would use the same key twice. */
  const refresh = () => (renewing ??= renew().finally(() => (renewing = null)));
  const once = (method, p, body) => fetch(`${base}${p}`, { method, signal: AbortSignal.timeout(REQUEST_MS), headers: headers(), body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  async function raw(method, p, body) {
    let res = await once(method, p, body);
    if (res.status === 401 && session.refresh) {
      await refresh();
      res = await once(method, p, body);
    }
    return { status: res.status, bytes: Buffer.from(await res.arrayBuffer()) };
  }
  async function json(method, p, body) {
    const { status, bytes } = await raw(method, p, body);
    let data = null;
    try {
      data = JSON.parse(bytes.toString("utf8"));
    } catch {
      data = null;
    }
    return { status, data };
  }
  return { raw, json, refresh };
}

/** Runs the account's outbox until it's empty: each request in order, its answer handed back. */
export async function pump(core, acct, api) {
  for (let round = 0; round < 50; round++) {
    const requests = await core.call("requests", { acct });
    if (!requests.length) return;
    for (const r of requests) {
      let status = 0;
      let bytes = Buffer.alloc(0);
      try {
        ({ status, bytes } = await api.raw(r.method, r.path, r.body ?? null));
      } catch (error) {
        // Nobody answers: the core keeps it, sealed, and gives it out again after the next sync.
        if (error.over) throw error;
        status = 0;
      }
      await core.call("respond", { acct, rid: r.id, status, body: bytes.toString("base64") });
    }
  }
}

/**
 * Seals a file with the core, uploads it (POST /media, then the upload link) and returns its entry
 * for an item's media (`{ object, ref, ...extras }`).
 */
export async function upload(core, api, file, extras) {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "mochi-seal-"));
  try {
    const sealed = path.join(tmp, "sealed");
    const ref = await core.call("sealFile", { input: file, output: sealed });
    const size = statSync(sealed).size;
    const made = await api.json("POST", "/media", { size });
    if (made.status !== 200 || !made.data?.upload?.url) throw new Error(`POST /media answered ${made.status}`);
    const up = made.data.upload;
    const put = await fetch(up.url, { method: up.method ?? "PUT", signal: AbortSignal.timeout(UPLOAD_MS), headers: up.headers ?? {}, body: readFileSync(sealed) });
    if (!put.ok) {
      await api.json("DELETE", `/media/${made.data.id}`);
      throw new Error(`the upload answered ${put.status}`);
    }
    return { ...extras, object: made.data.id, ref };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** A file's bytes to a temporary path (for the assets read at start). */
export function tempCopy(bytes, name) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "mochi-asset-"));
  const file = path.join(dir, name);
  writeFileSync(file, bytes);
  return { file, done: () => rmSync(dir, { recursive: true, force: true }) };
}
