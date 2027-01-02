// The little moving box that carries "moving in" about (Float.jsx): the same box as in the room, with a face. Its eyes, its lids and its
// mouth lie on sheets of their own, so they can look about, blink and smile without anything being drawn again.
import { Strokes } from "./things.jsx";

const Sheet = ({ className, children }) => (
  <svg className={className} viewBox="0 0 64 46" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const INK = "#5b3120";
/** Behind what looks out of it. */
export const FaceBack = () => (
  <Sheet className="fs-box__back">
    <Strokes of={[["w", "w_", 1.3, "M12 12 19 3h26l7 9Z"], ["k", "", 0, "M10 12.500h44l-4 5H14Z"], ["w-", "w_", 1.3, "M8 14h48l-4-5H12Z"]]} />
  </Sheet>
);
/** In front of it: the card, its flaps, the tape, and the face. */
export const FaceFront = () => (
  <>
    <Sheet className="fs-box__front">
      <Strokes
        of={[
          ["w", "w_", 1.9, "M8 14h48v26a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4Z"],
          ["w-", "", 0, "M55 15v25a3 3 0 0 1-3 3H41c6-7 8-16 6-28Z"],
          ["w+", "", 0, "M9 15h40c-12 2.5-28 3-40 2.600Z"],
          ["g+", "g", 1, "M28 14h8v8.500l-2-1.4-2 1.4-2-1.4-2 1.400Z"],
          ["w+", "w_", 1.5, "M8 14 1 22.5 13.5 24 20 14Z"],
          ["w", "w_", 1.5, "M56 14l7 8.500L50.5 24 44 14Z"],
        ]}
      />
      <path d="M17.5 35.500a3.6 2.2 0 1 0 .01 0ZM46.5 35.500a3.6 2.2 0 1 0 .01 0Z" fill="#e8808f" opacity=".75" />
    </Sheet>
    <Sheet className="fs-box__eyes">
      <g className="fs-box__open">
        <path d="M22.5 27.200a2.9 3.7 0 1 0 .01 0ZM41.5 27.200a2.9 3.7 0 1 0 .01 0Z" fill={INK} />
        <path d="M21.4 28.900v.01M40.4 28.900v.01" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </g>
      <path className="fs-box__glad" d="M18.7 32c1.8-3.8 5.8-3.8 7.6 0M37.7 32c1.8-3.8 5.8-3.8 7.6 0" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
    </Sheet>
    <Sheet className="fs-box__mouth">
      <path className="fs-box__smile" d="M28.8 35.500c1.6 2.6 4.8 2.6 6.4 0" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
      <path className="fs-box__oh" d="M32 34.600a2.5 2.9 0 1 0 .01 0Z" fill={INK} />
    </Sheet>
  </>
);
