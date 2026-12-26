// The sketchbook on the play page (round 3): the open book and the partner's phone, and what comes up out of them.
import { useMemo, useRef } from "react";
import { useNames } from "../../lib/account.js";
import { useScreens } from "../../lib/drawnScreens.js";
import SketchSection, { BookPencil, LeftPage, sheetWide } from "./SketchSection.jsx";
import { isFromGame, usePieces } from "./pieces.js";
import { useDesk } from "./useDesk.jsx";

export default function Sketchbook({ onAll }) {
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const screens = useScreens();
  const root = useRef(null);
  const places = { next: useRef(null), theirs: useRef(null), phone: useRef(null), book: useRef(null) };
  const { ready, pieces } = usePieces({ first: 6 });
  const own = useMemo(() => pieces.filter((piece) => !isFromGame(piece)), [pieces]);
  const theirs = own.find((piece) => !piece.mine) ?? null;
  const desk = useDesk({
    list: own,
    ready,
    placeOf: (id) => root.current?.querySelector(`[data-piece="${CSS.escape(id)}"] .piece`) ?? null,
    spots: {
      // The page's place in the open book, made as wide as the page that's coming.
      page: (done, inked) => {
        const node = places.next.current;
        if (!node) return null;
        node.style.width = `${sheetWide(done?.kind === "note" ? 1 : 0.8)}cqw`;
        node.style.aspectRatio = done?.kind === "note" ? 1 : 0.8;
        node.toggleAttribute("data-blank", !inked && !done);
        return node;
      },
      phone: () => places.phone.current,
      book: () => places.book.current,
    },
    bookInside: (
      <>
        <LeftPage still piece={theirs} name={name} signature={names.signature} screen={theirs?.kind === "phone" ? screens.data?.mine[theirs.drawing.on] : null} />
        <BookPencil />
      </>
    ),
  });
  return (
    <div ref={root}>
      <SketchSection places={places} landed={desk.landed} away={desk.away} up={desk.up} inert={desk.busy} onAll={onAll} onOpen={desk.look} onDraw={desk.draw} />
      {desk.inFront}
    </div>
  );
}
