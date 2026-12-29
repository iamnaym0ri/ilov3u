// What takes the most room of what this person sent in the chat, biggest first (RoomPage.jsx). Pure: it reads the core's
// items, which name each file's size. One message is one thing here: a bundle goes as a whole, like in the chat.

/** `kept`: ids of what either of them keeps in "our memories". -> [{ id, size, parts, seconds, part, kept }] */
export function heaviest(items = [], kept = new Set()) {
  return items
    .filter((item) => item?.mine && item.state === "open" && !item.viewOnce && item.kind === "chat" && item.body?.type === "image" && item.body.album?.length)
    .map((item) => {
      const { album } = item.body;
      const film = album.find((one) => one.type === "video");
      return {
        id: item.id,
        size: (item.files ?? []).reduce((all, file) => all + (Number(file.size) || 0), 0),
        parts: album.length,
        seconds: film ? Math.max(1, Math.round(Number(film.duration) || 0)) : 0,
        part: Number(album[0].part) || 0,
        kept: kept.has(item.id),
      };
    })
    .filter((one) => one.size > 0)
    .sort((a, b) => b.size - a.size);
}

const PAGE = 400;
/** Every chat item, a page at a time (a long chat isn't handed over in one piece). `read`: core.items. */
export async function everyItem(read) {
  const all = [];
  let before;
  for (;;) {
    const page = await read({ kinds: ["chat"], limit: PAGE, ...(before === undefined ? {} : { before }) });
    all.push(...page.filter((item) => item.mine && item.files?.length));
    const first = Math.min(...page.map((item) => item.place ?? 0));
    if (page.length < PAGE || !(before === undefined || first < before)) return all;
    before = first;
  }
}
