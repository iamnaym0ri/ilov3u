import { SWATCHES } from "../../../games/luck/fortune/colours.js";

// A fortune cookie on a little plate: one folded shell with a crack through its middle. Opening
// breaks it in two, a few crumbs jump, and the slip rolls out with the words. The same parts close
// it again, so whoever writes it sees their words go in.
const LEFT = "M172 128C112 118 60 160 48 226C41 266 60 290 92 290C128 290 156 266 170 236L163 214L176 194L161 174L175 152Z";
const RIGHT = "M172 128C230 119 281 160 293 226C300 266 281 290 249 290C213 290 185 266 170 236L163 214L176 194L161 174L175 152Z";
const CRACK = "M172 128L175 152L161 174L176 194L163 214L170 236";
const CRUMBS = [[150, 150, -46, -40, 5], [186, 146, 42, -52, 4], [160, 190, -70, 6, 6], [182, 204, 66, -8, 5], [168, 170, 8, -70, 4], [172, 226, -20, 40, 5]];

export default function FortuneGift({ fortune, open, children }) {
  const long = (fortune?.text ?? "").length;
  return (
    <span className="ftg" data-open={open || undefined}>
      <svg viewBox="0 -30 340 400" aria-hidden="true">
        <ellipse className="ftg-plate" cx="170" cy="318" rx="150" ry="46" />
        <ellipse className="ftg-plate ftg-plate--in" cx="170" cy="312" rx="112" ry="30" />
        <path className="ftg-plate__line" d="M38 326C70 352 118 360 170 360S270 352 302 326" />
        <g className="ftg__half ftg__half--l">
          <path className="ftg-shell" d={LEFT} />
          <path className="ftg-toast" d="M48 226C41 266 60 290 92 290C128 290 156 266 170 236C146 256 118 268 94 266C70 264 54 250 48 226Z" />
          <path className="ftg-fold" d="M168 234C150 204 122 188 88 194M80 176C96 158 118 148 142 146" />
          <path className="ftg-shine" d="M66 214C74 186 94 162 122 150" />
          <path className="ftg-edge" d="M172 128C112 118 60 160 48 226C41 266 60 290 92 290C128 290 156 266 170 236" />
          <path className="ftg-crack" d={CRACK} />
        </g>
        <g className="ftg__half ftg__half--r">
          <path className="ftg-shell" d={RIGHT} />
          <path className="ftg-toast" d="M293 226C300 266 281 290 249 290C213 290 185 266 170 236C194 256 222 268 246 266C270 264 287 250 293 226Z" />
          <path className="ftg-fold" d="M173 234C191 204 219 188 253 194M262 178C250 162 236 152 220 148" />
          <path className="ftg-edge" d="M172 128C230 119 281 160 293 226C300 266 281 290 249 290C213 290 185 266 170 236" />
          <path className="ftg-crack" d={CRACK} />
        </g>
        {CRUMBS.map(([x, y, dx, dy, r], i) => (
          <path key={i} className="ftg__crumb" style={{ "--dx": `${dx}px`, "--dy": `${dy}px` }} d={`M${x - r} ${y}L${x - 1} ${y - r}L${x + r} ${y - 1}L${x + 1} ${y + r}Z`} />
        ))}
      </svg>
      <span className="ftg__slip" data-long={long > 90 || undefined}>
        {children ?? (
          <>
            <span className="ftg__words">{fortune?.text}</span>
            {fortune?.colour && (
              <span className="ftg__lucky">
                <i style={{ background: SWATCHES[fortune.colour] ?? "#c9a8f5" }} />
                {fortune.colour}
                {fortune.thing ? `, and ${fortune.thing}` : ""}
              </span>
            )}
          </>
        )}
      </span>
    </span>
  );
}
