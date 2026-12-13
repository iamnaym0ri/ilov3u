#!/usr/bin/env node
// Removes reported items (lists/100 A3; the legal audit's gap 1: the TAKE IT DOWN Act's 48 hours,
// Apple's guideline 1.2): `node remove.mjs <report id> <item id> [<item id>…]`, with ILOV3U_OPS_KEY
// in the terminal (ops.mjs).
//
// The server refuses any id the report didn't name, and a `minor_safety` report's until a hold has
// copied them (hold.mjs --report <id> --reason ncmec first). Each item goes the way its author's own
// delete does: a tombstone, its files gone from the store. Both phones drop it, its opened copies
// and its notification at their next sync. The action and its time are recorded with the report.
import { isMain, opsCall } from "./ops.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// An item id is the phone's own uuid (items.rs): checked here too, so a typo never reaches the server.
const ITEM = UUID;

/** The request one command line makes: { route, body }. */
export function removeRequest(args) {
  const [report, ...items] = args;
  if (!UUID.test(report ?? "") || !items.length || items.some((id) => !ITEM.test(id))) throw new Error("usage: remove.mjs <report id> <item id> [<item id>…]");
  return { route: `reports/${report}/remove`, body: { itemIds: [...new Set(items)] } };
}

if (isMain(import.meta.url)) {
  try {
    const { route, body } = removeRequest(process.argv.slice(2));
    const { status, data } = await opsCall(route, body);
    console.log(JSON.stringify(data, null, 2));
    process.exit(status < 300 ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
