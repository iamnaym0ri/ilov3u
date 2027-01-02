// The pictures of the question cards on this phone (round 15). They come from our server in packs of about two dozen, fetched ahead and
// without saying who asks, and stay on the phone: each is loaded once. `usePictures` is for a card; how they're kept: pictureShelf.js.
import { useEffect, useState } from "react";
import { apiUrl } from "./api.js";
import { createShelf } from "./pictureShelf.js";

const DB_NAME = "ilov3u-picture-packs"; // (deviceUser.js erases it by this name on signing out)
const STORE = "packs";
// ---------- the phone's own ----------
let opening = null;
function database() {
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        request.result.onversionchange = () => (request.result.close(), (opening = null));
        resolve(request.result);
      };
      request.onerror = request.onblocked = () => resolve(null);
    } catch {
      resolve(null); // (no storage: they come from the server again next time)
    }
  });
  return opening;
}
async function inStore(mode, work) {
  const db = await database();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, mode), request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result ?? null);
      tx.onerror = tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
const shelf = createShelf({
  // (No session and no cookie: whose phone it is has nothing to do with it.)
  ask: async (pack) => {
    const answer = await fetch(apiUrl(`/pictures/${pack}`), { credentials: "omit", signal: AbortSignal.timeout(30_000) });
    return answer.ok ? answer.arrayBuffer() : null;
  },
  kept: { get: (pack) => inStore("readonly", (store) => store.get(pack)), put: (pack, bytes) => inStore("readwrite", (store) => store.put(bytes, pack)) },
});

/** Fetches what the next cards need. `questions`: ask.js questions; those without pictures are passed over. */
export const picturesAhead = (questions) => shelf.ahead(questions.flatMap((one) => one?.pictures ?? []));

/** `{ urls, missing, again }` for a card's pictures: `urls` null while they're on their way; `missing`: they can't be had right now. */
export function usePictures(names) {
  const key = names.join(" ");
  const [state, setState] = useState(() => ({ key, urls: shelf.now(names), missing: false }));
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let gone = false;
    const off = shelf.hold(names);
    setState((was) => (was.key === key && was.urls ? was : { key, urls: shelf.now(names), missing: false }));
    shelf.get(names).then((urls) => gone || setState({ key, urls, missing: !urls }));
    return () => ((gone = true), off());
  }, [key, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  return { urls: state.key === key ? state.urls : null, missing: state.key === key && state.missing, again: () => setTurn((n) => n + 1) };
}
