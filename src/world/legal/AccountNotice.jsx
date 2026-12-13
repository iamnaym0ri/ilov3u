// "a message from ilov3u" (lists/100 A4 and gap 9; LEGAL-IN-APP.md section 6): the one way ilov3u
// tells a person something, since it holds no email address. A warning after a report, a change to
// the privacy policy or the terms, a breach. The server keeps each notice until this phone shows it
// (GET /api/account `notices`); "ok" marks it seen (POST /api/account/notices/:id/seen) and the
// next one, if any, follows. A change names the pages, which open here, in the app.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { accountKey, useAccount } from "../../lib/account.js";
import { usePagesPublished } from "../../lib/sitePages.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import LegalSheet from "./LegalSheet.jsx";
import "./legal.css";

/** The sheet's small heading for each kind (the title is always "a message from ilov3u"). */
export const NOTICE_HEADINGS = Object.freeze({
  warning: "about a report",
  update: "we’ve updated our pages",
  breach: "something you should know",
  info: "",
});

/** The `kind` of a notice's wordless push (server/push/content.js noticeNotification). */
export const NOTICE_PUSH_KIND = "notice";

/** The first notice to show, or null (oldest first; a kind this build doesn't know shows as plain words). */
export const firstNotice = (account) => (Array.isArray(account?.notices) ? (account.notices.find((n) => n && typeof n.id === "string" && typeof n.text === "string" && n.text.trim()) ?? null) : null);

/** Its date in the reader's words ("13 December"). */
const dated = (iso) => {
  const at = iso ? new Date(iso) : null;
  return at && !Number.isNaN(at.getTime()) ? at.toLocaleDateString(undefined, { day: "numeric", month: "long" }) : "";
};

/** `where`: how the reader reaches settings (#344 B1: "settings" on the pairing screen, without a space). */
export default function AccountNotice({ where = "Us → Settings" }) {
  const account = useAccount();
  const queryClient = useQueryClient();
  const pages = usePagesPublished();
  const [page, setPage] = useState(null);
  const [closing, setClosing] = useState(null);
  // A notice arriving while the app is open: its push shows nothing then (Notifications.swift
  // willPresent), so the account is fetched at once and the sheet opens without leaving the app.
  useEffect(() => {
    const onPush = (event) => {
      if (event?.detail?.kind === NOTICE_PUSH_KIND) queryClient.invalidateQueries({ queryKey: accountKey });
    };
    window.addEventListener("app:push", onPush);
    return () => window.removeEventListener("app:push", onPush);
  }, [queryClient]);
  const notice = firstNotice(account.data);
  if (!notice) return null;
  const seen = async () => {
    setClosing(notice.id);
    try {
      await api(`/account/notices/${notice.id}/seen`, { method: "POST", body: {} });
    } catch {
      // Not marked: it shows again next time, which is the safe side.
    }
    await queryClient.invalidateQueries({ queryKey: accountKey });
    setClosing(null);
  };
  const heading = NOTICE_HEADINGS[notice.kind] ?? "";
  const change = notice.kind === "update" || notice.kind === "breach";
  return (
    <>
      <EditSheet open={closing !== notice.id} title="a message from ilov3u" variant="us" onClose={seen} doneOnly>
        <div className="notice" role="document">
          <svg className="notice__art" viewBox="0 0 64 48" aria-hidden="true">
            <rect x="6" y="10" width="52" height="32" rx="7" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M8 13l24 17 24-17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M32 6c-2.6-3.2-7.6-1.4-6.4 2.6.8 2.4 3.8 4.2 6.4 6 2.6-1.8 5.6-3.6 6.4-6 1.2-4-3.8-5.8-6.4-2.6z" fill="currentColor" />
          </svg>
          {heading && <p className="notice__kind">{heading}</p>}
          <p className="notice__text">{notice.text}</p>
          {dated(notice.at) && <p className="notice__date">{dated(notice.at)}</p>}
          {change && (pages.privacy || pages.terms) && (
            <div className="notice__read">
              {pages.privacy && (
                <button type="button" onClick={() => setPage("privacy")}>
                  read the privacy policy
                </button>
              )}
              {pages.terms && (
                <button type="button" onClick={() => setPage("terms")}>
                  read the terms
                </button>
              )}
            </div>
          )}
          {change && <p className="notice__leave">{`you can save your data or delete your account any time, in ${where}.`}</p>}
          <button type="button" className="notice__ok" onClick={seen}>
            ok
          </button>
        </div>
      </EditSheet>
      <LegalSheet name={page} onClose={() => setPage(null)} />
    </>
  );
}
