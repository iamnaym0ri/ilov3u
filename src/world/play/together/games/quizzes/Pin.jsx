import "./pin.css";

/** A drawing pin seen from the front, light from above left. */
export const Pin = ({ tone = "red", className = "" }) => (
  <svg className={`bo-pin ${className}`.trim()} data-tone={tone} viewBox="0 0 26 28" aria-hidden="true">
    <ellipse className="bo-pin__shade" cx="15.500" cy="19" rx="9" ry="6.500" />
    <circle className="bo-pin__head" cx="13" cy="13" r="10.500" />
    <circle className="bo-pin__top" cx="12" cy="12" r="6" />
    <path className="bo-pin__light" d="M8.500 11.500a4.200 4.200 0 0 1 3-3" />
  </svg>
);
