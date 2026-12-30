// A little greenhouse under the shelf the two of them sit on: panes, a beam, climbers up both sides, and a hanging basket in the
// middle for as long as there's room for it (the words of the game come to hang there).
import "./place.css";

const Climber = ({ side }) => (
  <svg className={`bo-glass__climber bo-glass__climber--${side}`} viewBox="0 0 70 420">
    <path className="bo-glass-stem" d="M12 420C30 380 4 350 16 310S34 250 14 210 34 150 18 108 30 40 14 0" />
    {[392, 352, 312, 268, 224, 182, 138, 96, 52, 14].map((y, i) => (
      <path key={y} className="bo-glass-leaf" data-pale={i % 3 === 1 || undefined} transform={`translate(${[20, 12, 17, 27, 16, 22, 26, 18, 24, 16][i]} ${y})${i % 2 ? " scale(-1 1)" : ""}`} d="M0 0C6-15 20-18 32-12 28 0 14 7 0 0Z" />
    ))}
  </svg>
);

export default function Greenhouse({ duo, state }) {
  const full = state !== "play" || (duo.view?.chain?.length ?? 0) > 2;
  return (
    <div className="bo-glass">
      <div className="bo-glass__panes">
        <i />
        <i />
        <i />
      </div>
      <Climber side="left" />
      <Climber side="right" />
      <svg className="bo-glass__basket" viewBox="0 0 130 150" data-gone={full || undefined}>
        <path className="bo-glass-cord" d="M65 0 26 78M65 0l39 78M65 0v70" />
        <path className="bo-glass-leaf" d="M30 80c-18-6-26 6-24 24 14 2 24-6 26-20ZM100 80c18-6 26 6 24 24-14 2-24-6-26-20ZM40 74c-12-14-4-28 8-30 8 12 6 24-2 32ZM90 74c12-14 4-28-8-30-8 12-6 24 2 32Z" />
        <path className="bo-glass-leaf" data-pale d="M65 74c-10-12-8-26 0-34 8 8 10 22 0 34ZM24 104c-10 6-12 18-6 28 10-4 14-16 8-26ZM106 104c10 6 12 18 6 28-10-4-14-16-8-26Z" />
        <path className="bo-glass-bowl" d="M22 78h86c0 26-18 42-43 42S22 104 22 78Z" />
        <path className="bo-glass-weave" d="M26 90h78M33 102h64M46 112h38" />
      </svg>
      <i />
    </div>
  );
}
