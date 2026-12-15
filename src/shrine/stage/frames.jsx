// The frames are the jewellery (request 445 B2, lists/144 notes 2 and 3): each frame its own drawn art
// and its own gentle idle motion (frames.css: transform and opacity only, out of step, still with
// Reduce Motion), and the little things that drift near the portrait to match it (petals, stars,
// hearts), always behind the frame, so never over the face. Everything is tinted by the page's
// palette (lib/palette.js) through the stage's --pal-* tokens. All of it is drawn here.

/** A four-pointed glint. */
export const Glint = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 1.5c.9 6.4 3.1 8.6 10.5 10.5-7.4 1.9-9.6 4.1-10.5 10.5C11.1 16.1 8.9 13.9 1.5 12 8.9 10.1 11.1 7.9 12 1.5Z" />
  </svg>
);

/** A soft heart. */
export const Heart = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 20.6C5.6 15.6 2.4 12.2 2.4 8.4 2.4 5.6 4.6 3.4 7.3 3.4c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 2.7 0 4.9 2.2 4.9 5 0 3.8-3.2 7.2-9.6 12.2Z" />
  </svg>
);

/** A petal, drifting. */
export const Petal = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 2.6c4.6 3.6 6.6 7.4 6 11.4-.5 3.6-3 6.2-6 7.4-3-1.2-5.5-3.8-6-7.4-.6-4 1.4-7.8 6-11.4Z" />
    <path className="fa-vein" d="M12 6.6v12" />
  </svg>
);

/** A small five-petal bloom (the wreath's flowers). */
const Bloom = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {[0, 72, 144, 216, 288].map((turn) => (
      <ellipse key={turn} className="fa-bloom__petal" cx="12" cy="6.6" rx="3.9" ry="5.2" transform={`rotate(${turn} 12 12)`} />
    ))}
    <circle className="fa-bloom__heart" cx="12" cy="12" r="2.8" />
  </svg>
);

/** One gold scroll, drawn for the top left corner (the others are its mirror images). */
const Scroll = () => (
  <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <path className="fa-gold-line" d="M5 59C5 33 17 15 44 6" />
    <path className="fa-gold-line" d="M5 59c4-15 14-22 23-19 6 2 6 10 0 10-4 0-5-5-1-6" />
    <path className="fa-gold-line" d="M44 6C30 13 25 22 29 28c3 5 10 3 9-3-1-4-6-4-6 0" />
    <path className="fa-gold-line fa-gold-line--thin" d="M14 34c6-1 9-5 8-10M30 17c-1 6 2 9 7 9" />
    <circle className="fa-gold-dot" cx="5" cy="59" r="3" />
    <circle className="fa-gold-dot" cx="44" cy="6" r="3" />
    <circle className="fa-gold-dot" cx="21" cy="22" r="2.4" />
  </svg>
);

/** A ribbon's tail, fluttering under the bow. */
const Tail = () => (
  <svg viewBox="0 0 20 60" aria-hidden="true" focusable="false">
    <path className="fa-satin" d="M6 0h8l2 46-6-6-6 8Z" />
    <path className="fa-satin-shine" d="M9 4l.6 36" />
  </svg>
);

const many = (n, render) => Array.from({ length: n }, (_, i) => render(i));

/** The art each frame wears. `null`: the frame is its mat and edges alone (stage.css). */
const ART = {
  // lace: a scalloped lace edge with eyelets, and a slow shimmer that passes over it.
  "candle-lace": () => (
    <>
      {["top", "right", "bottom", "left"].map((side, i) => (
        <i key={side} className="fa-lace" data-side={side} style={{ "--i": i }} />
      ))}
      {["tl", "tr", "bl", "br"].map((at) => (
        <i key={at} className="fa-lace-rose" data-at={at} />
      ))}
    </>
  ),
  // drifting petals: petals resting on the frame's edges, swaying; more drift behind it.
  petals: () =>
    many(8, (i) => (
      <i key={i} className="fa-petal" style={{ "--i": i }}>
        <Petal />
      </i>
    )),
  // gold filigree: four scrolls at the corners, with glints that catch the light in turn.
  "gold-foil": () => (
    <>
      {["tl", "tr", "bl", "br"].map((at) => (
        <i key={at} className="fa-scroll" data-at={at}>
          <Scroll />
        </i>
      ))}
      {many(5, (i) => (
        <i key={`g${i}`} className="fa-glint" style={{ "--i": i }}>
          <Glint />
        </i>
      ))}
    </>
  ),
  // the flower wreath: leaves all round, and little flowers that bloom now and then.
  vine: () => (
    <>
      {["top", "right", "bottom", "left"].map((side) => (
        <i key={side} className="fa-leaves" data-side={side} />
      ))}
      {many(7, (i) => (
        <i key={i} className="fa-bloom" style={{ "--i": i }}>
          <Bloom />
        </i>
      ))}
    </>
  ),
  // drifting stars: a few small stars that wander slowly round the frame.
  starry: () =>
    many(8, (i) => (
      <i key={i} className="fa-star" style={{ "--i": i }}>
        <Glint />
      </i>
    )),
  // rising hearts: hearts that rise along the sides and fade, a stitched-heart edge.
  hearts: () => (
    <>
      <i className="fa-heart-edge" />
      {many(7, (i) => (
        <i key={i} className="fa-rise" style={{ "--i": i }}>
          <Heart />
        </i>
      ))}
    </>
  ),
  // pearls: a string of pearls all round, a light that runs along it.
  pearls: () => (
    <>
      {["top", "right", "bottom", "left"].map((side) => (
        <i key={side} className="fa-pearls" data-side={side} />
      ))}
      <i className="fa-pearl-glint" />
      <i className="fa-pearl-drop" />
    </>
  ),
  // satin ribbon: the ribbon's two tails under the big bow, swaying.
  ribbon: () => (
    <>
      <i className="fa-tail" data-at="l">
        <Tail />
      </i>
      <i className="fa-tail" data-at="r">
        <Tail />
      </i>
    </>
  ),
};

/** The jewellery on a frame (over the mat, around the window, never across the face). */
export function FrameArt({ frame }) {
  const art = ART[frame];
  if (!art) return null;
  return (
    <span className="frame-art" data-art={frame} aria-hidden="true">
      {art()}
    </span>
  );
}

/** What drifts near the portrait to match its frame. */
export const PARTICLE = { petals: "petal", vine: "petal", hearts: "heart", crochet: "heart", ribbon: "heart", "candle-lace": "heart" };
const PARTICLE_ART = { petal: Petal, heart: Heart, glint: Glint };

/**
 * The little things drifting near the portrait: behind the frame (so never over the face), in the
 * margins beside and above it, slowly, each on its own cycle.
 */
export function Particles({ frame }) {
  const kind = PARTICLE[frame] ?? "glint";
  const Art = PARTICLE_ART[kind];
  return (
    <span className="shrine-particles" data-kind={kind} aria-hidden="true">
      {many(9, (i) => (
        <i key={i} style={{ "--i": i }}>
          <Art />
        </i>
      ))}
    </span>
  );
}

/** A tap's answer: a few hearts that float up from the frame's top edge and fade. */
export function Burst({ id }) {
  return (
    <span key={id} className="shrine-burst" aria-hidden="true">
      {many(6, (i) => (
        <i key={i} style={{ "--i": i }}>
          <Heart />
        </i>
      ))}
    </span>
  );
}
