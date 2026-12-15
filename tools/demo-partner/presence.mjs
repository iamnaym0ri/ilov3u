// mochi "here" in each of its spaces (#439 1): while it runs, the chat header says "active", as for
// a partner with the app open. It's the same live channel the app opens (src/lib/realtime.js): the
// first token from GET /realtime/token, then Ably's presence, entered and held. Against the flow
// server's stand-in for Ably (development only, scripts/core-test-server.mjs ILOV3U_FAKE_LIVE=stream)
// it's that server's event stream, held open. mochi only listens there; whatever it says goes
// through the server, as the app's does. If the channel can't open (no Ably in local development, a
// closed space) it tries again a minute later, and mochi answers as before meanwhile.
const TEST_LIVE = "ilov3u-test-live";
const RETRY_MS = 60_000;

/** `api` (core.mjs apiFor), `origin` (the API's origin), `log`. Returns { keep(), close() }. */
export function presenceFor({ api, origin, log = () => {} }) {
  let held = null; // null | "opening" | { close }
  let retryAt = 0;
  const lost = (why) => {
    held = null;
    retryAt = Date.now() + RETRY_MS;
    if (why) log(`not here for now (${why}), again in a minute`);
  };

  async function openTest(first) {
    const stop = new AbortController();
    const res = await fetch(`${origin}/__test/live/stream?key=${encodeURIComponent(first.tokenRequest.key)}`, { signal: stop.signal });
    if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
    const handle = { close: () => stop.abort() };
    (async () => {
      try {
        for await (const _ of res.body); // what the server says there is for phones; mochi reads the core
      } catch {}
      if (held === handle) lost("the stream ended");
    })();
    return handle;
  }

  async function openAbly(first) {
    const { createClient } = await import("@ably/pubsub-device");
    let pending = first.tokenRequest;
    const client = createClient({
      authCallback: (_params, done) => {
        if (pending) {
          const token = pending;
          pending = null;
          return done(null, token);
        }
        api.json("GET", "/realtime/token").then(
          (r) => (r.status === 200 ? done(null, r.data.tokenRequest) : done(`token ${r.status}`, null)),
          (error) => done(error?.message ?? "token", null),
        );
      },
      echoMessages: false,
    });
    const handle = { close: () => client.close() };
    client.connection.on("failed", () => {
      client.close();
      if (held === handle) lost("the connection failed");
    });
    await client.channels.get(first.channel).presence.enter();
    return handle;
  }

  return {
    keep() {
      if (held || Date.now() < retryAt) return;
      held = "opening";
      (async () => {
        try {
          const first = await api.json("GET", "/realtime/token");
          if (first.status !== 200 || !first.data?.tokenRequest) throw new Error(`token ${first.status}`);
          const handle = first.data.tokenRequest.test === TEST_LIVE ? await openTest(first.data) : await openAbly(first.data);
          if (held !== "opening") return handle.close(); // closed while it opened
          held = handle;
          log("here (the header says active)");
        } catch (error) {
          lost(error.message);
        }
      })();
    },
    close() {
      if (held && held !== "opening") held.close();
      held = null;
    },
  };
}
