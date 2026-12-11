// The website's pages the app links to (phase 6c; served by server/pages.js on ilov3u.love): the
// Privacy Policy and Terms of Use at sign-up, and Help & contact under Me → account. In the app they
// open in Safari (Capacitor hands a new window's link to iOS); on the web, in a new tab.
import { API_ORIGIN } from "./api.js";

export const SITE_PAGES = Object.freeze({
  privacy: "Privacy Policy",
  terms: "Terms of Use",
  support: "Help & contact",
});

/** A page's address: the site the app talks to (ilov3u.love in the App Store build), else this one. */
export function pageUrl(name, origin = API_ORIGIN || (typeof location !== "undefined" ? location.origin : "")) {
  if (!SITE_PAGES[name]) throw new Error(`no page called ${name}`);
  return `${String(origin).replace(/\/+$/, "")}/${name}`;
}
