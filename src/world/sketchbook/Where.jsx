// "where shall it go?" (round 3): the page just drawn lies down in our open book, and there it is on their phone too.
// Both are shown as they'll be, so the choice needs no explaining; a tap and it goes there. The way back is the same
// way: the page comes up again under the pencils.
import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { BookArt } from "./art.jsx";
import { GO, LEAVE, MOVE, glide, onto, place, spotOf } from "./glide.js";
import InkCanvas from "./InkCanvas.jsx";
import Phone from "./Phone.jsx";
import "./where.css";

const AWAY = { book: { transform: "translateX(-105%) rotate(-5deg)" }, phone: { transform: "translateX(170%) rotate(14deg)" } };

export default function Where({ ref, name, screen, lands, tz, tall, strokes, inside, flyer, rest, bar, dock, spots, open, busy, onBack, onBook, onPhone, onChat }) {
  const book = useRef(null);
  const slot = useRef(null);
  const phone = useRef(null);
  const words = useRef(null);
  const [played, setPlayed] = useState(-1);
  const [chosen, setChosen] = useState(null);
  const onGlass = useMemo(() => strokes("phone"), []); // eslint-disable-line react-hooks/exhaustive-deps
  const rests = useRef({});

  useLayoutEffect(() => {
    rests.current = { slot: spotOf(slot.current), book: spotOf(book.current), phone: spotOf(phone.current) };
    place(book.current, { ...AWAY.book });
    place(phone.current, { ...AWAY.phone });
    place(words.current, { opacity: "0" });
    glide(bar.current, { opacity: "0", transform: "translateY(-14px)" }, { ms: 200, ease: LEAVE });
    glide(dock.current, { transform: "translateY(104%)" }, { ms: 300, ease: LEAVE });
    glide(flyer.current, { transform: onto(rests.current.slot, rest()) }, { ms: 520, ease: MOVE });
    glide(book.current, {}, { ms: 520, ease: MOVE });
    glide(phone.current, {}, { ms: 560, delay: 60, ease: GO }).then((there) => there && setPlayed(1));
    glide(words.current, {}, { ms: 300, delay: 260, ease: "linear" });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const out = (which, ms = 300) => glide((which === "book" ? book : phone).current, AWAY[which], { ms, ease: LEAVE });
  const back = async () => {
    if (chosen || !open) return;
    haptic("light");
    glide(words.current, { opacity: "0" }, { ms: 140, ease: "linear" });
    out("book", 320);
    out("phone", 280);
    glide(bar.current, {}, { ms: 360, delay: 140 });
    glide(dock.current, {}, { ms: 420, delay: 100 });
    if (await glide(flyer.current, {}, { ms: 440, ease: MOVE })) onBack();
  };
  useImperativeHandle(ref, () => ({ back }));
  const choose = async (which, go, fly) => {
    if (chosen || busy || !open) return;
    setChosen(which);
    await go(async (spot, how) => {
      glide(words.current, { opacity: "0" }, { ms: 140, ease: "linear" });
      await fly(spot, how);
    });
    setChosen(null); // still here: it couldn't go, and says why
  };
  // The big book is the small one leaned over: with the page in it, it goes back to its size and its place.
  const toBook = () =>
    choose("book", onBook, (spot, how) => {
      const home = spotOf(spots.book?.());
      out("phone");
      if (home) glide(book.current, { transform: onto(home, rests.current.book) }, how);
      else out("book");
      return glide(flyer.current, spot ? { transform: onto(spot, rest()) } : { opacity: "0" }, how);
    });
  const toPhone = () =>
    choose("phone", onPhone, (spot, how) => {
      out("book");
      glide(flyer.current, { transform: `${onto(rests.current.slot, rest())} translateX(-160%)` }, { ms: 300, ease: LEAVE });
      return glide(phone.current, spot ? { transform: onto(spot, rests.current.phone) } : { transform: "translateY(-60px) scale(.8)", opacity: "0" }, how);
    });
  const toChat = () =>
    choose("chat", onChat, (_spot, how) => {
      out("book");
      out("phone");
      return glide(flyer.current, { transform: `translateY(-46vh) scale(.24) rotate(8deg)`, opacity: "0" }, { ...how, ease: LEAVE });
    });

  return (
    <div className="where" data-chosen={chosen ?? undefined}>
      <div className="where__both">
        <button type="button" className="where__way" data-way="book" onClick={toBook} aria-label="keep it in our book">
          <span ref={book} className="book where__book">
            <BookArt />
            {inside}
            <span className="book__page" data-side="right">
              <i ref={slot} className="book__next" />
            </span>
          </span>
        </button>
        <button type="button" className="where__way" data-way="phone" onClick={toPhone} aria-label={`put it on ${name}’s phone`}>
          <span ref={phone} className="where__phone">
            <Phone screen={screen} tz={tz} tall={tall}>
              <InkCanvas strokes={onGlass} h={tall} play={played} most={1500} edge />
            </Phone>
          </span>
        </button>
      </div>
      <div ref={words} className="where__words">
        <h2>where shall it go?</h2>
        <button type="button" className="where__label" data-way="book" disabled={busy} onClick={toBook} tabIndex={-1} aria-hidden="true">keep it in our book</button>
        <button type="button" className="where__label" data-way="phone" disabled={busy} onClick={toPhone} tabIndex={-1} aria-hidden="true">put it on {name}’s phone</button>
        <p className="where__lands">{lands.words}</p>
        <div className="where__less">
          <button type="button" disabled={busy} onClick={back}>keep drawing</button>
          <button type="button" disabled={busy} onClick={toChat}>send it in our chat</button>
        </div>
      </div>
    </div>
  );
}
