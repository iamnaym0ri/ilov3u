import Doll from "../../../games/artsy/paper-doll/Doll.jsx";

// A look, hanging in a small painted wardrobe: two doors held shut by a red thread round the knobs.
// Opening pulls the thread off, the doors swing out and whoever's in there steps forward.
export default function DollGift({ look, open }) {
  return (
    <span className="wdg" data-open={open || undefined}>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <path className="wdg-wood wdg-wood--deep" d="M44 380h26l-4 18H52ZM270 380h26l-8 18h-14Z" />
        <path className="wdg-wood" d="M30 44h280v332a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8Z" />
        <path className="wdg-wood wdg-wood--light" d="M18 40C70 36 96 30 118 16C140 4 200 4 222 16C244 30 270 36 322 40a5 5 0 0 1 4 6v6H14v-6a5 5 0 0 1 4-6Z" />
        <path className="wdg-heart" d="M170 40C160 33 155 28 155 22.5C155 18 158.5 15 162.5 15C165.7 15 168.5 16.7 170 19.3C171.5 16.7 174.3 15 177.5 15C181.5 15 185 18 185 22.5C185 28 180 33 170 40Z" />
        <path className="wdg-line" d="M118 28C104 34 88 37 70 38M222 28C236 34 252 37 270 38" />
        <rect className="wdg-in" x="42" y="54" width="256" height="318" rx="3" />
      </svg>
      <span className="wdg__in">{look?.look && <Doll look={look.look} backdrop={look.backdrop} label={look.text || "a look"} />}</span>
      <Door side="l" />
      <Door side="r" />
      <svg className="wdg__tie" viewBox="0 0 340 400" aria-hidden="true">
        <path className="wdg-thread" d="M156 218C160 208 180 208 184 218S160 232 156 222" />
        <path className="wdg-thread" d="M170 226C164 240 168 250 160 262M171 226C178 238 174 252 184 260" />
        <path className="wdg-bow" d="M170 226C158 214 144 216 146 225C148 233 161 231 170 226ZM170 226C182 214 196 216 194 225C192 233 179 231 170 226Z" />
      </svg>
      {look?.text && <span className="wdg__name" data-long={look.text.length > 20 || undefined}>{look.text}</span>}
    </span>
  );
}

function Door({ side }) {
  return (
    <span className={`wdg__door wdg__door--${side}`} aria-hidden="true">
      <svg viewBox="0 0 128 318">
        <g transform={side === "r" ? "translate(128 0) scale(-1 1)" : undefined}>
          <rect className="wdg-paint" x="1" y="1" width="126" height="316" rx="3" />
          <path className="wdg-panel" d="M16 74C16 38 40 20 64 20s48 18 48 54v72H16Z" />
          <path className="wdg-panel" d="M16 172h96v126H16Z" />
          <path className="wdg-stem" d="M64 132C62 112 66 96 64 78M64 118C54 116 48 108 46 98M64 108C74 106 80 98 82 88M64 280C62 256 66 236 64 214M64 262C52 260 46 250 44 240M64 250C76 248 82 238 84 226" />
          <path className="wdg-petal" d="M64 78C54 74 52 62 58 56C62 60 66 60 70 56C76 62 74 74 64 78ZM64 214C54 210 52 198 58 192C62 196 66 196 70 192C76 198 74 210 64 214Z" />
          <path className="wdg-petal wdg-petal--b" d="M46 98C38 96 35 88 39 82C42 85 46 85 49 82C54 88 52 95 46 98ZM82 88C74 86 71 78 75 72C78 75 82 75 85 72C90 78 88 85 82 88ZM44 240C36 238 33 230 37 224C40 227 44 227 47 224C52 230 50 237 44 240ZM84 226C76 224 73 216 77 210C80 213 84 213 87 210C92 216 90 223 84 226Z" />
          <circle className="wdg-knob" cx="116" cy="164" r="7" />
          <path className="wdg-knob__shine" d="M112.5 162a4.5 4.5 0 0 1 3.5-3" />
        </g>
      </svg>
    </span>
  );
}
