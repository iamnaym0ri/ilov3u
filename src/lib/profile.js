import { readCard, useNames } from "./account.js";

/**
 * This person's name and photo, for the home stage and the companion: both from their own card,
 * which their sealed profile item carries (phase 4c; the server holds neither, and since phase 5d
 * reads no old `public_profile` either). `song` stays null until songs get a featured pick again.
 */
export function usePublicProfile() {
  const { myName } = useNames();
  return { data: { name: myName ?? "", avatarUrl: readCard()?.picture ?? null, song: null } };
}
