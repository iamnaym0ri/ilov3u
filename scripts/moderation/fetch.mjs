// Reads one report, the sealed copies of its items and its files into a folder for read.mjs (an
// owner step, in the owner's own terminal, with the database address in DATABASE_URL; it only
// reads). Node's built-ins only (./pg.mjs, ./ops.mjs): this folder runs on its own.
//
//   node fetch.mjs --open                       (lists the open reports' ids and dates)
//   node fetch.mjs <report id> --out <folder>   (the report, its items and its files)
//   node fetch.mjs <report id> > report.json    (the report and its items only, as before)
//
// A report's files (phase 6a) are in the media store at reports/<id>, sealed by the reporter's phone
// under keys only the sealed report carries. Since phase 6d (QC6 F7) they come through the server's
// ops route, POST /api/admin/reports/<id>/files, which answers short download links (5 minutes): the
// storage's service-role key stays on the server. That needs ILOV3U_OPS_KEY in this terminal (and
// ILOV3U_API for another server), never printed. The folder gets report.json and files/<id>, each 0600.
import { createWriteStream, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { isMain, opsCall } from "./ops.mjs";
import { connect, uuidLiteral } from "./pg.mjs";

const OBJECT = /^[A-Za-z0-9_-]{22}$/;
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * One report as read.mjs takes it: { report, items, files }. An item gone from the space but kept by
 * a legal hold comes from the hold's copy (`held: true`). `db.query(sql)` gives rows; each
 * `files` entry is { id, size }, its bytes fetched by `fetchObject(path, destination)` into
 * `<outDir>/files/<id>` when `outDir` is given.
 */
export async function fetchReport(db, id, { outDir = null, fetchObject = null } = {}) {
  if (!UUID.test(id ?? "")) throw new Error("usage: fetch.mjs <report id> [--out <folder>] | --open");
  const [row] = await db.query(`select id, reporter_id, reported_id, space_id, reason, item_ids::text as item_ids, sealed, created_at, status from reports where id = ${uuidLiteral(id)}`);
  if (!row) throw new Error("no such report");
  const report = { ...row, item_ids: JSON.parse(row.item_ids ?? "[]") };
  const ids = Array.isArray(report.item_ids) ? report.item_ids.filter((item) => UUID.test(String(item))) : [];
  const items = ids.length && report.space_id
    ? (await db.query(
        `select id, version, author_user_id, author_device_id, ciphertext, commitment, deleted_at, viewed_at from sealed_items where space_id = ${uuidLiteral(report.space_id)} and id in (${ids.map(uuidLiteral).join(", ")})`,
      )).map((item) => ({ ...item, version: Number(item.version) }))
    : [];
  // A legal hold's copies (phase 6b, server/lib/holds.js): an item deleted (or its space gone) since
  // the hold was placed is read from the copy the hold kept, as it was then.
  const missing = ids.filter((item) => !items.some((row) => row.id === item && row.ciphertext));
  if (missing.length && report.space_id) {
    const held = await db.query(
      `select id, version, author_user_id, author_device_id, ciphertext, commitment, held_at from held_items where space_id = ${uuidLiteral(report.space_id)} and id in (${missing.map(uuidLiteral).join(", ")}) order by held_at desc`,
    );
    for (const id of missing) {
      const copy = held.find((row) => row.id === id);
      if (!copy) continue;
      const at = items.findIndex((row) => row.id === id);
      const entry = { id, version: Number(copy.version), author_user_id: copy.author_user_id, author_device_id: copy.author_device_id, ciphertext: copy.ciphertext, commitment: copy.commitment, deleted_at: null, viewed_at: null, held: true };
      if (at >= 0) items[at] = entry;
      else items.push(entry);
    }
  }
  const files = (await db.query(`select id, size from report_files where report_id = ${uuidLiteral(id)} order by created_at, id`))
    .filter((f) => OBJECT.test(f.id))
    .map((f) => ({ id: f.id, size: Number(f.size) }));
  if (outDir) {
    mkdirSync(path.join(outDir, "files"), { recursive: true, mode: 0o700 });
    for (const file of files) await fetchObject(`reports/${file.id}`, path.join(outDir, "files", file.id));
  }
  return { report, items, files };
}

/**
 * Downloads a report's files through the ops route's short links (QC6 F7): one call for the links,
 * then each file straight from the store, streamed to disk (0600). A link that has run out by the
 * time its file comes up is asked for again once. `call` is ops.mjs's opsCall (the ops key).
 */
export const opsLinks = ({ reportId, call = (route, body) => opsCall(route, body), fetchImpl = globalThis.fetch }) => {
  let links = null;
  const mint = async () => {
    const { status, data } = await call(`reports/${reportId}/files`, {});
    // Status only: never the key or a link.
    if (status !== 200 || !Array.isArray(data?.files)) throw new Error(`the server answered ${status} for the report's file links`);
    links = data.files;
  };
  return async (objectPath, destination) => {
    const id = objectPath.split("/").pop();
    if (!links) await mint();
    for (let attempt = 0; ; attempt++) {
      const file = links.find((f) => f.id === id);
      if (!file || typeof file.url !== "string") throw new Error("the server gave no link for one of the report's files");
      const response = await fetchImpl(file.url);
      if (response.ok && response.body) {
        await pipeline(Readable.fromWeb(response.body), createWriteStream(destination, { mode: 0o600 }));
        return;
      }
      if (attempt === 0 && [400, 401, 403].includes(response.status)) {
        await mint();
        continue;
      }
      throw new Error(`the store answered ${response.status} for a report file`);
    }
  };
};

function option(args, name) {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : null;
}

async function main(args) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Set DATABASE_URL in this terminal first (it isn't printed).");
    process.exit(2);
  }
  let db = null;
  try {
    db = await connect(url);
    if (args[0] === "--open") {
      const rows = await db.query("select id, reason, created_at from reports where status = 'open' order by created_at");
      for (const r of rows) console.log(`${r.id}  ${r.created_at}  ${r.reason}`);
      return;
    }
    const outDir = option(args, "--out");
    let fetchObject = null;
    if (outDir) {
      if (!process.env.ILOV3U_OPS_KEY) throw new Error("A report's files come through the server's ops route: set ILOV3U_OPS_KEY in this terminal first.");
      fetchObject = opsLinks({ reportId: args[0] });
    }
    const out = await fetchReport(db, args[0], { outDir, fetchObject });
    const json = JSON.stringify(out, null, 2);
    if (outDir) {
      writeFileSync(path.join(outDir, "report.json"), json, { mode: 0o600 });
      console.log(`Report ${out.report.id}: ${out.items.length} item(s), ${out.files.length} file(s) in ${outDir}`);
    } else {
      console.log(json);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    db?.end();
  }
}

if (isMain(import.meta.url)) await main(process.argv.slice(2));
