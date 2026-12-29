import { Pieces } from "../../../games/pastime/slide-us/Pieces.jsx";

// A flat puzzle box seen from above, tied with a red thread. Opening: the thread slips off, the lid
// lifts away and the pieces lie in the tray.
export default function PiecesGift({ src, n = 4, tiles, whole, open }) {
  return (
    <span className="pcb" data-open={open || undefined}>
      <svg viewBox="0 0 340 400" aria-hidden="true">
        <rect className="pcb-side" x="36" y="122" width="268" height="272" rx="20" />
        <rect className="pcb-tray" x="36" y="112" width="268" height="268" rx="20" />
        <rect className="pcb-tray pcb-tray--in" x="47" y="123" width="246" height="246" rx="11" />
      </svg>
      <span className="pcb__in">{src && tiles && <Pieces src={src} n={n} tiles={tiles} whole={whole} />}</span>
      <svg className="pcb__lid" viewBox="0 0 340 400" aria-hidden="true">
        <rect className="pcb-lid pcb-lid--side" x="28" y="112" width="284" height="286" rx="24" />
        <rect className="pcb-lid" x="28" y="102" width="284" height="280" rx="24" />
        <rect className="pcb-lid__edge" x="40" y="114" width="260" height="256" rx="15" />
        <path className="pcb-heart" d="M196 350C146 316 126 290 126 262C126 240 142 226 161 226C176 226 189 234 196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 290 246 316 196 350Z" />
        <path className="pcb-heart pcb-heart--a" d="M196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 270 264 278 260 286H240C246 274 236 264 226 266C214 266 210 276 216 286H196Z" />
        <path className="pcb-heart pcb-heart--b" d="M196 350C168 331 149 314 138 298L133 286H152C147 298 156 308 166 306C178 306 182 296 176 286H196Z" />
        <path className="pcb-heart pcb-heart--line" d="M196 350C146 316 126 290 126 262C126 240 142 226 161 226C176 226 189 234 196 248C203 234 216 226 231 226C250 226 266 240 266 262C266 290 246 316 196 350Z" />
        <g className="pcb__thread">
          <path className="pcb-thread" d="M88 102V396M28 172H312" />
          <path className="jar-bow" d="M88 172C70 152 46 154 48 168C50 181 72 180 88 172ZM88 172C106 152 130 154 128 168C126 181 104 180 88 172Z" />
          <path className="pcb-thread" d="M86 174C78 190 84 202 70 216M91 174C100 188 96 204 110 214" />
          <circle cx="88" cy="172" r="6" className="pcb-knot" />
        </g>
      </svg>
    </span>
  );
}
