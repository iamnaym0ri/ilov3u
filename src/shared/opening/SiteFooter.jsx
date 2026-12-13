// The website's home page footer (#344 B6; the legal re-check's finding 5; LEGAL-IN-APP.md section 3):
// in a browser at ilov3u.love only. Never in the app, whose links open the pages in its own sheet
// (LegalSheet.jsx): AppSignIn draws it only when it can't sign in natively, and it draws nothing in
// the app shell itself.
import { isNativeApp } from "../../lib/native.js";
import { usePagesPublished } from "../../lib/sitePages.js";

/**
 * The pages, then "Remove an intimate picture" (terms section 7: the TAKE IT DOWN Act's notice, for
 * people without an account too) and "Consumer health data" (the page Washington's law wants linked
 * from the home page). Shown once the pages are published.
 */
export const SITE_LINKS = Object.freeze([
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
  { href: "/support", label: "Help & contact" },
  { href: "/terms#7", label: "Remove an intimate picture" },
  { href: "/health-data", label: "Consumer health data" },
]);

export default function SiteFooter() {
  const pages = usePagesPublished();
  if (isNativeApp() || !pages.privacy || !pages.terms) return null;
  return (
    <nav className="app-signin__site" aria-label="ilov3u pages">
      {SITE_LINKS.map((link) => (
        <a key={link.href} href={link.href}>
          {link.label}
        </a>
      ))}
    </nav>
  );
}
