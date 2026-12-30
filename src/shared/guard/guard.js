// What the guards (Guard.jsx) decide, apart from the page so it can be tested: node --test scripts/test-guard.mjs

const KEY = "ilov3u:wobbly"; // when the whole app last had to be opened again, on this phone only
const AGAIN_MS = 5 * 60 * 1000;

/** Its code couldn't be fetched (the website just after an update). `lazy` remembers that, so only a reload helps. */
export const isMissingCode = (error) => /Importing a module script failed|dynamically imported module|Loading chunk|error loading dynamically/i.test(String(error?.message ?? error));

/** May this part be tried again by itself? Only once what it shows has changed (another page, another sheet). */
export const mayRetry = (broken, before, now) => broken && before !== now;

/**
 * "open it again" for the whole app. The first time: the same page. Again within five minutes: the page itself or the copy of the
 * server's answers kept for a quick start may be the cause, so that copy goes (nothing else does) and the app opens on its first page.
 */
export function reopening(storage, now = Date.now()) {
  let last = 0;
  try {
    last = Number(storage.getItem(KEY)) || 0;
    storage.setItem(KEY, String(now));
  } catch {
    // Storage unavailable: the first way.
  }
  const again = last > 0 && now - last >= 0 && now - last < AGAIN_MS;
  return { to: again ? "/" : null, dropCopy: again };
}
