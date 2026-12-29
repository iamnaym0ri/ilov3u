// The privacy policy, terms and help inside the app (lists/100 B; LEGAL-IN-APP.md sections 2 and 3):
// one sheet, readable before sign-in (the sign-in screen's line) and after (Us → Settings, the
// encryption sheet, the report and delete screens). The text comes from the server as text and is
// drawn here (src/lib/legalText.js): headings are real headings, the words can be selected, and the
// page follows the reader's text size, light and dark. The last copy stays on the phone; with none
// and no connection, one line and "try again".
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { LEGAL_PAGES, keepPage, keptPage, legalPage, withContacts } from "../../lib/legalText.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import "./legal.css";

/** A page's text from the server: `{ name, title, version, text }`; the kept copy until it comes. */
export function usePageText(name, { enabled = true } = {}) {
  const kept = useMemo(() => keptPage(name), [name]);
  const query = useQuery({
    queryKey: ["page-text", name],
    queryFn: () => api(`/pages/${name}/text`),
    enabled: enabled && Boolean(LEGAL_PAGES[name]),
    staleTime: 10 * 60_000,
    retry: 1,
    meta: { persist: false },
  });
  useEffect(() => {
    if (query.data?.text) keepPage(name, query.data);
  }, [name, query.data]);
  const text = query.data?.text ?? kept?.text ?? null;
  const contact = query.data?.contact ?? kept?.contact ?? null;
  return { text, contact, version: query.data?.version ?? kept?.version ?? null, loading: query.isPending && !text, failed: query.isError && !text, unpublished: query.error?.status === 503, retry: () => query.refetch() };
}

const Contact = createContext(null);

/**
 * The email address or phone number (#344 B7, finding 11; LEGAL-IN-APP.md section 5): a tap writes
 * or calls (Mail or the dialler opens), and "copy" puts it on the clipboard, for a phone with no
 * mail account.
 */
function ContactLink({ span }) {
  const [copied, setCopied] = useState(false);
  const Text = span.bold ? "strong" : "span";
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(span.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <span className="legal__contact">
      <a className="legal__contact-link" href={span.href} aria-label={span.contact === "email" ? `write to ${span.text}` : `call ${span.text}`}>
        <Text>{span.text}</Text>
      </a>
      <button type="button" className="legal__copy" onClick={copy} aria-label={copied ? "copied" : `copy ${span.contact === "email" ? "the address" : "the number"}`}>
        {copied ? "copied ♡" : "copy"}
      </button>
    </span>
  );
}

function Spans({ spans }) {
  const contact = useContext(Contact);
  return withContacts(spans, contact ?? {}).map((s, i) => (s.contact === "page" ? <a key={i} className="legal__contact-link" href={s.href} target="_blank" rel="noreferrer">{s.text}</a> : s.contact ? <ContactLink key={i} span={s} /> : s.bold ? <strong key={i}>{s.text}</strong> : <span key={i}>{s.text}</span>));
}

function Block({ block }) {
  switch (block.type) {
    case "h2":
      return <h3 id={block.id} className="legal__h2" tabIndex={-1}>{block.text}</h3>;
    case "h3":
      return <h4 id={block.id} className="legal__h3" tabIndex={-1}>{block.text}</h4>;
    case "hr":
      return <hr className="legal__rule" />;
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        // role="list": WebKit drops a styled list's role, and VoiceOver should still say "list, 3 items".
        <List className="legal__list" role="list">
          {block.items.map((item, i) => (
            <li key={i}>
              <Spans spans={item} />
            </li>
          ))}
        </List>
      );
    }
    default:
      return (
        <p className="legal__p">
          {block.lines.map((line, i) => (
            <span key={i} className="legal__line">
              <Spans spans={line} />
            </span>
          ))}
        </p>
      );
  }
}

/** One page, drawn from its text: the date, "The short version", the sections, then the whole text. */
export function LegalText({ name, section = null }) {
  const page = usePageText(name);
  const laid = useMemo(() => (page.text ? legalPage(page.text) : null), [page.text]);
  const top = useRef(null);
  const go = (id) => {
    const target = top.current?.querySelector(`#${CSS.escape(id)}`);
    target?.scrollIntoView({ block: "start", behavior: "smooth" });
    target?.focus({ preventScroll: true });
  };
  // Opening at a section ("how it works" → privacy 2): its number, once the text is here.
  useEffect(() => {
    if (laid && section) top.current?.querySelector(`#section-${CSS.escape(String(section))}`)?.scrollIntoView({ block: "start" });
  }, [laid, section]);
  if (!laid) {
    return (
      <div className="legal legal--empty" role="status">
        {page.loading ? (
          <p className="legal__p">loading…</p>
        ) : (
          <>
            <p className="legal__p">{page.unpublished ? "this page isn’t published yet." : "couldn’t load this page. check your connection."}</p>
            {!page.unpublished && (
              <button type="button" className="legal__retry" onClick={page.retry}>
                try again
              </button>
            )}
          </>
        )}
      </div>
    );
  }
  return (
    <Contact.Provider value={page.contact}>
    <article className="legal" ref={top} aria-label={LEGAL_PAGES[name]}>
      {laid.date && <p className="legal__date">{`last updated, and in effect from ${laid.date}`}</p>}
      {laid.short.length > 0 && (
        <section className="legal__short" aria-labelledby="legal-short">
          <h3 id="legal-short" className="legal__h2">
            The short version
          </h3>
          {laid.short.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </section>
      )}
      {laid.sections.length > 1 && (
        <nav className="legal__toc" aria-label="Sections">
          <ol>
            {laid.sections.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => go(s.id)}>
                  {s.text}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {laid.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </article>
    </Contact.Provider>
  );
}

/** The page in the house sheet. `name`: privacy, terms or support; `section`: a number to open at. */
export default function LegalSheet({ name, section = null, onClose }) {
  return (
    <EditSheet open={Boolean(name)} title={LEGAL_PAGES[name] ?? ""} variant="us" onClose={onClose} doneOnly>
      {name && <LegalText name={name} section={section} />}
    </EditSheet>
  );
}
