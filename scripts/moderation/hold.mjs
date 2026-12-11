#!/usr/bin/env node
// Legal holds (phase 6b; server/lib/holds.js): moderation's own flag on a space or an account.
//
//   node hold.mjs --list
//   node hold.mjs --report <report id> --reason ncmec     the report's space and the person reported;
//                                                        copies the reported items and their files
//   node hold.mjs --space <space id> --reason other
//   node hold.mjs --account <account id> --reason law_enforcement
//   node hold.mjs --release <hold id>
//
// While a hold is active the space isn't deleted after its 7 days, and the account's last deletion
// step waits. The copies of the reported items stay a year from the placing (18 U.S.C. 2258A),
// whatever happens to the space or the account; releasing early doesn't shorten that.
// Needs ILOV3U_OPS_KEY in the terminal (ops.mjs). Reasons: ncmec, law_enforcement, other.
import { isMain, opsCall } from "./ops.mjs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The request one command line makes: { route, body } (body undefined for a GET). */
export function holdRequest(args) {
  const value = (flag) => {
    const at = args.indexOf(flag);
    return at >= 0 ? args[at + 1] : undefined;
  };
  if (args.includes("--list")) return { route: "holds", body: undefined };
  const release = value("--release");
  if (release !== undefined) {
    if (!UUID.test(release)) throw new Error("--release needs a hold id");
    return { route: `holds/${release}/release`, body: {} };
  }
  const reason = value("--reason");
  if (!["ncmec", "law_enforcement", "other"].includes(reason)) throw new Error("--reason ncmec | law_enforcement | other");
  const body = { reason };
  for (const [flag, field] of [["--report", "reportId"], ["--space", "spaceId"], ["--account", "userId"]]) {
    const id = value(flag);
    if (id === undefined) continue;
    if (!UUID.test(id)) throw new Error(`${flag} needs an id`);
    body[field] = id;
  }
  if (!body.reportId && !body.spaceId && !body.userId) throw new Error("Name a --report, a --space or an --account");
  return { route: "holds", body };
}

if (isMain(import.meta.url)) {
  try {
    const { route, body } = holdRequest(process.argv.slice(2));
    const { status, data } = await opsCall(route, body);
    console.log(JSON.stringify(data, null, 2));
    process.exit(status < 300 ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
