import { flowerById } from "../../../games/artsy/bouquet/flowers.jsx";
import { Head, Stem } from "../../../games/artsy/bouquet/Bouquet.jsx";
import { CardTag, Ribbon, WrapBack, WrapFront, wrapById } from "../../../games/artsy/bouquet/wraps.jsx";
import { deep, light, mix } from "../../../games/artsy/bouquet/colour.js";

// A bouquet, wrapped the way a florist hands it over: its own paper folded in over the flowers and
// tied at the neck with a red thread. Opening pulls the thread, the two leaves of paper fall open to
// the sides and the flowers come up in three waves, the ones at the back first. Every part only has
// two resting places (gift.css, [data-open]), so the same film closes it again, from any moment.
const WAVES = 3;

export default function BouquetGift({ bouquet, open }) {
  const items = (bouquet?.items ?? []).filter((item) => flowerById(item.kind));
  const wrap = bouquet?.wrap ?? { id: "kraft", c: 0 };
  const paper = wrapById(wrap.id);
  const [c, a] = paper.colors[wrap.c ?? 0] ?? paper.colors[0];
  // The outer paper is always plain, in the wrap's own colour, so what's inside stays a surprise.
  const main = paper.id === "gingham" || paper.id === "hearts" ? light(a, 0.62) : paper.id === "cellophane" ? mix(c, a, 0.7) : c;
  const under = deep(main, 0.1), fold = deep(main, 0.32), ink = "#5b4569";
  return (
    <svg className="bqg" data-open={open || undefined} viewBox="0 0 340 400" role="img" aria-label={open ? "a bouquet" : "a wrapped bouquet"}>
      <g transform="translate(20 0)">
      <g className="bqg__papers">
        <WrapBack wrap={wrap} />
      </g>
      {Array.from({ length: WAVES }, (_, wave) => (
        <g key={wave} className="bqg__wave" style={{ "--wave": wave }}>
          {items.filter((_, i) => Math.floor((i * WAVES) / items.length) === wave).map((item) => (
            <Stem key={item.id} item={item} />
          ))}
          {items.filter((_, i) => Math.floor((i * WAVES) / items.length) === wave).map((item) => (
            <Head key={item.id} item={item} />
          ))}
        </g>
      ))}
      <g className="bqg__leaf bqg__leaf--under">
        <path d="M150 312C172 270 236 232 252 206C246 150 214 108 166 86C156 82 146 82 140 88C122 118 108 200 118 262Z" fill={under} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M236 200C212 226 180 252 158 292M214 142C196 170 178 214 160 262" fill="none" stroke={fold} strokeOpacity="0.32" strokeWidth="1.3" strokeLinecap="round" />
      </g>
      <g className="bqg__leaf bqg__leaf--over">
        <path d="M150 312C128 270 64 232 48 206C54 150 86 108 134 86C144 82 154 82 160 88C182 122 196 206 176 266Z" fill={main} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M160 88C182 122 196 206 176 266C172 270 168 276 164 284C178 210 172 140 152 86C155 86 158 86 160 88Z" fill="#fff" opacity="0.28" />
        <path d="M66 202C92 230 122 256 142 292M88 142C108 176 126 220 140 264M122 104C138 150 146 200 148 248" fill="none" stroke={fold} strokeOpacity="0.32" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M62 190C72 154 92 126 120 108" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className="bqg__crown">
        <path d="M137 92C126 70 116 58 122 46C130 50 134 52 138 44C144 34 152 34 156 44C162 36 170 36 172 48C178 46 184 50 182 58C178 70 168 80 163 92Z" fill={mix(main, under, 0.4)} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M143 88C140 74 134 64 131 54M150 88C150 72 149 58 148 46M157 88C160 74 166 64 171 54" fill="none" stroke={fold} strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" />
      </g>
      <g className="bqg__thread">
        <path className="bqg__knot-end" d="M148 92C140 104 142 116 132 126M152 92C160 106 156 120 168 132" />
        <path className="bqg__knot-loop bqg__knot-loop--l" d="M150 91C138 78 122 80 124 90C126 99 141 97 150 91Z" />
        <path className="bqg__knot-loop bqg__knot-loop--r" d="M150 91C162 78 178 80 176 90C174 99 159 97 150 91Z" />
        <path className="bqg__knot-band" d="M136 90C144 95 156 95 164 90" />
        <circle cx="150" cy="91.5" r="3.6" />
      </g>
      <WrapFront wrap={wrap} />
      <Ribbon ribbon={bouquet?.ribbon} />
      <g className="bqg__card">{bouquet?.card ? <CardTag text={bouquet.card} /> : null}</g>
      </g>
    </svg>
  );
}
