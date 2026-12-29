import { Teacup } from "../../../games/luck/cups/Cups.jsx";

// Three teacups on a tray under a silver dome. Opening lifts the dome off and away; the cups give a
// little clink.
export default function TeaGift({ open }) {
  return (
    <span className="tea" data-open={open || undefined}>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <ellipse className="tea-tray tea-tray--under" cx="170" cy="342" rx="160" ry="46" />
        <ellipse className="tea-tray" cx="170" cy="332" rx="160" ry="46" />
        <ellipse className="tea-tray tea-tray--in" cx="170" cy="331" rx="140" ry="36" />
        {[36, 122, 208].map((x, i) => (
          <g key={x} className="tea__cup" style={{ "--i": i }}>
            <Teacup x={x} y={i === 1 ? 260 : 250} size={96} />
          </g>
        ))}
        <g className="tea__dome">
          <path className="tea-dome" d="M34 326C34 196 92 116 170 116S306 196 306 326C306 346 34 346 34 326Z" />
          <path className="tea-dome__shade" d="M232 138C280 176 304 246 304 326C304 334 276 338 236 340C262 270 262 196 232 138Z" />
          <path className="tea-dome__shine" d="M66 292C68 230 88 184 122 154" />
          <path className="tea-dome__shine" d="M140 144C146 141 151 139 156 138" />
          <path className="tea-dome tea-dome--rim" d="M26 322C70 342 270 342 314 322L318 336C270 358 70 358 22 336Z" />
          <path className="tea-dome" d="M150 116C150 108 158 106 160 102H180C182 106 190 108 190 116C178 121 162 121 150 116Z" />
          <circle className="tea-knob" cx="170" cy="86" r="17" />
          <path className="tea-dome__shine" d="M161 82C162 78 165 75 169 75" />
          <path className="jar-thread" d="M157 100C162 104 178 104 183 100" />
          <path className="jar-bow" d="M170 104C156 90 138 92 140 102C142 111 158 110 170 104ZM170 104C184 90 202 92 200 102C198 111 182 110 170 104Z" />
          <path className="jar-thread" d="M168 105C162 118 166 128 156 140M172 105C180 116 176 130 188 138" />
        </g>
      </svg>
    </span>
  );
}
