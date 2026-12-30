// "what's new": the few things that came lately, one line each (round 8). Whoever ships a new round changes this list:
// newest first, six at most, only what everybody has.
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { useQuestionReady } from "../../lib/dayQuestion.js";
import { usePet } from "../pet/usePet.js";
import { MeIcon } from "./parts.jsx";
import "./settings.css";

const NEWS = [
  { icon: "paw", tone: "peach", title: "a wardrobe for your pet", words: "braids, bows, bells and pearls, and every dog and cat is drawn anew. twice a day of care, and it shines.", needs: "pet" },
  { icon: "sparkle", tone: "lilac", title: "a little more magic", words: "elves, fairies, angels, dragons: all the magical little ones have a new look and new habits." },
  { icon: "question", tone: "mint", title: "500 questions", words: "a week goes from silly to deep and back. not in the mood? ask us another.", needs: "question" },
  { icon: "game", tone: "sky", title: "two new games", words: "red thread, a knot to puzzle over, and paper plane, a letter to fly home." },
  { icon: "look", tone: "butter", title: "light or dark", words: "pick one, or let it follow your phone. it’s in “how it looks”." },
  { icon: "bell", tone: "pink", title: "notifications, all on one page", words: "what comes, how often, and your quiet hours." },
];

export default function NewSheet({ open, onClose }) {
  const has = { pet: usePet().ready, question: useQuestionReady() };
  return (
    <EditSheet open={open} doneOnly title="what’s new" onClose={onClose}>
      <ul className="set-new">
        {NEWS.filter((one) => !one.needs || has[one.needs]).map((one) => (
          <li key={one.title}>
            <span className="app-row__icon me-tile" data-tone={one.tone}>
              <MeIcon name={one.icon} />
            </span>
            <p>
              <b>{one.title}</b>
              {one.words}
            </p>
          </li>
        ))}
      </ul>
    </EditSheet>
  );
}
