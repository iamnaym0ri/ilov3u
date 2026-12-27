// What every little one is drawn with (cast.jsx, castTales.jsx, castNovel.jsx): one ink, one line, and parts that turn.
export const INK = "#46152a";
export const line = { stroke: INK, strokeWidth: 2.3, strokeLinecap: "round", strokeLinejoin: "round" };
export const thin = { ...line, strokeWidth: 1.7 };
export const soft = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };

const around = (o) => ({ transformOrigin: `${o[0]}px ${o[1]}px` });

/** A part that turns around a point of the drawing. */
export const Turn = ({ c, o, children, ...rest }) => (
  <g className={c} data-p={c.startsWith("cr__ear") ? "" : undefined} style={around(o)} {...rest}>
    {children}
  </g>
);
/** A part of one kind only (a wing, a halo, a spark): the outer group holds its place in a pose, the inner one its small life. */
export const Bit = ({ n, o, children }) => (
  <g className={`cr__bit cr__bit--${n}`} data-p="" style={around(o)}>
    <g className={`cr__live cr__live--${n}`} style={around(o)}>
      {children}
    </g>
  </g>
);
/** A tail drawn with one stroke: its outline, then its colour. */
export const Rope = ({ d, w, fill }) => (
  <>
    <path d={d} fill="none" {...line} strokeWidth={w + 4.4} />
    <path d={d} {...soft} stroke={fill} strokeWidth={w} />
  </>
);
/** A small heart around 0, 0. */
export const HEART = "M0 4.6C-2 3.1-4.7 1.2-4.7-1.4-4.7-3.4-3.2-4.6-1.6-4.4-.9-4.3-.3-3.8 0-3.1.3-3.8.9-4.3 1.6-4.4 3.2-4.6 4.7-3.4 4.7-1.4 4.7 1.2 2 3.1 0 4.6Z";
/** A small four-pointed light around 0, 0. */
export const GLINT = "M0-5.4C.5-1.5 1.5-.5 5.4 0 1.5.5.5 1.5 0 5.4-.5 1.5-1.5.5-5.4 0-1.5-.5-.5-1.5 0-5.4Z";
