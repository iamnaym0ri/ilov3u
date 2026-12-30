// The little kraft tag on every gift: "from juno", "for mochi", on a red thread. Its words are plain
// text beside the drawing, so a long name takes a wider tag and two small lines, and VoiceOver reads the button, not the tag.
export default function Tag({ word, name, className = "" }) {
  return (
    <span className={`gift-tag ${className}`} data-long={String(name ?? "").length > 8 || undefined} aria-hidden="true">
      <svg className="gift-tag__thread" viewBox="0 0 40 24">
        <path d="M2 3C10 1 14 13 22 12S33 9 38 14" />
        <path d="M2 3C10 1 14 13 22 12S33 9 38 14" />
      </svg>
      <span className="gift-tag__card">
        <small>{word}</small>
        <b>{name}</b>
      </span>
    </span>
  );
}
