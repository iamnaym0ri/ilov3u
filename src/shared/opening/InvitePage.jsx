import { useState } from "react";
import { BRAND } from "../../../shared/brand.js";
import { heldInviteLink } from "../../lib/pairLink.js";
import { Step } from "../../world/onboarding/journey/ui.jsx";
import SiteFooter from "./SiteFooter.jsx";
import "./AppSignIn.css";

/**
 * An invite link (`/pair#…`) opened in a browser, where the app isn't: whose idea it is, and how to
 * get in. It can't say who sent it: only the app can open the letter (lib/pairLink.js), so the page
 * says "your person". `BRAND.appStoreUrl` is the one setting: empty until launch, and then the main
 * button is the App Store.
 *
 * The link holds the invite's secret, so it never goes through `ilov3u://`: any app may claim a custom
 * scheme. Someone who has the app already copies the link, and pastes it under "i have an invite".
 */
export default function InvitePage() {
  const link = heldInviteLink();
  const store = BRAND.appStoreUrl;
  const here = /iPhone/.test(navigator.userAgent);
  const [copied, setCopied] = useState(null); // null | true | false (it couldn't)
  const copy = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(link))
      .then(
        () => setCopied(true),
        () => setCopied(false),
      );
  return (
    <Step
      act="invited"
      title="you’re [invited]!"
      how="sticker"
      line="your person saved you a place in ilov3u: a little world for the two of you, on your iPhones."
      foot={
        <>
          {store && (
            <a className="app-signin__go" href={store}>
              get ilov3u
            </a>
          )}
          {here && link && (
            <button type="button" className={store ? "app-signin__passkey" : "app-signin__go"} onClick={copy}>
              {copied ? "copied ♡" : "i have ilov3u already"}
            </button>
          )}
          {copied !== null && (
            <p className="app-signin__fine" role="status">
              {copied ? "now open ilov3u, tap “i have an invite” and paste it." : "go back to their message, hold the link, and copy it. then open ilov3u and tap “i have an invite”."}
            </p>
          )}
          <SiteFooter />
        </>
      }
    >
      <ul className="jy-facts jy-facts--dots">
        <li>{store ? "get the app on your iPhone." : "ilov3u isn’t in the App Store yet. your person can tell you how to get it."}</li>
        <li>then open their link again, on your iPhone. that’s all it takes.</li>
        <li>an invite works once, for 24 hours. if it runs out, ask them for a new one.</li>
      </ul>
    </Step>
  );
}
