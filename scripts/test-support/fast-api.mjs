// The API as the app calls it, with Ably's server client replaced by a list of what was said
// (scripts/test-fast-send.mjs): { call, said, live }.
import "./test-env.mjs";

export async function createApi() {
  const live = await import("../../server/lib/realtime.js");
  const { default: app } = await import("../../server/app.js");
  const said = [];
  live.setRealtimeClient({
    auth: { createTokenRequest: async (options) => ({ ...options }) },
    channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) },
  });
  const call = async (route, method, auth, body) => {
    const response = await app.fetch(
      new Request(`https://ilov3u.love/api/${route}`, {
        method,
        headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body ? { "content-type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    );
    return { status: response.status, body: await response.json().catch(() => null) };
  };
  return { call, said, live };
}
