import { useEffect, useRef, useState } from "react";
import { useOpenDrawer, useToday } from "../../lib/world.js";
import { phoneDay } from "../../lib/days.js";
import StickerArt from "../../shared/stickers/StickerArt.jsx";

// The little drawer (decision M9, phase 5c): once a day, in this person's own day and zone, an
// app-written keepsake (the same for everyone that day) whose sticker joins the sticker book the two
// of them share. Each opens their own (server/routes/me.js POST /me/drawer: one row per person per
// day). The envelope is the old home's (phase 5b moved the home to the shrine and left it out).
export default function DrawerCard() {
  const today = useToday();
  const drawer = useOpenDrawer();
  const [open, setOpen] = useState(false);
  const data = today.data;
  // A new day on this phone: the day's drawer is a new one (asked once per day, so a server whose
  // idea of this person's zone is behind the phone's can't make it ask again and again).
  const asked = useRef(null);
  const { refetch } = today;
  useEffect(() => {
    const day = phoneDay();
    if (data?.day && data.day !== day && asked.current !== day) {
      asked.current = day;
      refetch();
    }
  }, [data?.day, refetch]);
  if (!data) return null;
  const opened = Boolean(data.drawer?.opened);
  const reward = data.drawer?.reward ?? drawer.data?.reward ?? null;
  const sticker = reward?.sticker ?? null;
  const showing = open || (opened && Boolean(sticker));
  return (
    <section className="app-card me-drawer" aria-labelledby="me-drawer-title">
      <header className="app-card__head">
        <h2 className="app-card__title" id="me-drawer-title">
          the little drawer
        </h2>
      </header>
      <button
        type="button"
        className="me-drawer__env"
        aria-expanded={showing}
        data-open={showing || undefined}
        disabled={drawer.isPending}
        onClick={() => {
          setOpen(true);
          if (!opened && !drawer.data && !drawer.isPending) drawer.mutate();
        }}
      >
        <svg className="me-drawer__art" viewBox="0 0 72 50" aria-hidden="true">
          <rect x="2" y="6" width="68" height="42" rx="4" fill="#fffaf3" stroke="#ca91ae" strokeWidth="1.6" />
          <path className="me-drawer__flap" d="M3 8 36 31 69 8" fill="#fae8f1" stroke="#ca91ae" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M36 28c-5-3.4-6.2-6.6-3.6-8 1.4-.7 2.8 0 3.6 1.1.8-1.1 2.2-1.8 3.6-1.1 2.6 1.4 1.4 4.6-3.6 8z" fill="#c9739f" />
        </svg>
        <span className="me-drawer__words">{opened ? "opened today · another tomorrow" : "psst… a little surprise"}</span>
      </button>
      {showing && (
        <div className="me-drawer__keepsake" role="status">
          {sticker ? (
            <>
              <StickerArt art={sticker.art} size={72} />
              <span>{sticker.label ?? sticker.name ?? "a keepsake for your collection"}</span>
              <small>it’s in your sticker book ♡</small>
            </>
          ) : (
            <span>{drawer.isError ? "The drawer is stuck. Tap again to retry." : "opening the little drawer…"}</span>
          )}
        </div>
      )}
    </section>
  );
}
