// The sketchbook on the play page (round 3): the open book and the partner's phone, and what comes up out of them.
import { useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { askPushOnce } from "../../lib/pushQuestion.js";
import { sheetWide } from "./rows.js";
import SketchSection from "./SketchSection.jsx";
import { isFromGame, usePieces } from "./pieces.js";
import { useDesk } from "./useDesk.jsx";

/**
 * The card lies further down than the book: if it can't be seen whole, the page moves to it, still covered by the canvas. So the
 * drawing lands in sight, and so do the words that it's on its way.
 */
function inSight(phone) {
  const card = phone?.closest(".sketch__card");
  if (!card) return phone;
  const [box, floor] = [card.getBoundingClientRect(), document.querySelector(".app-tabs")?.getBoundingClientRect().top ?? window.innerHeight];
  const [over, under] = [box.bottom + 14 - floor, box.top - 96];
  if (over > 0 || under < 0) window.scrollBy(0, over > 0 ? Math.min(over, under) : under);
  return phone;
}

export default function Sketchbook({ onAll }) {
  const navigate = useNavigate();
  const root = useRef(null);
  const places = { next: useRef(null), theirs: useRef(null), phone: useRef(null) };
  const { ready, pieces } = usePieces({ first: 6 });
  const own = useMemo(() => pieces.filter((piece) => !isFromGame(piece)), [pieces]);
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
      phone: (done) => (done === undefined ? places.phone.current : inSight(places.phone.current)), // (asked without a word: on the way in)
    },
  });
  const queryClient = useQueryClient();
  // The one question there is (request 568): iOS's own, about notifications, if it never came.
  useEffect(() => {
    const timer = setTimeout(() => askPushOnce().then(() => queryClient.invalidateQueries({ queryKey: ["screen-doors"] })), 900);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div ref={root}>
      <SketchSection places={places} landed={desk.landed} away={desk.away} took={desk.took} up={desk.up} inert={desk.busy} onAll={onAll} onOpen={desk.look} onDraw={desk.draw} onMine={() => navigate("/world/play?drawings=1")} />
      {desk.inFront}
    </div>
  );
}
