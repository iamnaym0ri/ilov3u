// A meadow; when the game begins a striped blanket lies on it, seen from above, and the plates are dealt onto that.
import "./place.css";

const Daisy = ({ x, y, r = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <path className="bo-pic-petals" d="M0-3C-3-10 3-10 0-3ZM2.600-1.500C7-7 10-2 2.600-1.500ZM2.600 1.500C10 2 7 7 2.600 1.500ZM0 3C3 10-3 10 0 3ZM-2.600 1.500C-7 7-10 2-2.600 1.500ZM-2.600-1.500C-10-2-7-7-2.600-1.500Z" />
    <circle className="bo-pic-eye" r="2.800" />
  </g>
);

export default function Picnic({ state }) {
  return (
    <div className="bo-pic" data-out={state !== "lobby" || undefined}>
      <svg className="bo-pic__grass">
        <defs>
          <pattern id="bo-pic-tufts" width="68" height="58" patternUnits="userSpaceOnUse">
            <path className="bo-pic-tuft" d="M8 16c0-4-1-6-3-8M8 16c0-5 1-7 2-10M8 16c1-4 3-5 5-6M42 42c0-4-1-6-3-8M42 42c0-5 1-7 2-10M42 42c1-4 3-5 5-6" />
          </pattern>
        </defs>
        <rect className="bo-pic-lawn" width="100%" height="100%" />
        <rect width="100%" height="100%" fill="url(#bo-pic-tufts)" />
      </svg>
      <div className="bo-pic__blanket">
        <span className="bo-pic__fringe" />
      </div>
      <svg className="bo-pic__daisies bo-pic__daisies--l" viewBox="0 0 30 90">
        <Daisy x={8} y={20} /><Daisy x={5} y={62} r={0.8} />
      </svg>
      <svg className="bo-pic__daisies bo-pic__daisies--r" viewBox="0 0 30 90">
        <Daisy x={24} y={34} r={0.85} /><Daisy x={22} y={76} />
      </svg>
    </div>
  );
}
