// The terms, asked once they're published (lists/109 rule 2; LEGAL-IN-APP.md section 4): an account
// with no terms version hasn't agreed to any. That is every tester's account from before the
// version was stored, and any made while the pages were unpublished (the sign-in line then said this
// is a test version and named no terms). The server says which version to ask about
// (GET /api/account `termsToAgree`, only once the pages are published); "agree" stores it with the
// time (POST /api/account/terms). Until then nothing shows and nothing is blocked.
//
// "not now" closes it until the app opens again: it is asked again then, never twice in one go.
// "a message from ilov3u" goes first when both are waiting.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { accountKey, useAccount } from "../../lib/account.js";
import { usePagesPublished } from "../../lib/sitePages.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { firstNotice } from "./AccountNotice.jsx";
import LegalSheet from "./LegalSheet.jsx";
import "./legal.css";

/** The words, LEGAL-IN-APP.md section 4's line with "tapping agree" for "continuing". */
export const TERMS_WORDS = "By tapping agree, you agree to the Terms, which have no tolerance for abuse, and confirm you’re 18 or older. The Privacy Policy says what we can and can’t see.";

/** The version to ask about, or null: only with an answer from the server and both pages published. */
export const termsAsked = (account, pages) => {
  const version = account?.termsToAgree?.version;
  return typeof version === "string" && version && !account?.terms && pages?.terms && pages?.privacy ? version : null;
};

/** "1 March 2027" from "1 March 2027 <fingerprint>" (pages.js termsVersion); "" when there's no date. */
export const termsDate = (version) => {
  const date = String(version ?? "").replace(/\s+[0-9a-f]{16}$/, "").trim();
  return date && date !== "unpublished" ? date : "";
};

// Closed with "not now" in this run of the app (a module value: the next launch asks again).
let notNow = null;

export default function TermsSheet() {
  const account = useAccount();
  const queryClient = useQueryClient();
  const pages = usePagesPublished();
  const [page, setPage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [later, setLater] = useState(notNow);
  const [error, setError] = useState(null);
  const version = termsAsked(account.data, pages);
  if (!version || later === version || firstNotice(account.data)) return null;
  const close = () => {
    notNow = version;
    setLater(version);
  };
  const agree = async () => {
    setSaving(true);
    setError(null);
    try {
      queryClient.setQueryData(accountKey, await api("/account/terms", { method: "POST", body: { version } }));
    } catch (failure) {
      // The text changed while the sheet was open: ask about the new one.
      if (failure?.code === "stale_version" || failure?.code === "unpublished") await queryClient.invalidateQueries({ queryKey: accountKey });
      else setError("that didn’t go through. try again in a moment ♡");
    }
    setSaving(false);
  };
  const date = termsDate(version);
  return (
    <>
      <EditSheet open title="our terms and privacy policy" variant="us" onClose={close} doneOnly>
        <div className="notice notice--terms" role="document">
          <svg className="notice__art" viewBox="0 0 64 48" aria-hidden="true">
            <path d="M16 6h26l8 8v28a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M42 6v8h8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M21 18h16M21 24h22M21 30h12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M44 33c-1.8-2.2-5.3-1-4.5 1.8.6 1.7 2.7 2.9 4.5 4.2 1.8-1.3 3.9-2.5 4.5-4.2.8-2.8-2.7-4-4.5-1.8z" fill="currentColor" />
          </svg>
          <p className="notice__kind">they’re ready</p>
          <p className="notice__text">{TERMS_WORDS}</p>
          {date && <p className="notice__date">from {date}</p>}
          <div className="notice__read">
            <button type="button" onClick={() => setPage("terms")}>
              read the terms
            </button>
            <button type="button" onClick={() => setPage("privacy")}>
              read the privacy policy
            </button>
          </div>
          <p className="notice__leave">you can save your data or delete your account any time, in Us → Settings.</p>
          {error && (
            <p className="notice__error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="notice__ok" onClick={agree} disabled={saving}>
            agree
          </button>
          <button type="button" className="notice__later" onClick={close}>
            not now
          </button>
        </div>
      </EditSheet>
      <LegalSheet name={page} onClose={() => setPage(null)} />
    </>
  );
}
