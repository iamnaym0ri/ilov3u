import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { haptic } from "../../lib/native.js";
import { useCoreItems } from "../../lib/coreItems.js";
import { usePeople } from "../../lib/session.js";
import { useDailyStyle } from "../../shared/DailyStyle.jsx";
import MailHome from "./MailHome.jsx";
import { BoardScreen, LetterboxScreen, TicketsScreen } from "./MailScreens.jsx";
import { JarEditor } from "./MailWrite.jsx";
import { LetterRitual, NoteSheet, WriteChooser } from "./Ritual.jsx";
import { RevealLayer } from "./Reveal.jsx";
import { JarReveal, LetterReveal, MessageReveal, NoteReveal } from "./Reveals.jsx";
import { WaxDefs } from "./art.jsx";
import { useJar } from "./useJar.js";
import { useCancelNote, useMail } from "./useMail.js";
import { onItsWay } from "./format.js";
import "./Mail.css";
import "./Reveal.css";
import "./letters.css";

// The app's "notes & letters" section, the same on both phones: the letters and little notes the
// partner sent, what's new on top, their whole history, this person's reactions and note jar; and the
// ones this person sent, with the pencils to write, send and fill the partner's jar.
//
// A jar note, a little note or a letter opens in the middle of the screen, over the section
// (Reveal.jsx, Reveals.jsx), not on a page of its own. Old addresses still land right:
//   /world/mail?letter=<id>        opens that letter (mascot: the mascot's own letter)
//   /world/mail?note=<id>          opens that little note
//   /world/mail?item=<id>          a notification's item: its letter or note, or the jar for a jar note
//   /world/mail?jar=1, #note-jar   the section, with the jar saying hello at the top
//   /world/mail?jar=pull           a note pulled straight away (for a "pull a note" shortcut)
//   /world/mail?notes=all, ?board=1  every little note, on the board (a pushed screen)
//   /world/mail?board=sent         the notes this person sent, on their own board
//   /world/mail?box=1              the keepsake letterbox
//   /world/mail?tickets=1          the notes on their way (tickets)
//   /world/mail?compose=choose|note|ticket|letter|jar   a writing sheet, opened on arrival
//   /world/mail?compose=letter&when=sad   an open-when letter, its topic chosen

const COMPOSERS = new Set(["choose", "note", "ticket", "letter", "jar"]);
const LINK_PARAMS = ["letter", "note", "jar", "item"];

function Toast({ message }) {
  if (!message) return null;
  return (
    <p className="mail-toast" role="status">
      {message}
    </p>
  );
}

function RootSkeleton() {
  return (
    <div className="app-section app-section--mail mail" aria-busy="true">
      <header className="app-section__head">
        <h1 className="app-section__title">notes &amp; letters</h1>
        <p className="app-section__subtitle">opening your mailbox…</p>
      </header>
      <div className="app-section__body">
        <div className="app-card mail-skeleton mail-skeleton--tall" />
        <div className="app-card mail-skeleton" />
      </div>
    </div>
  );
}

/** Without the core (the website, for now): notes, letters and the jar are end-to-end encrypted. */
export function InTheApp({ title = "notes & letters" }) {
  return (
    <div className="app-section app-section--mail mail">
      <header className="app-section__head">
        <h1 className="app-section__title">{title}</h1>
      </header>
      <div className="app-section__body">
        <div className="app-empty" role="status">
          <strong>these open in the ilov3u app</strong>
          <p>little notes, letters and the note jar are end-to-end encrypted: only your two phones can read them ♡</p>
        </div>
      </div>
    </div>
  );
}

export default function MailSection() {
  const mail = useMail();
  const people = usePeople();
  const items = useCoreItems();
  const daily = useDailyStyle() ?? {};
  // The day's feeling as one of the 16 (an older corner key mapped): open-when topics list both.
  const feeling = daily.current?.usFeeling ?? daily.current?.feeling?.key ?? null;
  const jar = useJar();
  const cancel = useCancelNote();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(null); // { kind: "note" | "letter" | "jar", letterId? }
  const [reveal, setReveal] = useState(null); // { kind: "jar" | "letter" | "note" | "message", … }
  const [greetJar, setGreetJar] = useState(0);
  const [toast, setToast] = useState("");
  const sticky = useRef(new Set());

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const screen = params.get("notes") === "all" || params.get("board") === "1" ? "board" : params.get("board") === "sent" ? "sent" : params.get("box") ? "box" : params.get("tickets") ? "tickets" : null;
  const compose = COMPOSERS.has(params.get("compose")) ? params.get("compose") : null;
  const composeWhen = params.get("when");

  useEffect(() => {
    if (!screen) document.title = "notes & letters ♡";
  }, [screen]);

  // A notification, a widget or an old link: open what it points at in the middle of the screen,
  // then tidy the address so the section underneath is just the section.
  const linked = LINK_PARAMS.some((key) => params.has(key)) || location.hash === "#note-jar";
  const pullNow = params.get("jar") === "pull";
  const recheck = useRef(false);
  useLayoutEffect(() => {
    if (!linked || mail.pending || (pullNow && jar.summary.isPending)) return;
    const itemId = params.get("item");
    const isLetter = (id) => [...mail.letters, ...mail.written].some((item) => item.id === id);
    const isNote = (id) => [...mail.notes, ...mail.sent].some((item) => item.id === id);
    const letterId = params.get("letter") ?? (itemId && isLetter(itemId) ? itemId : null);
    const noteId = params.get("note") ?? (itemId && isNote(itemId) ? itemId : null);
    if (itemId && !letterId && !noteId) {
      // Not a letter or note here yet: wait for a sync already running (the app coming forward from
      // a notification starts one), then ask once more; after that it's the jar's (or gone).
      if (mail.fetching) return;
      if (!recheck.current) {
        recheck.current = true;
        mail.refetch();
        return;
      }
    }
    if (letterId || noteId) {
      let found = null;
      if (letterId) {
        const letter = letterId === "mascot" ? (mail.mascot && { id: "mascot" }) : [...mail.letters, ...mail.written].find((item) => item.id === letterId);
        if (letter) found = { kind: "letter", id: letter.id, origin: null };
      } else {
        const note = mail.notes.find((item) => item.id === noteId);
        const sent = !note && mail.sent.find((item) => item.id === noteId);
        if (note) found = { kind: "note", id: note.id, origin: null };
        else if (sent) found = { kind: "note", id: sent.id, sent: true, origin: null };
      }
      if (!found) {
        // A brand-new note may not be in what the phone kept from last time: ask once more first.
        if (mail.fetching) return;
        if (!recheck.current) {
          recheck.current = true;
          mail.refetch();
          return;
        }
        found = letterId
          ? { kind: "message", title: "this letter isn’t here any more", text: "it may have been tucked away. everything else is right where you left it ♡" }
          : { kind: "message", title: "this note isn’t here any more", text: "it may be an old one. all your little notes are right here ♡" };
      }
      recheck.current = false;
      setReveal(found);
    } else if (pullNow) {
      jar.pull(null);
      setReveal({ kind: "jar" });
    } else {
      // The jar (a jar note's notification, a jar link): whatever was open closes, so it shows.
      setReveal(null);
      setGreetJar((n) => n + 1);
    }
    recheck.current = false;
    const next = new URLSearchParams(params);
    for (const key of LINK_PARAMS) next.delete(key);
    const search = next.toString();
    navigate({ pathname: "/world/mail", search: search ? `?${search}` : "" }, { replace: true });
  }, [linked, mail.pending, mail.fetching, pullNow && jar.summary.isPending]); // eslint-disable-line react-hooks/exhaustive-deps

  // What was new when they came in stays in "new for you" until they leave the section, so the
  // list doesn't jump about under their thumb as they read.
  if (!mail.pending) {
    for (const letter of mail.letters) if (!letter.locked && !letter.openedAt) sticky.current.add(letter.id);
    for (const note of mail.notes) if (!note.openedAt) sticky.current.add(note.id);
  }

  const openSheet = (next) => {
    haptic("light");
    setSheet(next);
  };
  const activeSheet = sheet ?? (compose ? { kind: compose, ...(compose === "letter" && composeWhen ? { initial: { kind: "open_when", whenKey: composeWhen } } : {}) } : null);
  const closeSheet = () => {
    setSheet(null);
    if (compose) {
      const next = new URLSearchParams(params);
      next.delete("compose");
      next.delete("when");
      setParams(next, { replace: true });
    }
  };
  const write = (next) => {
    if (compose) closeSheet();
    openSheet(next);
  };
  const toScreen = (name) => navigate(name === "board" ? "/world/mail?board=1" : name === "sent" ? "/world/mail?board=sent" : `/world/mail?${name}=1`);

  const openLetter = (letter, origin = null) => {
    haptic("light");
    setReveal({ kind: "letter", id: letter.id, origin });
  };
  const openNote = (note, origin = null, { sent = false } = {}) => {
    haptic("light");
    setReveal({ kind: "note", id: note.id, sent, origin });
  };
  const pull = (origin) => {
    jar.pull(origin);
    setReveal({ kind: "jar" });
  };
  const closeReveal = () => setReveal(null);
  useEffect(() => {
    if (!reveal && jar.entry) {
      const timer = setTimeout(jar.close, 300);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [reveal, jar.entry, jar.close]);

  // ---------- what's open in the middle of the screen ----------
  let revealed = null;
  let label = "";
  if (reveal?.kind === "jar" && jar.entry) {
    label = "a note from the jar";
    revealed = <JarReveal entry={jar.entry} onAnother={(origin) => jar.pull(origin)} onReact={jar.react} />;
  } else if (reveal?.kind === "letter") {
    const letter =
      reveal.id === "mascot" && mail.mascot
        ? { id: "mascot", author: "mascot", kind: "note", title: mail.mascot.title, mascot: mail.mascot }
        : [...mail.letters, ...mail.written].find((item) => item.id === reveal.id);
    label = letter ? letter.title : "a letter";
    revealed = letter ? (
      <LetterReveal
        key={letter.id}
        letter={letter}
        signature={letter.signature ?? (letter.from === "me" ? mail.mySignature : mail.signature)}
        origin={reveal.origin}
        onEdit={(item) => openSheet({ kind: "letter", letterId: item.id })}
      />
    ) : (
      <MessageReveal key="gone" title="this letter isn’t here any more" text="it may have been tucked away. everything else is right where you left it ♡" />
    );
  } else if (reveal?.kind === "note") {
    const note = (reveal.sent ? mail.sent : mail.notes).find((item) => item.id === reveal.id);
    label = note ? note.title : "a little note";
    // A note to oneself ("try it on my phone") is signed by them.
    const signature = reveal.sent || people.isMe(note?.authorId) ? mail.mySignature : mail.signature;
    revealed = note ? (
      <NoteReveal key={note.id} note={note} sent={reveal.sent} signature={signature} origin={reveal.origin} onClose={closeReveal} onDeleted={() => setToast("deleted, for both of you")} />
    ) : (
      <MessageReveal key="gone" title="this note isn’t here any more" text="it may be an old one. all your little notes are right here ♡" />
    );
  } else if (reveal?.kind === "message") {
    label = reveal.title;
    revealed = <MessageReveal key={reveal.title} title={reveal.title} text={reveal.text} origin={reveal.origin} />;
  }

  const layer = (
    <RevealLayer open={Boolean(revealed)} onClose={closeReveal} label={label} kind={reveal?.kind}>
      {revealed}
    </RevealLayer>
  );

  const partner = mail.signature.toLowerCase();
  const editing = activeSheet?.kind === "letter" && activeSheet.letterId ? mail.written.find((letter) => letter.id === activeSheet.letterId) ?? null : null;
  const sheets = (
    <>
      <WaxDefs />
      <WriteChooser open={activeSheet?.kind === "choose"} onClose={closeSheet} name={partner} onPick={(kind) => setSheet({ kind })} />
      <NoteSheet
        open={activeSheet?.kind === "note" || activeSheet?.kind === "ticket"}
        mode={activeSheet?.kind === "ticket" ? "ticket" : "note"}
        existing={activeSheet?.note ?? null}
        name={partner}
        onClose={closeSheet}
        cancelling={cancel.isPending}
        onCancel={(id) =>
          cancel.mutate(id, {
            onSuccess: () => {
              closeSheet();
              setToast(`cancelled. it won’t reach ${partner}.`);
            },
          })
        }
        onSent={(result, { mode } = {}) => {
          haptic("success");
          const at = result?.note?.sendAt;
          setToast(result?.edited ? "changed ♡ it still waits for its time" : mode === "now" ? `stuck on ${partner}’s board ♡` : `${mode === "surprise" ? "a surprise" : "a ticket"} for ${at ? onItsWay(at) : "later"} ♡`);
        }}
      />
      <LetterRitual
        open={activeSheet?.kind === "letter"}
        existing={editing}
        initial={activeSheet?.initial ?? null}
        items={items.data ?? []}
        name={partner}
        onClose={closeSheet}
        onSent={() => haptic("success")}
        onDeleted={() => {
          setToast("the letter is gone");
          setReveal(null);
        }}
      />
      <JarEditor open={activeSheet?.kind === "jar"} onClose={closeSheet} />
    </>
  );

  const frame = (children) => (
    <>
      {children}
      {sheets}
      {layer}
      <Toast message={toast} />
    </>
  );

  if (screen && mail.available && mail.pending) return <RootSkeleton />;
  if (screen === "board" || screen === "sent")
    return frame(
      <BoardScreen
        key={screen}
        notes={screen === "sent" ? mail.sent : mail.notes}
        whose={screen === "sent" ? "mine" : "theirs"}
        signature={mail.signature}
        onOpen={screen === "sent" ? (note, origin) => openNote(note, origin, { sent: true }) : openNote}
        onWrite={() => write({ kind: "note" })}
      />,
    );
  if (screen === "box") return frame(<LetterboxScreen letters={mail.letters} written={mail.written} signature={mail.signature} onOpen={openLetter} onWrite={() => write({ kind: "letter" })} />);
  if (screen === "tickets") return frame(<TicketsScreen upcoming={mail.upcoming} signature={mail.signature} onOpen={(note) => openSheet({ kind: "ticket", note })} onWrite={() => write({ kind: "ticket" })} />);

  if (!mail.available) return <InTheApp />;
  if (mail.pending) return <RootSkeleton />;
  if (mail.error)
    return (
      <div className="app-section app-section--mail mail">
        <header className="app-section__head">
          <h1 className="app-section__title">notes &amp; letters</h1>
        </header>
        <div className="app-section__body">
          <div className="app-empty" role="alert">
            <strong>your mailbox didn’t open</strong>
            <p>the connection may be napping. try again in a moment?</p>
            <button type="button" className="mail-soft-button mail-soft-button--strong" onClick={() => mail.refetch()}>
              try again
            </button>
          </div>
        </div>
      </div>
    );

  return (
    <div className="app-section app-section--mail mail mail2">
      <MailHome
        mail={mail}
        jar={jar.summary}
        fresh={jar.summary.data?.fresh ?? 0}
        newIds={sticky.current}
        greetJar={greetJar}
        feeling={feeling}
        onOpenLetter={openLetter}
        onOpenNote={openNote}
        onPull={pull}
        onWrite={(next) => openSheet(next.kind === "choose" ? { kind: "choose" } : next)}
        onScreen={toScreen}
        onTicket={(note) => openSheet({ kind: "ticket", note })}
      />
      {sheets}
      {layer}
      <Toast message={toast} />
    </div>
  );
}
