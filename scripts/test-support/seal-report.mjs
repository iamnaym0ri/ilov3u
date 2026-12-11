// The tests' stand-in for the phone's report sealing (ios/Core/Sources/Ilov3uKit/ReportSeal.swift,
// the same format: core/vectors/report.json): reads the report JSON on stdin, seals it to the
// moderation public key given (base64url) with scripts/moderation/report-seal.mjs, prints base64.
//   node scripts/test-support/seal-report.mjs <public key> < report.json
import { sealReport } from "../moderation/report-seal.mjs";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
process.stdout.write(sealReport(process.argv[2], JSON.parse(Buffer.concat(chunks).toString("utf8"))).toString("base64"));
