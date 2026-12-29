import { BRAND } from "../../../shared/brand.js";
import SiteFooter from "./SiteFooter.jsx";
import "./AppSignIn.css";
import "./FrontPage.css";

/**
 * ilov3u.love in a browser: what ilov3u is, and where to get it. There's nothing to sign in to here, so
 * the app's sign-in (its terms line, "i have an invite") isn't shown; an invite link has its own page
 * (InvitePage.jsx). `BRAND.appStoreUrl` is empty until launch; then the button is there by itself.
 */
export default function FrontPage() {
  const store = BRAND.appStoreUrl;
  return (
    <div className="fpg">
      <img className="fpg__name" src="/wordmark-ink.svg" alt="ilov3u" />
      <main className="fpg__page">
        <div>
          <h1 className="fpg__title">a little world for two</h1>
          <p className="fpg__line">chat, letters, little games, and a page you make for each other. what you say and make there is end-to-end encrypted: only your two phones can read it.</p>
          {store ? (
            <a className="fpg__get" href={store}>
              get ilov3u
            </a>
          ) : (
            <p className="fpg__soon">for iPhone. not in the App Store yet ♡</p>
          )}
          <p className="fpg__fine">for couples, 18 and older. have an invite? open its link on your iPhone.</p>
        </div>
        <img className="fpg__pic" src="/front-us.webp" width="920" height="1330" alt="the page about the two of you: your pictures, how you both feel, and one little scene with your morning and their night in it" />
      </main>
      <SiteFooter />
    </div>
  );
}
