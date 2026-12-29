// A lavender envelope with a red heart seal. Opening: the seal goes, the flap folds back and the
// card slides up out of it.
export default function QuizGift({ count = 1, open }) {
  return (
    <span className="qzg" data-open={open || undefined}>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <path className="qzg-paper qzg-paper--in" d="M22 190a14 14 0 0 1 14-14H304a14 14 0 0 1 14 14V360a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14Z" />
        <path className="qzg-paper qzg-paper--in qzg__back" d="M28 180L160 66a16 16 0 0 1 20 0L312 180Z" />
      </svg>
      <span className="qzg__card">
        <small>how well do you</small>
        <b>know me?</b>
        <i>{count === 1 ? "one question" : `${count} questions`}</i>
      </span>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <path className="qzg-paper" d="M22 194L150 296a32 32 0 0 0 40 0L318 194V360a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14Z" />
        <path className="qzg-fold" d="M28 369L136 286M312 369L204 286" />
        <g className="qzg__flap">
          <path className="qzg-paper qzg-paper--flap" d="M30 177H310C318 180 319 190 312 196L186 300a26 26 0 0 1-32 0L28 196C21 190 22 180 30 177Z" />
        </g>
        <g className="qzg__seal">
          <circle className="qzg-wax" cx="170" cy="292" r="29" />
          <path className="qzg-wax qzg-wax--heart" d="M170 307C158 299 153 292 153 286C153 280 157 277 162 277C165 277 168 279 170 282C172 279 175 277 178 277C183 277 187 280 187 286C187 292 182 299 170 307Z" />
        </g>
      </svg>
    </span>
  );
}
