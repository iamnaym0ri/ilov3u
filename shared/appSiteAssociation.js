import { BRAND } from "./brand.js";

// The file Apple reads from https://ilov3u.love/.well-known/apple-app-site-association before the
// app may use the domain (ACCOUNTS.md section 1): passkeys for the relying party ilov3u.love
// (`webcredentials`) and invite links opening in the app (`applinks`, only /pair). The web build
// writes it (vite.config.js) with the Apple Team ID from the build's settings (APPLE_TEAM_ID; the
// iOS project keeps it in the git-ignored Signing.local.xcconfig, decision of phase 0a).

const TEAM_ID = /^[A-Z0-9]{10}$/;

/** Whether `teamId` looks like an Apple Team ID (ten capitals and digits). */
export const isTeamId = (teamId) => typeof teamId === "string" && TEAM_ID.test(teamId);

/** The association for `teamId`'s build of the app. */
export function appSiteAssociation(teamId, bundleId = BRAND.bundleId) {
  if (!isTeamId(teamId)) throw new Error("APPLE_TEAM_ID must be the 10-character Apple Team ID");
  const appID = `${teamId}.${bundleId}`;
  return {
    applinks: {
      details: [
        {
          appIDs: [appID],
          // The invite's secret is in the link's #fragment, which browsers and Apple never send.
          components: [{ "/": "/pair", comment: "pairing invites" }],
        },
      ],
    },
    webcredentials: { apps: [appID] },
  };
}

export const APP_SITE_ASSOCIATION_PATH = ".well-known/apple-app-site-association";
