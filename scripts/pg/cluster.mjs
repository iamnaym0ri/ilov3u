// A throwaway PostgreSQL cluster for the tests that need real Postgres (several connections at
// once; PGlite has one). It runs from the binaries in ILOV3U_PG_BIN (a PostgreSQL bin folder with
// initdb, pg_ctl and postgres), in a new temp folder, on 127.0.0.1 and a free port, with trust auth
// for that address only, and is stopped and deleted by `stop()`. Nothing is installed or kept.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/** The PostgreSQL bin folder, or a clear error saying how to give one. */
export function postgresBin() {
  const bin = process.env.ILOV3U_PG_BIN;
  if (!bin || !existsSync(path.join(bin, "initdb")) || !existsSync(path.join(bin, "pg_ctl"))) {
    throw new Error("These tests need real PostgreSQL: set ILOV3U_PG_BIN to its bin folder (initdb, pg_ctl, postgres).");
  }
  return bin;
}

/** Starts a fresh cluster: { url, version, stop() }. */
export async function startCluster() {
  const bin = postgresBin();
  const dir = await mkdtemp(path.join(tmpdir(), "ilov3u-pg-"));
  const data = path.join(dir, "data");
  const quiet = { stdio: ["ignore", "ignore", "pipe"] };
  execFileSync(path.join(bin, "initdb"), ["-D", data, "-U", "postgres", "-A", "trust", "--no-sync", "-E", "UTF8", "--locale=C"], quiet);
  const port = await freePort();
  const options = `-p ${port} -k ${dir} -c listen_addresses=127.0.0.1 -c fsync=off -c max_connections=20`;
  execFileSync(path.join(bin, "pg_ctl"), ["-D", data, "-l", path.join(dir, "log"), "-w", "-o", options, "start"], quiet);
  const version = execFileSync(path.join(bin, "postgres"), ["--version"]).toString().trim();
  let stopped = false;
  return {
    url: `postgres://postgres@127.0.0.1:${port}/postgres`,
    version,
    async stop() {
      if (stopped) return;
      stopped = true;
      try {
        execFileSync(path.join(bin, "pg_ctl"), ["-D", data, "-m", "fast", "-w", "stop"], quiet);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    },
  };
}
