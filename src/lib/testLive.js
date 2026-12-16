// The phone's end of the flow server's live stand-in (#281 A5; scripts/core-test-server.mjs with
// ILOV3U_FAKE_LIVE=stream): the few parts of Ably's client that lib/live.js uses, over one
// server-sent-events stream. Development builds only: lib/realtime.js reaches it behind
// import.meta.env.DEV, so a production build has none of it. A phone with its stream open is
// present on the channel, as with Ably; what the server says arrives as messages.
export const TEST_LIVE = "ilov3u-test-live";

/** { client, channel, people } like openSpaceChannel's, from the token route's answer; `origin` is the API's (lib/api.js API_ORIGIN). */
export function openTestChannel(first, { EventSourceImpl = globalThis.EventSource, origin = "" } = {}) {
  const url = `${String(origin).replace(/\/+$/, "")}/__test/live/stream?rewind=1&key=${encodeURIComponent(first.tokenRequest.key)}`;
  const onMessage = new Set();
  const onPresence = new Set();
  const onUp = new Set();
  const onDown = new Set();
  let members = [];
  let open = false;
  const source = new EventSourceImpl(url);
  source.onopen = () => {
    open = true;
    onUp.forEach((listener) => listener());
  };
  source.onerror = () => {
    if (!open) return;
    open = false;
    onDown.forEach((listener) => listener());
  };
  source.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    onMessage.forEach((listener) => listener(message));
  });
  source.addEventListener("presence", (event) => {
    members = (JSON.parse(event.data).members ?? []).map((clientId) => ({ clientId }));
    onPresence.forEach((listener) => listener());
  });
  const client = {
    connection: {
      on(events, listener) {
        for (const event of [].concat(events)) {
          if (event === "connected") {
            onUp.add(listener);
            if (open) queueMicrotask(listener);
          } else onDown.add(listener);
        }
      },
    },
    close() {
      open = false;
      source.close();
    },
  };
  const channel = {
    get state() {
      return open ? "attached" : "attaching";
    },
    // As Ably's: attached (never resumed here), with the last 2 minutes said again (`rewind`).
    on(event, listener) {
      if (event !== "attached") return;
      const attached = () => listener({ resumed: false });
      onUp.add(attached);
      if (open) queueMicrotask(attached);
    },
    subscribe: async (listener) => void onMessage.add(listener),
    presence: {
      // Present while the stream is open: entering is the stream itself.
      enter: async () => {},
      get: async () => members,
      subscribe: async (listener) => void onPresence.add(listener),
    },
  };
  return { client, channel, people: first.people ?? {} };
}
