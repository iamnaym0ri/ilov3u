#!/usr/bin/env node
// An App Review invite (phase 6b; docs/deploy.md, "App Review"). On the demo phone, signed in as the
// demo account, make an ordinary invite and copy its link. Then, on the laptop:
//
//   node review-invite.mjs 'https://ilov3u.love/pair#…'
//
// It works out the invite's id from the link here (the secret after `#` never leaves this machine)
// and asks the server, with the ops key, to keep that invite open 14 days instead of 24 hours. It
// stays single use. Put the link in App Review's notes; keep the demo phone open on the charger so
// it finishes the pairing when the reviewer accepts. Needs ILOV3U_OPS_KEY in the terminal (ops.mjs).
import { createHmac } from "node:crypto";
import { isMain, opsCall } from "./ops.mjs";

const SECRET = /^[A-Za-z0-9_-]{16,64}$/;

/** HKDF-SHA256 with an empty salt (RFC 5869), as the core derives the invite's keys. */
function hkdf(ikm, info, length) {
  const prk = createHmac("sha256", Buffer.alloc(32)).update(ikm).digest();
  let block = Buffer.alloc(0);
  const out = [];
  for (let i = 1; Buffer.concat(out).length < length; i += 1) {
    block = createHmac("sha256", prk).update(Buffer.concat([block, Buffer.from(info, "utf8"), Buffer.from([i])])).digest();
    out.push(block);
  }
  return Buffer.concat(out).subarray(0, length);
}

/** The invite id (32 hex characters) for a link, or null for anything that isn't an invite link. */
export function inviteIdOf(link) {
  let url;
  try {
    url = new URL(String(link).trim());
  } catch {
    return null;
  }
  const isLink = (url.protocol === "https:" && url.pathname === "/pair") || (url.protocol === "ilov3u:" && /^\/?\/?pair$/.test(url.host + url.pathname));
  const secret = url.hash.replace(/^#/, "");
  if (!isLink || !SECRET.test(secret)) return null;
  const bytes = Buffer.from(secret, "base64url");
  if (bytes.length !== 16) return null;
  return hkdf(bytes, "ilov3u/invite/v1 id", 16).toString("hex");
}

if (isMain(import.meta.url)) {
  const id = inviteIdOf(process.argv[2]);
  if (!id) {
    console.error("Give the invite link the app made (https://ilov3u.love/pair#…), in quotes.");
    process.exit(2);
  }
  try {
    const { status, data } = await opsCall("review-invites", { id });
    if (status === 201) console.log(`The invite stays open until ${data.expiresAt}, for one use.`);
    else console.error(data?.message ?? `The server answered ${status}.`);
    process.exit(status === 201 ? 0 : 1);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
