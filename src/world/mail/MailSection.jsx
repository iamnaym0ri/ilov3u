import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { haptic } from "../../lib/native.js";
import { usePartnerClock, usePeople } from "../../lib/session.js";
import { opensAtMidnight } from "../../../shared/surprise.js";
import MailHome from "./MailHome.jsx";
import { AllNotesScreen } from "./MailScreens.jsx";
import { JarEditor, LetterEditor, NoteComposer } from "./MailWrite.jsx";
import { RevealLayer } from "./Reveal.jsx";
import SendOff from "./SendOff.jsx";
import { JarReveal, LetterReveal, MessageReveal, NoteReveal } from "./Reveals.jsx";
import { useJar } from "./useJar.js";
import { useCancelNote, useMail } from "./useMail.js";
import { useStats } from "../../lib/days.js";
import { onItsWay, opensIn } from "./format.js";
import "./Mail.css";
import "./Reveal.css";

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
//   /world/mail?notes=all          every little note (a pushed screen)
//   /world/mail?compose=note|letter|jar   a writing sheet, opened on arrival

const COMPOSERS = new Set(["note", "letter", "jar"]);
const LINK_PARAMS = ["letter", "note", "jar", "item"];

/** A line that comes up over the tab bar and goes again; it leaves as softly as it came. */
function Toast({ message }) {
  const [shown, setShown] = useState(message);
  useEffect(() => {
    if (message) {
      setShown(message);
      return undefined;
    }
    const timer = setTimeout(() => setShown(""), 200);
    return () => clearTimeout(timer);
  }, [message]);
  if (!shown && !message) return null;
  return (
    <p className="mail-toast" role="status" data-leaving={!message || undefined}>
      {message || shown}
    </p>
  );
}

/** The page's own shape, breathing, while the mailbox opens. */
function RootSkeleton() {
  return (
    <div className="app-section app-section--mail mail" aria-busy="true">
      <header className="app-section__head">
        <h1 className="app-section__title">notes &amp; letters</h1>
        <p className="app-section__subtitle">opening your mailbox…</p>
      </header>
      <div className="app-section__body mail-skeletons" aria-hidden="true">
        <i style={{ height: 188 }} />
        <i style={{ height: 104 }} />
        <span>
          {[0, 1, 2, 3].map((i) => (
            <i key={i} style={{ height: 128 }} />
          ))}
        </span>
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
  const clock = usePartnerClock();
  const jar = useJar();
  const stats = useStats().data;
  const cancel = useCancelNote();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [sheet, setSheet] = useState(null); // { kind: "note" | "letter" | "jar", letterId? }
  const [reveal, setReveal] = useState(null); // { kind: "jar" | "letter" | "note" | "message", … }
  // What the jar on the page does (Jar.jsx): it says hello, or takes a note back.
  const [jarAct, setJarAct] = useState(null);
  const jarSpot = useRef(null);
  // What was just written, on its way out of the screen (SendOff.jsx), and what to say once it's gone.
  const [sending, setSending] = useState(null);
  const sendOff = (kind, item, words) => setSending({ key: Date.now(), kind, item: { id: "sending", from: "me", at: new Date(), createdAt: new Date(), ...item }, signature: mail.mySignature, words });
  const [toast, setToast] = useState("");
  const sticky = useRef(new Set());

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const allParam = params.get("notes") === "all";
  const compose = COMPOSERS.has(params.get("compose")) ? params.get("compose") : null;

  useEffect(() => {
    if (!allParam) document.title = "notes & letters ♡";
  }, [allParam]);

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
      setJarAct({ name: "no" });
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
  const activeSheet = sheet ?? (compose ? { kind: compose } : null);
  const closeSheet = () => {
    setSheet(null);
    if (compose) {
      const next = new URLSearchParams(params);
      next.delete("compose");
      setParams(next, { replace: true });
    }
  };

  const openLetter = (letter, origin = null) => {
    haptic("light");
    setReveal({ kind: "letter", id: letter.id, origin });
  };
  const openNote = (note, origin = null, { sent = false } = {}) => {
    haptic("light");
    setReveal({ kind: "note", id: note.id, sent, origin });
  };
  const pull = (origin) => {
    jarSpot.current = origin;
    jar.pull(origin);
    setReveal({ kind: "jar" });
  };
  const closeReveal = () => setReveal(null);
  useEffect(() => {
    if (!reveal && jar.entry) {
      const timer = setTimeout(jar.close, 700);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [reveal, jar.entry, jar.close]);

  // ---------- what's open in the middle of the screen ----------
  let revealed = null;
  let label = "";
  if (reveal?.kind === "jar" && jar.entry) {
    label = "a note from the jar";
    revealed = <JarReveal entry={jar.entry} home={jarSpot.current} onHome={() => setJarAct({ name: "back" })} onAnother={(origin) => jar.pull(origin)} onReact={jar.react} />;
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

  const sheets = (
    <>
      <NoteComposer
        open={activeSheet?.kind === "note"}
        onClose={closeSheet}
        onSent={(result, { to, mode, draft }) => {
          haptic("success");
          const at = result?.note?.sendAt;
          sendOff(
            "note",
            draft,
            to === "me"
              ? "sent to your phone ♡"
              : mode === "now"
                ? "sent ♡ it’s on their phone"
                : `${mode === "surprise" ? "a surprise" : "scheduled"} for ${at ? onItsWay(at) : "later"} ♡`,
          );
        }}
      />
      <LetterEditor
        open={activeSheet?.kind === "letter"}
        letterId={activeSheet?.letterId ?? null}
        onClose={closeSheet}
        onSaved={(_saved, { created, unlockAt, draft }) => {
          haptic("success");
          if (!created) setToast("saved ♡ your partner sees it next time they open it");
          else sendOff("letter", { ...draft, whenKey: draft.whenKey === "own" ? null : draft.whenKey, unlockAt: null }, unlockAt ? `sealed ♡ it ${opensIn(opensAtMidnight(unlockAt, clock.tz))}` : "sealed ♡ your partner’s phone gets a little envelope");
        }}
        onDeleted={() => {
          setToast("the letter is gone");
          setReveal(null);
        }}
      />
      <JarEditor open={activeSheet?.kind === "jar"} onClose={closeSheet} />
      <SendOff
        sending={sending}
        onDone={() => {
          setToast(sending?.words ?? "");
          setSending(null);
        }}
      />
    </>
  );

  if (allParam)
    return (
      <>
        <AllNotesScreen notes={mail.notes} signature={mail.signature} onOpen={openNote} />
        {sheets}
        {layer}
        <Toast message={toast} />
      </>
    );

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
    <div className="app-section app-section--mail mail">
      <MailHome
        mail={mail}
        stats={stats}
        jar={jar.summary}
        jarAct={jarAct}
        fresh={jar.summary.data?.fresh ?? 0}
        newIds={sticky.current}
        onOpenLetter={openLetter}
        onOpenNote={openNote}
        onPull={pull}
        onAllNotes={() => navigate("/world/mail?notes=all")}
        onWrite={openSheet}
        onCancelNote={(id) => cancel.mutate(id, { onSuccess: () => setToast("cancelled. it won’t reach your partner.") })}
        cancelling={cancel.isPending}
      />
      {sheets}
      {layer}
      <Toast message={toast} />
    </div>
  );
}
