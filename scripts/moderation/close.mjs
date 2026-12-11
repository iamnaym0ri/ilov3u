#!/usr/bin/env node
// Closes a report once it's dealt with (phase 6d, QC6 F8): `node close.mjs <report id>`, with
// ILOV3U_OPS_KEY in the terminal (ops.mjs). The server records when; 2 years later the daily job
// deletes the report, its files' rows and the stored files, unless a legal hold still names it (the
// privacy policy's "2 years after we close the case"). Closing again keeps the first date. Delete
// the report's folder on this laptop (fetch.mjs --out) when you close it.
import { isMain, opsCall } from "./ops.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The request one command line makes: { route, body }. */
export function closeRequest(args) {
  const [id] = args;
  if (!UUID.test(id ?? "")) throw new Error("usage: close.mjs <report id>");
  return { route: `reports/${id}/close`, body: {} };
}

if (isMain(import.meta.url)) {
  try {
    const { route, body } = closeRequest(process.argv.slice(2));
    const { status, data } = await opsCall(route, body);
    console.log(JSON.stringify(data, null, 2));
    process.exit(status < 300 ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
