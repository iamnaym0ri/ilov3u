// "{name} would love to draw on your wallpaper ♡" (request 568): a sealed item of its own, with its own notification (the
// core's notify.rs). Never a message, a badge or a row in the chat. Once a day at most; a new one takes the old one's place.
export const SCREEN_WISH = "screen_wish";
const DAY = 24 * 3600;

/** Until 1.0 (24) the wish was a chat message with exactly these words: those stay where they are, and aren't drawn. */
export const OLD_WISH = "can i have your wallpaper? then i can draw right on your real screen ♡ (play, our sketchbook, your phone)";
export const isOldWish = (item) => item?.kind === "chat" && item.body?.text === OLD_WISH;

const open = (items, mine) => items.filter((x) => x.kind === SCREEN_WISH && x.state === "open" && Boolean(x.mine) === mine);

let going = null;
/** Sends the wish, unless one went in the last day. Answers whether it's with them now ("sent", or "already"). */
export function wishForWallpaper(core, now = Date.now()) {
  going ??= (async () => {
    const mine = open(await core.items({ kinds: [SCREEN_WISH] }), true);
    if (mine.some((x) => now / 1000 - x.createdAt < DAY)) return "already";
    for (const old of mine) await core.delete(old.id);
    await core.send(SCREEN_WISH, { setAt: Math.floor(now / 1000) });
    return "sent";
  })().finally(() => (going = null));
  return going;
}

/** Is the partner still wishing for this phone's wallpaper? `given`: when the newest one was given (seconds), or null. */
export const wished = (items, given = null) => open(items, false).some((x) => x.createdAt > (given ?? 0));
