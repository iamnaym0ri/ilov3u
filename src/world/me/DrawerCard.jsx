import { useEffect, useRef, useState } from "react";
import { useOpenDrawer, useToday } from "../../lib/world.js";
import { phoneDay } from "../../lib/days.js";
import { haptic } from "../../lib/native.js";
import StickerArt from "../../shared/stickers/StickerArt.jsx";

// The little drawer (decision M9, phase 5c): once a day, in this person's own day and zone, an
// app-written keepsake (the same for everyone that day) whose sticker joins the sticker book the two
// of them share. Each opens their own (server/routes/me.js POST /me/drawer: one row per person per
// day). It's a real little drawer: it slides open and the sticker looks out.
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
  const line = drawer.isError ? "the little drawer is stuck. tap it once more?" : sticker ? null : showing ? "opening the little drawer…" : opened ? "opened today · another tomorrow" : "psst… a little surprise";
  return (
    <section className="app-card me-drawer" aria-labelledby="me-drawer-title">
      <button
        type="button"
        className="me-drawer__button"
        aria-expanded={showing}
        disabled={drawer.isPending}
        onClick={() => {
          setOpen(true);
          if (!opened && !drawer.data && !drawer.isPending) {
            haptic("light");
            drawer.mutate();
          }
        }}
      >
        <span className="me-drawer__art" aria-hidden="true">
          <svg viewBox="0 0 112 92">
            <path d="M14 88v-6M98 88v-6" stroke="var(--mat-kraft-line)" strokeWidth="6" strokeLinecap="round" />
            <rect x="4" y="22" width="104" height="60" rx="12" fill="var(--mat-kraft)" stroke="var(--mat-kraft-line)" strokeWidth="2" />
            <rect x="13" y="31" width="86" height="42" rx="7" fill="var(--mat-kraft-line)" />
          </svg>
          {sticker && (
            <span className="me-drawer__sticker" data-out="">
              <StickerArt art={sticker.art} size={62} />
            </span>
          )}
          <svg viewBox="0 0 112 92">
            <g className="me-drawer__front">
              <rect x="13" y="31" width="86" height="42" rx="7" fill="var(--mat-cream)" stroke="var(--mat-kraft-line)" strokeWidth="2" />
              <rect x="19" y="37" width="74" height="30" rx="4" fill="none" stroke="var(--mat-cream-edge)" strokeWidth="1.6" />
              <g className="me-drawer__knob">
                <path d="M56 45.5v2" stroke="var(--mat-gold-line)" strokeWidth="2" strokeLinecap="round" />
                <path d="M56 61.5c-6.5-4.3-8.2-8.3-6.6-11.2 1.7-2.7 5.2-2 6.6.8 1.4-2.8 4.9-3.5 6.6-.8 1.6 2.9-.1 6.9-6.6 11.2Z" fill="var(--mat-ruby)" stroke="var(--mat-ruby-line)" strokeWidth="1.3" strokeLinejoin="round" />
              </g>
            </g>
          </svg>
        </span>
        <span className="me-drawer__words">
          <span className="me-drawer__title" id="me-drawer-title">the little drawer</span>
          <span className="me-drawer__line" role={showing ? "status" : undefined}>
            {sticker ? (
              <>
                <strong>{sticker.label ?? sticker.name ?? "a keepsake for your collection"}</strong>
                <br />
                it’s in your sticker book ♡
              </>
            ) : (
              line
            )}
          </span>
        </span>
      </button>
    </section>
  );
}
