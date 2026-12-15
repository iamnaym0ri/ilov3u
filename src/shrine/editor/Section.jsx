// One part of the shrine editor (request 445 B1): its title row (a small red dot once something in it
// changed), and its inside, which opens and closes with a soft height animation (grid rows 0fr to 1fr,
// so nothing jumps and nothing is measured).
export default function Section({ id, title, summary, open, changed, onToggle, children }) {
  return (
    <section className="editor-section" data-open={open || undefined} aria-labelledby={`editor-${id}-title`}>
      <button type="button" className="editor-section__head" id={`editor-${id}-title`} aria-expanded={open} aria-controls={`editor-${id}`} onClick={onToggle}>
        <span className="editor-section__title">
          {title}
          {changed && <i className="editor-section__dot" aria-label=", changed" role="img" />}
        </span>
        {summary && <span className="editor-section__summary">{summary}</span>}
        <svg className="editor-section__chev" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      <div className="editor-section__body" id={`editor-${id}`} inert={!open || undefined}>
        <div className="editor-section__inner">{children}</div>
      </div>
    </section>
  );
}
