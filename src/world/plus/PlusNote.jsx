// The few things about plus somebody should hear without looking for them, as one small slip of paper at the foot of Us:
// the other one got it for both, the free week is about to end, Apple couldn't renew it, it ends, it has ended. Each is
// said once and stays until it's tapped away. Never while writing, playing or chatting, and never to sell anything.
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { PLUS_ON } from "../../../shared/limits.js";
import { REMIND_BEFORE_MS } from "../../../shared/plus.js";
import { lastHad, nowSaid, wasSaid } from "./kept.js";
import { Cross } from "./Over.jsx";
import { PlusMark } from "./gate.jsx";
import "./mark.css";

const DAY = 86_400_000;
const weekday = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "long" }).toLowerCase();
const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long" }).toLowerCase();
const dateOf = (iso) => String(iso ?? "").slice(0, 10);

/** What there is to say, most pressing first: `{ key, title, text }` or null. */
export function plusWord(plus, { partner = "your person", had = null, now = Date.now() } = {}) {
  if (plus.on && plus.billingIssue) return { key: `trouble:${dateOf(plus.until)}`, title: "Apple couldn’t renew plus", text: "a look at your payment in the Apple ID settings keeps it on." };
  if (plus.on && plus.trialEndsAt && plus.willRenew && Date.parse(plus.trialEndsAt) - now <= REMIND_BEFORE_MS)
    return { key: `trial:${dateOf(plus.trialEndsAt)}`, title: `your free week ends ${weekday(plus.trialEndsAt)}`, text: "then plus renews as you chose. you can change that any time before." };
  if (plus.on && plus.endsSoon) return { key: `ends:${dateOf(plus.until)}`, title: `plus ends ${day(plus.until)}`, text: "everything you two made with it stays." };
  if (plus.on && plus.by === "partner") return { key: "theirs", title: `${partner} got you both plus`, text: "everything is yours too, right now." };
  if (!plus.on && had?.until && now - Date.parse(had.until) < 14 * DAY) return { key: `ended:${dateOf(had.until)}`, title: "plus has ended", text: "everything you two made with it stays yours." };
  return null;
}

export default function PlusNote({ plus, partner }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [gone, setGone] = useState(null);
  const word = !PLUS_ON || plus.unknown || pathname !== "/world/me" ? null : plusWord(plus.data, { partner, had: lastHad() });
  if (!word || gone === word.key || wasSaid(word.key)) return null;
  const away = () => {
    nowSaid(word.key);
    setGone(word.key);
  };
  return (
    <div className="pl-note-slip" role="status">
      <button
        type="button"
        className="pl-note-slip__go"
        onClick={() => {
          away();
          navigate("/world/me/plus");
        }}
      >
        <PlusMark className="pl-try__mark" />
        <span className="pl-try__words">
          <b>{word.title}</b>
          <span>{word.text}</span>
        </span>
      </button>
      <button type="button" className="pl-note-slip__x" aria-label="put it away" onClick={away}>
        <Cross />
      </button>
    </div>
  );
}
