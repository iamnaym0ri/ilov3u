// #344 B1 (the legal re-check's finding 1): under every step before pairing, two quiet links:
// "privacy, terms & help", which opens the three pages here in the app, and "sign out". Pairing
// itself has "settings" (GateSettings.jsx), which holds both and the rest of the account.
import { useState } from "react";
import { usePagesPublished } from "../../lib/sitePages.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { LEGAL_PAGES } from "../../lib/legalText.js";
import { LegalText } from "../legal/LegalSheet.jsx";
import SignOutSheet from "../me/SignOutSheet.jsx";
import "../legal/legal.css";

/** The pages, in one sheet: the list, then the page picked ("back" returns to the list). */
export function PagesSheet({ open, onClose }) {
  const pages = usePagesPublished();
  const [page, setPage] = useState(null);
  const close = () => {
    setPage(null);
    onClose();
  };
  const shown = [
    ...(pages.privacy ? [{ name: "privacy", hint: "what we can and can’t see" }] : []),
    ...(pages.terms ? [{ name: "terms", hint: "the rules, and what we do about a report" }] : []),
    ...(pages.support ? [{ name: "support", hint: "contact us, and how things work" }] : []),
  ];
  return (
    <EditSheet open={open} title={page ? LEGAL_PAGES[page] : "privacy, terms & help"} variant="us" onClose={close} doneOnly>
      {page ? (
        <>
          <button type="button" className="step-pages__back" onClick={() => setPage(null)}>
            ‹ privacy, terms & help
          </button>
          <LegalText name={page} />
        </>
      ) : (
        <ul className="step-pages" aria-label="privacy, terms & help">
          {shown.map((p) => (
            <li key={p.name}>
              <button type="button" className="step-pages__row" onClick={() => setPage(p.name)}>
                <span className="step-pages__label">{LEGAL_PAGES[p.name]}</span>
                <small>{p.hint}</small>
              </button>
            </li>
          ))}
          {!(pages.privacy && pages.terms && pages.support) && <li className="step-pages__note">the privacy policy, terms and help appear here once they’re published.</li>}
        </ul>
      )}
    </EditSheet>
  );
}

export default function StepLinks() {
  const [open, setOpen] = useState(null);
  return (
    <nav className="onboard__links" aria-label="your account">
      <button type="button" className="onboard__quiet" onClick={() => setOpen("pages")}>
        privacy, terms & help
      </button>
      <span className="onboard__dot" aria-hidden="true">
        ·
      </span>
      <button type="button" className="onboard__quiet" onClick={() => setOpen("out")}>
        sign out
      </button>
      <PagesSheet open={open === "pages"} onClose={() => setOpen(null)} />
      <SignOutSheet open={open === "out"} onClose={() => setOpen(null)} />
    </nav>
  );
}
