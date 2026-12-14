// Node module hooks for tests that import app modules with Vite asset imports ("x.svg?url",
// "x.svg?raw", a .css file): each becomes a module whose default is its path.
// src/lib/purchases.js's api.js and native.js (Vite-only) are stand-ins: the tests pass their own post.
const FAKES = {
  "./api.js": "export const api = async () => { throw new Error('no server in this test'); };",
  "./native.js": "export const isAppShell = () => false;",
};
export async function resolve(specifier, context, next) {
  if (context.parentURL?.endsWith("/src/lib/purchases.js") && FAKES[specifier]) return { url: `data:text/javascript,${encodeURIComponent(FAKES[specifier])}`, shortCircuit: true };
  if (/\.(svg|png|webp)\?(url|raw)$/.test(specifier) || /\.css$/.test(specifier)) {
    const url = new URL(specifier.replace(/\?.*$/, ""), context.parentURL).href;
    return { url: `data:text/javascript,export default ${encodeURIComponent(JSON.stringify(url))};`, shortCircuit: true };
  }
  return next(specifier, context);
}
