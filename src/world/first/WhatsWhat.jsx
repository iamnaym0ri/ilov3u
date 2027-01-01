// "what's what", one quiet page (from the list and from the settings): what hides where, a line and a small drawing each (whats.jsx).
import { EditSheet } from "../../shared/edit/EditPencil.jsx";
import { Drawn, WHATS } from "./whats.jsx";
import "./card.css";
import "./first.css";

export default function WhatsWhat({ open, name, onClose }) {
  return (
    <EditSheet open={open} doneOnly title="what’s what" subtitle="the little things nobody tells you" onClose={onClose}>
      <div className="fs-in">
        {WHATS(name).map(([title, lines]) => (
          <section key={title} className="fs-group" aria-label={title}>
            <h3>{title}</h3>
            <ul>
              {lines.map(([drawing, line]) => (
                <li key={drawing} className="fs-step">
                  <div className="fs-step__row">
                    <span className="fs-step__thing">
                      <Drawn of={drawing} />
                    </span>
                    <span className="fs-step__line">{line}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </EditSheet>
  );
}
