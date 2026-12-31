// The mark of everything the envelopes' pictures are made from: lab/lying.mjs writes it beside them, test-envelopes-lying.mjs compares.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
const at = new URL("../src/world/mail/envelopes/", import.meta.url);
export function drawingsMark() {
  const files = ["kit.jsx", "lying.jsx", "play.js", "noteActs.js", "letterActs.js", "notes.css", "letters.css", ...["notes", "letters"].flatMap((dir) => readdirSync(new URL(`${dir}/`, at)).sort().map((name) => `${dir}/${name}`))];
  const hash = createHash("sha256");
  for (const name of files) hash.update(`${name}\n${readFileSync(new URL(name, at), "utf8").replaceAll("\r\n", "\n")}`);
  return hash.digest("hex").slice(0, 16);
}
