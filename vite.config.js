import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { exportedCommit, versionFromTime } from "./shared/appVersion.js";
import { APP_SITE_ASSOCIATION_PATH, appSiteAssociation, isTeamId } from "./shared/appSiteAssociation.js";
import { appContentPolicy } from "./shared/contentPolicy.js";
import { BRAND } from "./shared/brand.js";
import { plainCss } from "./shared/plainSelectors.js";

// In development the same Hono app that scripts/serve.mjs runs answers /api/* inside the Vite server.
function devApi() {
  return {
    name: "ilov3u-dev-api",
    apply: "serve",
    async configureServer(server) {
      const { getRequestListener } = await import("@hono/node-server");
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/") && req.url !== "/api") return next();
        try {
          const { default: app } = await server.ssrLoadModule("/server/app.js");
          await getRequestListener(app.fetch)(req, res);
        } catch (error) {
          server.ssrFixStacktrace(error);
          next(error);
        }
      });
    },
  };
}

// Every build gets a version the iPhone app compares against /app-bundle/latest.json
// (src/lib/appUpdates.js, scripts/build-app-bundle.mjs). Semver-shaped: 1.YYYYMMDD.HHMMSS (UTC) of
// the commit being built (its committer time), so the web host and the signing Mac build the same
// commit into the same files (signed updates: scripts/sign-app-bundle.mjs). In order:
//  1. APP_BUNDLE_VERSION (the signing Mac sets it to the version it checked);
//  2. mobile/app-commit.json, when `git archive` filled it in (setup 2g): the private remote holds
//     such an export, and Railway builds it without git, so every rebuild of a release gets the same
//     version, the release commit's (shared/appVersion.js, exportedCommit);
//  3. git: the commit Railway or Vercel name in RAILWAY_GIT_COMMIT_SHA or VERCEL_GIT_COMMIT_SHA, or
//     HEAD (a work tree here);
//  4. the build time, with a warning. The signer then refuses unless told --trust-live-version, so
//     phones keep the version they have.
function exportVersion() {
  try {
    return exportedCommit(readFileSync(new URL("./mobile/app-commit.json", import.meta.url), "utf8"))?.version ?? null;
  } catch {
    return null;
  }
}

function commitVersion() {
  try {
    const rev = process.env.RAILWAY_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || "HEAD";
    const out = execFileSync("git", ["show", "-s", "--format=%ct", rev], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const seconds = Number(out.trim());
    return Number.isSafeInteger(seconds) && seconds > 0 ? versionFromTime(seconds) : null;
  } catch {
    return null;
  }
}

function appBundleVersion() {
  let version;
  return {
    name: "ilov3u-app-bundle-version",
    apply: "build",
    config() {
      version = process.env.APP_BUNDLE_VERSION || exportVersion() || commitVersion();
      if (!version) {
        version = versionFromTime(Date.now() / 1000);
        console.warn(`[app-bundle] no git commit to take the version from; using the build time ${version}`);
      }
      return { define: { __APP_BUNDLE_VERSION__: JSON.stringify(version) } };
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "app-version.json", source: JSON.stringify({ version }) });
    },
  };
}

// The service worker's own build (vite-plugin-pwa, injectManifest) still asks for Rollup's
// `inlineDynamicImports`, which Vite 8 (Rolldown) warns is deprecated: the same setting under its new
// name, so the build stays one file and quiet (phase 5d, a phase 5 QC nit).
function swCodeSplittingOff() {
  return {
    name: "ilov3u-sw-code-splitting-off",
    config(config) {
      const output = config.build?.rollupOptions?.output;
      if (output && !Array.isArray(output) && "inlineDynamicImports" in output) {
        delete output.inlineDynamicImports;
        output.codeSplitting = false;
      }
    },
  };
}

// /.well-known/apple-app-site-association (shared/appSiteAssociation.js): passkeys and invite links
// for the app, with the Apple Team ID from APPLE_TEAM_ID. Without one (local builds) it's left out.
function appSiteAssociationFile() {
  return {
    name: "ilov3u-app-site-association",
    apply: "build",
    generateBundle() {
      const teamId = process.env.APPLE_TEAM_ID?.trim();
      if (!isTeamId(teamId)) {
        if (teamId) this.error("APPLE_TEAM_ID isn't a 10-character Apple Team ID");
        console.warn("[aasa] no APPLE_TEAM_ID: /.well-known/apple-app-site-association is left out of this build");
        return;
      }
      this.emitFile({ type: "asset", fileName: APP_SITE_ASSOCIATION_PATH, source: JSON.stringify(appSiteAssociation(teamId)) });
    },
  };
}

// Selectors a browser can look up by name instead of trying them on every element (shared/plainSelectors.js).
function plainSelectors() {
  return {
    name: "ilov3u-plain-selectors",
    enforce: "pre",
    transform(code, id) {
      if (!/\.css$/.test(id) || id.includes("node_modules")) return null;
      const css = plainCss(code);
      return css === code ? null : { code: css, map: null };
    },
  };
}

// The page's Content-Security-Policy for pictures, video and sound (phase 6d, QC6 F3;
// shared/contentPolicy.js): index.html's meta tag holds a placeholder this fills, with the API
// origin the build talks to (a test build's VITE_API_ORIGIN, else the site's).
export const CONTENT_POLICY_PLACEHOLDER = 'content="ilov3u-content-policy"';
function contentPolicy() {
  return {
    name: "ilov3u-content-policy",
    transformIndexHtml(html) {
      if (!html.includes(CONTENT_POLICY_PLACEHOLDER)) throw new Error("index.html lost its Content-Security-Policy meta tag");
      return html.replace(CONTENT_POLICY_PLACEHOLDER, `content="${appContentPolicy({ apiOrigin: process.env.VITE_API_ORIGIN || BRAND.siteUrl })}"`);
    },
  };
}

export default defineConfig(({ mode }) => {
  // Server code reads process.env; give it .env / .env.local values in development too.
  Object.assign(process.env, {
    ...loadEnv(mode, process.cwd(), ""),
    ...process.env,
  });

  return {
    // lists/83: plus and its limits switch on only for the simulator's plus run (a development build
    // with ILOV3U_PLUS_TEST=1). Any production build has them off (shared/limits.js).
    define: { __ILOV3U_PLUS_TEST__: JSON.stringify(mode === "development" && process.env.ILOV3U_PLUS_TEST === "1") },
    plugins: [
      react(),
      contentPolicy(),
      plainSelectors(),
      devApi(),
      appBundleVersion(),
      appSiteAssociationFile(),
      VitePWA({
        strategies: "injectManifest",
        srcDir: "src",
        filename: "sw.js",
        registerType: "autoUpdate",
        injectRegister: false,
        manifestFilename: "manifest.webmanifest",
        manifest: {
          id: "/world",
          name: "ilov3u",
          short_name: "ilov3u",
          description: "A little world for two.",
          start_url: "/world",
          scope: "/",
          display: "standalone",
          orientation: "portrait",
          // The logo kit's (brand/logo, setup 2i): the launch colour is the logo's centre white, the
          // theme colour its whitish pink.
          background_color: "#fef8fd",
          theme_color: "#fbeaf5",
          icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
            {
              src: "/icon-maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        injectManifest: {
          globPatterns: ["**/*.{js,css,html,svg,png,webp,woff2,webmanifest}"],
          // The Japanese font slices load on demand; precaching hundreds of them would bloat the install.
          // Letter garden's word list (shared/duo/_words/lexicon.js, ~480 kB) loads only when that game opens.
          globIgnores: ["**/m-plus-rounded-1c-[0-9]*", "**/*.woff", "install/**", "stickers/**", "app-icons/**", "og-image.png", "front-us.webp", "wordmark*.png", "app-version.json", "yt.html", "**/lexicon-*.js"],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          buildPlugins: { vite: [swCodeSplittingOff()] },
        },
        devOptions: { enabled: false },
      }),
    ],
    server: { port: 5173 },
    // Every bundled npm package with its licence text, for dist/licences.txt (scripts/build-licences.mjs).
    build: { license: { fileName: ".vite/licenses.json" } },
    // Pre-bundle libraries that are only imported lazily, so the dev server doesn't have to
    // re-optimise (and reload) the first time a section opens.
    optimizeDeps: {
      include: [
        "perfect-freehand",
        "canvas-confetti",
      ],
    },
  };
});
