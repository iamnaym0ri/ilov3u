#!/usr/bin/env node
// Before the App Store submission (not TestFlight uploads; docs/LAUNCH-CHECKLIST.md step 1): the
// release can't go out while the legal pages aren't published. It stops unless
//   - https://ilov3u.love/privacy, /terms and /support each answer 200 (a 503 means a LEGAL_* value
//     is unset: docs/deploy.md), and
//   - the app's own pages (GET /api/pages/:name/text, what the legal sheet in the app loads) answer
//     200 with the same version as the website's page (its <meta name="ilov3u-page-version">), so the
//     app and the site show the same text.
// Read-only: three pages and three texts, nothing else.
//
//   node scripts/check-store-ready.mjs [--base https://ilov3u.love]

import { pathToFileURL } from "node:url";

export const STORE_PAGES = Object.freeze(["privacy", "terms", "support"]);
export const DEFAULT_BASE = "https://ilov3u.love";

/** The version a website page carries, or null. */
export function pageVersion(html) {
  return /<meta name="ilov3u-page-version" content="([0-9a-f]{8,64})">/.exec(String(html ?? ""))?.[1] ?? null;
}

/** Every reason the store release must wait (empty: ready). `fetchImpl` is for the tests. */
export async function storeReadyProblems({ base = DEFAULT_BASE, fetchImpl = globalThis.fetch } = {}) {
  const problems = [];
  const get = async (path, accept) => {
    try {
      const response = await fetchImpl(new URL(path, base), { headers: { Accept: accept }, redirect: "manual" });
      return { status: response.status, body: await response.text() };
    } catch (error) {
      return { status: 0, body: "", error: error?.message ?? String(error) };
    }
  };
  for (const name of STORE_PAGES) {
    const page = await get(`/${name}`, "text/html");
    if (page.status !== 200) {
      problems.push(`/${name} answered ${page.status || page.error}, not 200${page.status === 503 ? " (a LEGAL_* value is unset: docs/deploy.md)" : ""}`);
      continue;
    }
    const version = pageVersion(page.body);
    if (!version) {
      problems.push(`/${name} carries no page version`);
      continue;
    }
    const text = await get(`/api/pages/${name}/text`, "application/json");
    let data = null;
    try {
      data = JSON.parse(text.body);
    } catch {}
    if (text.status !== 200 || !data || typeof data.text !== "string" || !data.text) problems.push(`the app's ${name} page (/api/pages/${name}/text) answered ${text.status || text.error}, not 200 with its text`);
    else if (data.version !== version) problems.push(`the app's ${name} page is version ${data.version ?? "(none)"}, the website's ${version}`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const at = process.argv.indexOf("--base");
  const base = at > 0 ? process.argv[at + 1] : DEFAULT_BASE;
  const problems = await storeReadyProblems({ base });
  if (problems.length) {
    console.error(`Not ready for the App Store: the legal pages aren't all published on ${base}.`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(`Ready: /privacy, /terms and /support answer 200 on ${base}, and the app's pages load the same versions.`);
}
