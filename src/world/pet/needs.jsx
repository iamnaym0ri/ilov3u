// Its four needs, as soft bars. On the card only the bars; in its sheet each is a button that does something about it.
import { needWords } from "../../lib/pet.js";

const i = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
export const ICONS = {
  food: <path d="M3.500 12.500h17l-1.700 5.600a2 2 0 0 1-1.900 1.400H7.100a2 2 0 0 1-1.900-1.400Zm2-.2C6 8.600 8.700 6.500 12 6.500s6 2.100 6.500 5.800M9.700 9.700h.01M12.900 8.900h.01M15 10.400h.01" />,
  water: <path d="M12 3.800c3.600 4.200 5.600 7.200 5.600 10a5.600 5.600 0 0 1-11.200 0c0-2.800 2-5.800 5.600-10ZM9.400 14.300c.2 1.300 1 2.100 2.200 2.400" />,
  company: <path d="M12 19.700S4.500 15 4.500 9.800A4.100 4.100 0 0 1 12 7.600a4.100 4.100 0 0 1 7.500 2.200c0 5.200-7.500 9.900-7.500 9.900Z" />,
  play: <path d="M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM5 8.300c3.500.9 6.300-1 6.800-4.200M19 15.700c-3.500-.9-6.300 1-6.800 4.200" />,
  laser: <path d="M4.500 19.500l7-7M9.700 10.700l3.600 3.600M17 4v2.400M17 9.600V12M13 8h2.400M18.600 8H21" />,
  sit: <path d="M6 19.500h11.500M8 19.500c-.4-4.200.6-7.300 3-9.300V6.600l2 1.300h2.200l2-1.300v4.200c0 1.700-1 2.700-2.400 3v5.700" />,
  card: <path d="M5 11.500C5 8 8 6 12 6s7 2 7 5.500M3.500 11.500h17l-1.300 6a2 2 0 0 1-2 1.500H6.800a2 2 0 0 1-2-1.500ZM9 12v6.500M15 12v6.500" />,
};
export const Icon = ({ name, size = 23 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...i}>
    {ICONS[name]}
  </svg>
);

const KEYS = ["food", "water", "company", "play"];
const Bar = ({ much }) => (
  <i className="pt-bar" data-low={much < 0.34 || undefined}>
    <i style={{ transform: `scaleX(${much})` }} />
  </i>
);

export function NeedBars({ how }) {
  return (
    <span className="pt-bars" aria-hidden="true">
      {KEYS.map((key) => (
        <span key={key}>
          <Icon name={key} size={15} />
          <Bar much={how.needs[key]} />
        </span>
      ))}
    </span>
  );
}

const DOES = { food: ["feed", "fed"], water: ["give water", "water"], company: ["cuddle", "stroked"], play: ["play", "played"] };
export function Needs({ how, name, onDo, off = null }) {
  const words = needWords(how);
  return (
    <div className="pt-needs">
      {KEYS.map((key) => (
        <button key={key} type="button" className="pt-need" disabled={off === key} onClick={() => onDo(DOES[key][1])} aria-label={`${DOES[key][0]}. ${name}: ${words[key]}`}>
          <span className="pt-need__icon">
            <Icon name={key} size={22} />
          </span>
          <span className="pt-need__words">
            <b>{DOES[key][0]}</b>
            <span>{words[key]}</span>
          </span>
          <Bar much={how.needs[key]} />
        </button>
      ))}
    </div>
  );
}
