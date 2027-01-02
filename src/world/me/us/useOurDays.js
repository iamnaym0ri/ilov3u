// Everything on the two people's road, for the days card and the road itself (round 6): the calendar's milestones, days of
// their own, and the days everybody has, as the two of them keep them (occasions.js, lib/milestones.js).
import { useMemo } from "react";
import { usePartnerCard } from "../../../lib/account.js";
import { useBirthdayWords } from "../../../lib/birthday.js";
import { useRoadDays } from "../../../lib/milestones.js";
import { ourDays } from "./milestones.js";

const FAR = 1100; // so many days ahead are worked out
/** { list, kept, birthdays, them }: `list` in order from day one, one place for each day; empty before there's a day one. */
export function useOurDays(since, day, own) {
  const kept = useRoadDays();
  const { mine, theirs } = useBirthdayWords().birthdays;
  const them = usePartnerCard().data?.name ?? null;
  return useMemo(() => {
    const birthdays = { mine, theirs };
    const days = own?.filter((m) => !m.won); // (a victory they celebrated is a flag, no day of its own: wins.js)
    return { list: since && day >= 1 ? ourDays({ since, until: day + FAR, own: days, kept, birthdays, them }) : [], kept, birthdays, them };
  }, [since, day, own, kept, mine, theirs, them]);
}
