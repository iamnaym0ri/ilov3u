// The thumb kiss, once, in the app's shell: it hears the partner's thumb wherever this person is in the app, says so
// (ThumbNotice), and opens the place (ThumbPlace) from there or from the heart between the two pictures on Us.
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { useAccount, useCard, usePartnerCard } from "../../../../lib/account.js";
import { useSession } from "../../../../lib/session.js";
import { onOpenThumb, useThumb, useThumbLine } from "../../../../lib/thumb.js";
import { critterOf } from "../critters.jsx";
import ThumbNotice from "./ThumbNotice.jsx";

const place = () => import("./ThumbPlace.jsx");
const ThumbPlace = /* @__PURE__ */ lazy(place);

export default function ThumbHost() {
  const session = useSession().data;
  const partner = session?.partner?.id ?? null;
  useThumbLine(partner);
  return partner ? <Host isFirst={(session.me?.id ?? "") < partner} /> : null;
}

/** `isFirst`: of the two ids the smaller one, so each of them has the same print on both phones. */
function Host({ isFirst }) {
  const { theirs } = useThumb();
  const their = usePartnerCard().data;
  const my = useCard(); // null until this person has a name
  const name = their?.name || "your person";
  const locked = Boolean(useAccount().data?.lockedNotifications);
  const { pathname } = useLocation();
  const [open, setOpen] = useState(null); // { from }
  useEffect(() => onOpenThumb((from) => setOpen({ from })), []);
  // Somewhere else (a notification was tapped): the place is gone.
  useEffect(() => setOpen(null), [pathname]);
  // It's here before anyone taps: every moment counts then.
  useEffect(() => {
    if (theirs) place().catch(() => {});
  }, [theirs]);
  const [mine, other] = isFirst ? ["whorl", "loop"] : ["loop", "whorl"];
  return (
    <>
      <ThumbNotice out={theirs && !open} there={Boolean(open)} kind={other} name={name} locked={locked} low={pathname.startsWith("/world/chat")} />
      {open && (
        <Suspense fallback={null}>
          <ThumbPlace from={open.from} me={mine} name={name} kinds={[critterOf(my, their), critterOf(their, my, "bunny", "cat")]} onClose={() => setOpen(null)} />
        </Suspense>
      )}
    </>
  );
}
