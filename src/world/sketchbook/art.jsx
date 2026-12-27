// The sketchbook's own drawings: the open book, its pencil, the corner of the page that lifts. Flat tones, one light
// from the upper left. Colours are the things' own (cloth, paper, wood), the same in both schemes; the desk isn't
// here (section.css), it follows the scheme.
import { useId } from "react";

/** The open book: ruby cloth, a block of cream pages, sewn down the middle with red thread. 354 × 232. */
export function BookArt() {
  const fold = `fold-${useId().replace(/\W/g, "")}`; // its own: a hidden page may have the same drawing
  return (
    <svg className="book__art" viewBox="0 0 354 232" aria-hidden="true">
      <defs>
        <linearGradient id={`${fold}-l`} x1="1" x2="0"><stop offset="0" stopColor="#8a5a4a" stopOpacity="0.26" /><stop offset="0.35" stopColor="#8a5a4a" stopOpacity="0.07" /><stop offset="1" stopColor="#8a5a4a" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${fold}-r`} x1="0" x2="1"><stop offset="0" stopColor="#8a5a4a" stopOpacity="0.2" /><stop offset="0.3" stopColor="#8a5a4a" stopOpacity="0.05" /><stop offset="1" stopColor="#8a5a4a" stopOpacity="0" /></linearGradient>
      </defs>
      {/* the cover, its spine, its corners */}
      <path d="M12 5H342a10 10 0 0 1 10 10V217a10 10 0 0 1-10 10H12A10 10 0 0 1 2 217V15A10 10 0 0 1 12 5Z" fill="#b22a48" />
      <path d="M12 5H342a10 10 0 0 1 10 10v2a10 10 0 0 0-10-10H12A10 10 0 0 0 2 17v-2A10 10 0 0 1 12 5Z" fill="#d65a70" />
      <path d="M168 5h18v222h-18z" fill="#8f1c36" />
      <path d="M2 196v21a10 10 0 0 0 10 10h21ZM352 196v21a10 10 0 0 1-10 10h-21ZM2 36V15A10 10 0 0 1 12 5h21ZM352 36V15a10 10 0 0 0-10-10h-21Z" fill="#efb95f" />
      {/* the block of pages under the open ones */}
      <path d="M9 19 177 21v203c-26-5-90-5-168-2ZM345 19 177 21v203c26-5 90-5 168-2Z" fill="#dcc6ac" />
      <path d="M11 16 177 18v203c-26-5-88-5-166-2ZM343 16 177 18v203c26-5 88-5 166-2Z" fill="#eedcc4" />
      {/* the two open pages */}
      <path d="M177 15C150 8 108 9 14 12v203c94-3 136-3 163 4Z" fill="#fffaf0" />
      <path d="M177 15c27-7 69-6 163-3v203c-94-3-136-3-163 4Z" fill="#fffaf0" />
      <path d="M177 15C150 8 108 9 70 10v204c50-1 84-1 107 5Z" fill={`url(#${fold}-l)`} />
      <path d="M177 15c27-7 69-6 107-5v204c-50-1-84-1-107 5Z" fill={`url(#${fold}-r)`} />
      {/* the thread it's sewn with */}
      <path d="M177 26v13M177 45v13M177 176v13M177 195v13" stroke="#c32344" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** The corner that lifts: the page's back, and the fresh page under it. 40 × 40, from its own corner. */
export const CornerArt = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M40 0v40H0Z" fill="#fff" />
    <path d="M40 0 0 40c1-5 2-7 5-10L30 5c3-3 5-4 10-5Z" fill="#8a5a4a" opacity="0.2" />
    <path d="M40 0C31 4 17 5 5 4 6 17 4 31 0 40Z" fill="#f3e2ca" />
    <path d="M40 0C31 4 17 5 5 4c0 2 0 4 .1 6C17 10 30 8 40 0Z" fill="#fff6e6" />
  </svg>
);

/** A pencil that has been used: three flat sides, a gold ring, a worn pink end. 132 × 14, its point to the right. */
export const PencilArt = ({ lead = "#f0649a" }) => (
  <svg viewBox="0 0 132 14" aria-hidden="true">
    <path d="M4 2.5h8v9H4a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3Z" fill="#ec8f8f" />
    <path d="M4 2.5h8v3H1.2A3 3 0 0 1 4 2.5Z" fill="#f6b4b0" />
    <path d="M12 1.8h9v10.4h-9z" fill="#efb95f" /><path d="M14.4 1.8v10.4M18.4 1.8v10.4" stroke="#c98a2e" strokeWidth="1" />
    <path d="M21 1.5h84v3.7H21Z" fill="#6fa8d8" /><path d="M21 5.2h84v4H21Z" fill="#4d87bd" /><path d="M21 9.2h84v3.3H21Z" fill="#386a9c" />
    <path d="M105 1.5c2 1 2 2.7 0 3.7 2 1 2 3 0 4 2 1 2 2.3 0 3.3L123 8.3V5.7Z" fill="#f2d3a6" />
    <path d="M105 9.2c2 1 2 2.3 0 3.3L123 8.3V7Z" fill="#dcb481" />
    <path d="M121.4 5.3 131 7l-9.6 1.7Z" fill={lead} />
  </svg>
);
/** Left in the fold of the open book. */
export const BookPencil = () => <span className="book__pencil" aria-hidden="true"><PencilArt /></span>;
