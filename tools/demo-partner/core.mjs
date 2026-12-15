// mochi's hands (#433): the core bridge (core-rpc, ilov3u's engine behind JSON lines) and the HTTP
// it needs, as the app's CoreHost does on a phone: the engine says which requests to make, this
// makes them against the API and hands each answer back. Media is sealed by the core and uploaded
// here, the same three steps as ios/Core/Sources/Ilov3uKit/CoreMedia.swift.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** The bridge process: `call(op, args)` resolves with its result. It's restarted if it dies. */
export function startCore(bin, { log = () => {} } = {}) {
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
        waiting.set(id, { resolve, reject });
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

/** The API as mochi's account: JSON calls with its session, refreshed when it runs out. */
export function apiFor(base, session, { save = () => {} } = {}) {
  const headers = () => ({ "x-ilov3u": "1", "content-type": "application/json", authorization: `Bearer ${session.access}`, "x-ilov3u-device": session.deviceId });
  async function refresh() {
    const res = await fetch(`${base}/auth/refresh`, { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json" }, body: JSON.stringify({ refreshToken: session.refresh }) });
    if (!res.ok) throw new Error(`refresh answered ${res.status}`);
    const a = await res.json();
    session.access = a.accessToken;
    session.refresh = a.refreshToken;
    save();
  }
  async function raw(method, p, body) {
    let res = await fetch(`${base}${p}`, { method, headers: headers(), body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    if (res.status === 401 && session.refresh) {
      await refresh();
      res = await fetch(`${base}${p}`, { method, headers: headers(), body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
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
      } catch {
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
    const put = await fetch(up.url, { method: up.method ?? "PUT", headers: up.headers ?? {}, body: readFileSync(sealed) });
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
