// Birthdays on the phone (phase 5d; QC phase 5, F2): each person's birthday is a field of their own
// sealed `profile` item ("MM-DD"), set on their card (lib/account.js saveCard). The Me tab and the
// companion greet from these items, in this phone's own day (shared/birthday.js words it); the
// server holds no birthday and greets nobody.
import { useQuery } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { readCard } from "./account.js";
import { phoneDay } from "./days.js";
import { birthdayWords, birthdaysFromItems, cleanBirthday } from "../../shared/birthday.js";

const PROFILE = "profile";
export const birthdaysKey = ["core", "birthdays"];
export { birthdaysFromItems };

/**
 * The Me tab's birthday words for today on this phone: { greeting, line, mine, theirs, birthdays }
 * (`birthdays`: both "MM-DD" or null). This
 * person's own comes from their profile item, else their card on this phone (not shared yet).
 */
export function useBirthdayWords({ core = defaultCore } = {}) {
  const items = useQuery({
    queryKey: birthdaysKey,
    enabled: coreAvailable(),
    ...fromStore([PROFILE]),
    queryFn: async () => birthdaysFromItems(await core().items({ kinds: [PROFILE] }).catch(() => [])),
  });
  const birthdays = { mine: items.data?.mine ?? cleanBirthday(readCard()?.birthday), theirs: items.data?.theirs ?? null };
  return { ...birthdayWords(phoneDay(), birthdays), birthdays };
}
