import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api } from "../../lib/api.js";
import { useChatSummary } from "../../lib/chat.js";
import { keptCurrent, staleAfter } from "../../lib/firstFrame.js";
import { useNotes } from "../../lib/notes.js";
import { useNames } from "../../lib/account.js";
import { namedTap, tapByKey } from "../../../shared/taps.js";
import { nameOf, useJarSummary } from "../mail/useMail.js";
import HomeIcon from "./icons.jsx";
import { duoSummaryKey } from "../play/together/useDuo.js";
import { MADE_GAMES } from "../../../shared/duo/gift.js";
import { SignalGlyph } from "../chat/signals.jsx";

const plural = (count, one, many) => (count === 1 ? one : many.replace("#", count > 9 ? "9+" : count));

function chatPreview(chat, partner) {
  const last = chat?.last;
  if (!last) return null;
  const who = last.sender === chat.me ? "you" : last.sender === chat.partner ? partner : "";
  // A signal shows its drawn picture, as in the chat (#289): never an emoji as an icon.
  if (!last.once && !last.spoiler && !last.spoilerCaption && last.kind === "tap") {
    const tap = tapByKey[last.body] ?? namedTap(last.body, last.signal ?? {});
    return (
      <>
        {who}:{" "}
        <span className="home-glance__signal">
          <SignalGlyph tap={tap} size={15} />
        </span>{" "}
        {tap.label}
      </>
    );
  }
  // A spoiler or a view-once never shows here.
  const what = last.once
    ? "a view-once"
    : last.spoiler || last.spoilerCaption
      ? "a spoiler"
      : last.kind === "text"
        ? last.body
        : last.kind === "deleted"
          ? "message unsent"
          : ({ image: "a photo", gif: "a GIF", sticker: "a sticker", voice: "a voice note", song: "a song" }[last.kind] ?? "a message");
  return `${who}: ${what}`;
}

/** Scrolls to a part of the shrine (what changed lately) instead of leaving the page. */
function scrollToPart(id) {
  const node = document.getElementById(id);
  if (!node) return;
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  node.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
}

/**
 * What's going on in the app right now, one line each, every line a way in: unread messages, little
 * notes and letters, fresh jar notes, something the partner made for you, and their changes to the shrine
 * (`shrine`: their notices this phone hasn't seen). Anything that isn't there yet simply doesn't show.
 */
export default function GlanceCard({ shrine }) {
  const names = useNames();
  const notes = useNotes().data;
  const chat = useChatSummary().data;
  // Same cache entries as the tab bar and the note jar, so these cost nothing extra.
  const jar = useJarSummary().data;
  // Something the partner made and sent (phase 7b: a bouquet, a look, a photo puzzle, a quiz…), not
  // opened yet: the play-together list's own cache entry, so it costs nothing extra.
  const duo = useQuery({ queryKey: duoSummaryKey, queryFn: ({ signal }) => api("/me/duo", { signal }), retry: false, staleTime: staleAfter(30_000), refetchOnWindowFocus: () => !keptCurrent() }).data;
  const made = MADE_GAMES.filter((game) => duo?.games?.[game]?.live?.yourTurn);

  // The partner's name from their sealed profile item ("your partner" until this phone has it).
  const other = names.partner;
  const from = nameOf(names.signature).toLowerCase();
  const rows = [];
  // New notes come first: the partner's little notes, then the jar. Each is marked new until this person has
  // seen it (opening a note, or pulling from the jar, clears it everywhere at once).
  const unreadNotes = (notes?.notes ?? []).filter((note) => !note.openedAt);
  const unreadNote = unreadNotes[0];
  if (unreadNotes.length > 0)
    rows.push({
      key: "notes",
      icon: "note",
      fresh: true,
      to: unreadNotes.length === 1 ? `/world/mail?note=${unreadNote.id}` : "/world/mail",
      title: plural(unreadNotes.length, `a new little note from ${from} ♡`, `# new little notes from ${from} ♡`),
      detail: `“${unreadNote.title}”`,
    });
  if (jar?.fresh > 0)
    rows.push({
      key: "jar",
      icon: "jar",
      fresh: true,
      to: "/world/mail#note-jar",
      title: plural(jar.fresh, "a new note in your jar", "# new notes in your jar"),
      detail: "pull one whenever you like ♡",
    });
  if (notes?.unreadLetters > 0)
    rows.push({ key: "letters", icon: "letter", fresh: true, to: "/world/mail", title: plural(notes.unreadLetters, "a letter for you", "# letters for you"), detail: "sealed with love, waiting to be opened" });
  if (chat?.unread > 0)
    rows.push({ key: "chat", icon: "chat", to: "/world/chat", title: `${plural(chat.unread, "a new message", "# new messages")} from ${other}`, detail: chatPreview(chat, other) });
  if (made.length > 0)
    rows.push({
      key: "made",
      icon: "quiz",
      fresh: true,
      to: made.length === 1 ? `/world/play?duo=${made[0]}` : "/world/play",
      title: plural(made.length, `something new from ${other} ♡`, `# new things from ${other} ♡`),
      detail: "made just for you, waiting to be opened",
    });

  // The partner's changes to the shrine since this phone last looked (their notices, phase 5b).
  const decorated = shrine ?? [];
  if (decorated.length)
    rows.push({
      key: "shrine",
      icon: "pin",
      part: "shrine-notices-title",
      title: plural(decorated.length, `${other} decorated the shrine ♡`, `${other} decorated the shrine # times ♡`),
      detail: "come and see what changed",
    });

  return (
    <section className="app-card app-card--flush home-glance" aria-labelledby="home-glance-title" data-companion-avoid>
      <header className="app-card__head">
        <h2 id="home-glance-title" className="app-card__title">
          what’s new <span aria-hidden="true">♡</span>
        </h2>
        {rows.length > 0 && <span className="home-glance__count">{rows.length} new</span>}
      </header>
      <ul className="app-list home-glance__list">
        {rows.length === 0 && (
          <li className="app-row home-glance__calm">
            <span className="app-row__icon" data-kind="heart">
              <HomeIcon name="heart" />
            </span>
            <span className="app-row__text">
              all caught up ♡
              <small>nothing new since you last looked</small>
            </span>
          </li>
        )}
        {rows.map((row) => (
          <li key={row.key} className="app-row app-row--more" data-kind={row.key} data-fresh={row.fresh || undefined}>
            {row.to ? (
              <Link to={row.to}>
                <Row row={row} />
              </Link>
            ) : (
              <button type="button" onClick={() => scrollToPart(row.part)}>
                <Row row={row} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ row }) {
  return (
    <>
      <span className="app-row__icon" data-kind={row.key}>
        <HomeIcon name={row.icon} />
      </span>
      <span className="app-row__text">
        <span className="home-glance__title">{row.title}</span>
        {row.detail && <small>{row.detail}</small>}
      </span>
      {row.badge && <span className="home-glance__badge">{row.badge}</span>}
      {row.fresh && !row.badge && <span className="home-glance__new" aria-hidden="true" />}
    </>
  );
}
