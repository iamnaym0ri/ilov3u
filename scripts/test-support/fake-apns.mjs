// A stand-in for Apple's push gateway, for tests and the scripted simulator runs: a local http2
// server without TLS (h2c) that answers POST /3/device/<token> like APNs and keeps every request.
//
//   const apns = await fakeApns({ answer: (token) => token === "gone" ? [410, "Unregistered"] : [200] });
//   apnsTransport.origins = { production: apns.origin, development: apns.origin };
//   apns.requests -> [{ at, token, headers, payload }]
import http2 from "node:http2";
import { randomUUID } from "node:crypto";

export async function fakeApns({ answer = () => [200], name = "production" } = {}) {
  const requests = [];
  const server = http2.createServer();
  server.on("stream", (stream, headers) => {
    const chunks = [];
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => {
      const path = headers[":path"] ?? "";
      const token = decodeURIComponent(path.replace(/^\/3\/device\//, ""));
      const text = Buffer.concat(chunks).toString("utf8");
      let payload = null;
      try {
        payload = JSON.parse(text);
      } catch {}
      const record = { at: Date.now(), gateway: name, token, headers: { ...headers }, bytes: Buffer.byteLength(text), payload };
      requests.push(record);
      const [status, reason] = answer(token, record) ?? [200];
      const id = randomUUID();
      if (status === 200) {
        stream.respond({ ":status": 200, "apns-id": id });
        stream.end();
      } else {
        stream.respond({ ":status": status, "apns-id": id, "content-type": "application/json" });
        stream.end(JSON.stringify({ reason, ...(status === 410 ? { timestamp: Date.now() } : {}) }));
      }
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const sessions = new Set();
  server.on("session", (session) => {
    sessions.add(session);
    session.on("close", () => sessions.delete(session));
  });
  return {
    origin,
    requests,
    close: () =>
      new Promise((resolve) => {
        for (const session of sessions) session.destroy();
        server.close(() => resolve());
      }),
  };
}
