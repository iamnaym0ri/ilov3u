import { Suspense, lazy, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { isAppShell } from "../../lib/native.js";
import { onOpenPet, usePet } from "../pet/usePet.js";
import { useReminders } from "./useReminders.js";
import Guard from "../../shared/guard/Guard.jsx";

// The pet is a chunk of its own: the website never downloads it, and neither does a couple without one.
const PetLayer = lazy(() => import("../pet/PetLayer.jsx"));
const PetSheets = lazy(() => import("../pet/PetSheets.jsx"));

// Where the couple's pet is mounted (round 7; before it the companions of phase 6, whose loop and measuring it still uses:
// README.md). In the app it lives on the five main pages: one layer for the whole shell, kept across the tabs, so it keeps its place
// and what it was doing. Nothing at all shows on an app whose core doesn't know the pet yet (usePet.js petReady).
export default function CompanionHost() {
  return isAppShell() ? <OurPet /> : null;
}

function OurPet() {
  const it = usePet();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(null); // "care" | "adopt" | "film"
  useReminders(it);
  useEffect(() => onOpenPet(setOpen), []);
  if (!it.ready || (!it.pet && !open)) return null;
  return (
    <Suspense fallback={null}>
      {it.pet && (
        <Guard kind="quiet" name="pet layer" at={pathname}>
          <PetLayer {...it} />
        </Guard>
      )}
      <Guard kind="quiet" name="pet sheets" at={open} onBroke={() => setOpen(null)}>
        <PetSheets {...it} open={open} onOpen={setOpen} />
      </Guard>
    </Suspense>
  );
}
