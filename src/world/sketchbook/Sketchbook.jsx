// The sketchbook on the play page (round 3): the open book and the partner's phone, and what comes up out of them.
import { useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { useNames } from "../../lib/account.js";
import { useScreens } from "../../lib/drawnScreens.js";
import { useSetup } from "../draw/setup/useSetup.jsx";
import { BookPencil } from "./art.jsx";
import { sheetWide } from "./rows.js";
import SketchSection, { LeftPage } from "./SketchSection.jsx";
import { isFromGame, usePieces } from "./pieces.js";
import { useDesk } from "./useDesk.jsx";

export default function Sketchbook({ onAll }) {
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const navigate = useNavigate();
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
  // The first time somebody goes near drawing on a phone, their own is set up first (round 4); then on it goes.
  const setup = useSetup();
  const draw = (next) => (next.place === "phone" && setup.first ? setup.show({ from: places.phone.current, then: () => desk.draw(next) }) : desk.draw(next));
  return (
    <div ref={root}>
      <SketchSection places={places} landed={desk.landed} away={desk.away} up={desk.up} inert={desk.busy || setup.up} onAll={onAll} onOpen={desk.look} onDraw={draw} onMine={(from) => (from ? setup.show({ from }) : navigate("/world/play?drawings=1"))} />
      {desk.inFront}
      {setup.inFront}
    </div>
  );
}
