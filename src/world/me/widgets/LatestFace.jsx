// "latest from them" as the iPhone draws it (ios/App/Widgets/Latest), with its numbers (latestSizes.js): the shelf, what they sent last on it
// (the children), the birds, and under the shelf their picture and when. For the page about the widgets, and for the lab's sheet of every state.
import { widgetArt } from "./widgetArt.js";
import { latestPlaces } from "./latestSizes.js";
import "./widgetFaces.css";
import "./latestFace.css";

const px = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
const Pic = ({ name, dark, style }) => <span className="wg-pic" style={style} dangerouslySetInnerHTML={{ __html: widgetArt(name, dark) }} />;
const Bird = ({ who, at, bird, dark }) => at && <Pic name={`bird-${who}`} dark={dark} style={{ left: at.x - bird.w * (who === "you" ? 0.538 : 0.462), top: at.y - bird.h, width: bird.w, height: bird.h }} />;

/** `thing`, `wide`, `paper`: what stands there (latestPlaces); `line`: the words; `picture`: their picture's address, or a letter. `children`: called with the places. */
export function LatestFace({ w = 158, h = 158, thing = "sheet", wide, paper, line, more = null, picture = null, dark = false, mono = false, children }) {
  const p = latestPlaces(w, h, { thing, wide, paper }), { at } = p;
  return (
    <span className="wg-face wl-face" data-size={p.size} data-dark={dark || undefined} data-mono={mono || undefined} style={{ width: w, height: h, "--wg-u": `${p.u}px` }}>
      <Pic name="shelf" dark={dark} style={px(p.shelf)} />
      <span className="wl-thing" data-thing={thing} style={px(at)}>{children?.(p)}</span>
      <Bird who="you" at={p.you} bird={p.bird} dark={dark} />
      <Bird who="them" at={p.them} bird={p.bird} dark={dark} />
      <span className="wl-line" style={{ left: p.line.x, width: p.line.w, top: p.line.y, fontSize: p.line.font }}>
        {picture && <i className="wl-who" style={{ width: p.line.face, height: p.line.face, fontSize: p.line.face * 0.52 }}>{picture.length > 2 ? <img src={picture} alt="" /> : picture}</i>}
        <b>{line}{more && <small>{more}</small>}</b>
      </span>
    </span>
  );
}

/** A little drawing for the page about the widgets (nobody's): a cat and a heart. */
export const SampleSheet = () => (
  <svg className="wl-sheet" viewBox="0 0 200 200" fill="none" stroke="#46304f" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" style={{ background: "#fff8f3" }}>
    <path d="M54 88C52 70 53 56 57 47 60 50 66 58 76 62 91 58 107 58 122 62 131 57 138 50 142 46 146 56 147 72 144 90 147 104 145 121 134 132 123 141 77 142 65 133 54 124 51 106 54 88Z" />
    <path d="M75 93c3-5 8-5 11-1M113 92c3-5 8-5 11 0M96 108c2 2 5 2 7 0M99.500 110c0 6-7 9-11 4M99.500 110c0 6 7 9 11 4M42 101l20 4M40 114l21-1M158 100l-20 5M160 113l-21 0" />
    <path d="M150 62C143 55 137 49 141 43 145 38 150 42 151 47 153 41 159 38 163 44 166 50 157 57 150 62Z" stroke="#f0649a" strokeWidth="4.500" />
    <path d="M70 110c3 1 6 1 8 0M121 110c3 1 6 1 8 0" stroke="#f0649a" />
    <circle cx="99" cy="149" r="5.500" stroke="#f7c63e" strokeWidth="3" />
  </svg>
);
