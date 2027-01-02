// Whether this phone still has the slideshow to see (Intro.jsx): in the app only, once per install,
// and only for someone who is signed out. It's a flag on this phone, kept as they reach the sign-in or
// skip. A phone from a build before the slideshow has no flag, so it's shown there once too, signed out.
//
// It's not for someone who has been here before (`back`: this phone remembers how they signed in, request
// 559), nor for someone with something more urgent in front of them: an invite to open, or a session
// that ended or an account that's paused, which the sign-in explains (AppSignIn.jsx).
//
// Nothing here imports the slideshow: the front door reads this before it loads anything.

export const SEEN = "ilov3u:intro-seen";
/** How many pages it has (pages.js): the sign-in behind it shows as many dots. (scripts/test-intro.mjs compares them.) */
export const INTRO_PAGES = 7;

const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function introSeen(store = storage()) {
  try {
    return store?.getItem(SEEN) === "yes";
  } catch {
    return false;
  }
}

export function keepIntroSeen(store = storage()) {
  try {
    store?.setItem(SEEN, "yes");
  } catch {
    // Nowhere to keep it: it's shown again next time.
  }
}

/** Decided once, as the app finds that nobody is signed in. */
export const wantsIntro = ({ app, seen, invited, ended, paused, back = false }) => Boolean(app && !seen && !back && !invited && !ended && !paused);
