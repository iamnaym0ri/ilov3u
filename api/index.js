import app from "../server/app.js";

// One fetch handler for every /api/* request. A host that rewrites `/api/<route>` to
// `/api?__route=<route>` still reaches the right Hono route: the original path is rebuilt first.
// A host that also echoes the route as its own query value (`route=<route>`) has that dropped too,
// or the endpoints that accept only their own query keys turn the request away.
export function restorePath(request) {
  const url = new URL(request.url);
  const route = url.searchParams.get("__route");
  if (route === null) return request;
  url.searchParams.delete("__route");
  const echoed = url.searchParams.getAll("route");
  if (echoed.length && echoed.every((value) => value === route || value.replaceAll(",", "/") === route)) url.searchParams.delete("route");
  url.pathname = `/api/${route}`.replace(/\/+$/, "") || "/api";
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  return new Request(url, {
    method: request.method,
    headers: request.headers,
    body: hasBody ? request.body : undefined,
    duplex: hasBody ? "half" : undefined,
  });
}

const handler = (request) => app.fetch(restorePath(request));

export const GET = handler;
export const HEAD = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
