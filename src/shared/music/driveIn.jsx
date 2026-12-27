// The little drive-in (round 4): what a song card opens into when YouTube plays, drawn here. Night, a string of bulbs
// hanging from the card, a screen on two posts, and one small car with the two of them in it. Flat tones, one line
// weight, the shrine's own materials (stage/items.css). Everything is decoration: the player is the only real thing.

const bulbs = [[14, 9], [48, 16], [86, 19], [124, 16], [160, 9], [200, 5], [240, 9], [276, 16], [314, 19], [352, 16], [386, 9]];

/** The sky's strip: far dusk, a few stars, the string of bulbs (dark glass; its light is laid over it). */
export const Sky = () => (
  <svg className="drive__sky" viewBox="0 0 400 64" preserveAspectRatio="xMidYMin slice" focusable="false" aria-hidden="true">
    <path className="drive__star" d="M36 34l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" />
    <circle className="drive__star" cx="104" cy="36" r="1.2" />
    <circle className="drive__star" cx="181" cy="28" r="1.5" />
    <path className="drive__star" d="M257 31l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" />
    <circle className="drive__star" cx="333" cy="38" r="1.3" />
    <path className="drive__wire" d="M-6 -4Q86 26 200 -1Q314 26 406 -4" />
    {bulbs.map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path className="drive__socket" d="M-2.2 -4.4h4.4v3.4h-4.4Z" />
        <path className="drive__glass" d="M-1.9 -1.4C-4.6 .6 -5.2 3.2 -4.4 5.6A4.7 4.7 0 0 0 4.4 5.6C5.2 3.2 4.6 .6 1.9 -1.4Z" />
      </g>
    ))}
  </svg>
);
/** The bulbs' light, every other one in a layer of its own: lit while the film waits, down while it runs. */
export const Lights = ({ odd = false }) => (
  <svg className="drive__lights" data-odd={odd || undefined} viewBox="0 0 400 64" preserveAspectRatio="xMidYMin slice" focusable="false" aria-hidden="true">
    <defs>
      <radialGradient id={odd ? "drive-halo-b" : "drive-halo-a"}>
        <stop offset="0" stopColor="#ffce78" stopOpacity=".62" />
        <stop offset=".45" stopColor="#ffc76a" stopOpacity=".26" />
        <stop offset="1" stopColor="#ffc76a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {bulbs
      .filter((_, i) => i % 2 === (odd ? 1 : 0))
      .map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <circle cx="0" cy="3" r="17" fill={odd ? "url(#drive-halo-b)" : "url(#drive-halo-a)"} />
          <path className="drive__bulb" d="M-1.9 -1.4C-4.6 .6 -5.2 3.2 -4.4 5.6A4.7 4.7 0 0 0 4.4 5.6C5.2 3.2 4.6 .6 1.9 -1.4Z" />
          <path className="drive__gleam" d="M-2.4 3.4C-2.4 2 -1.9 1 -1.1 .2" />
        </g>
      ))}
  </svg>
);

/** Where the film stands: dusk behind the hills, firs, the lot with its tracks, the post its sound comes from. */
export const Land = () => (
  <svg className="drive__land" viewBox="0 0 400 128" preserveAspectRatio="xMidYMax slice" focusable="false" aria-hidden="true">
    <path className="drive__dusk-1" d="M0 0H400V128H0Z" />
    <path className="drive__dusk-2" d="M0 38C40 32 74 40 118 36C168 31 214 42 262 36C312 30 356 40 400 34V128H0Z" />
    <path className="drive__dusk-3" d="M0 56C52 50 96 58 150 54C210 50 262 60 318 54C350 51 378 55 400 52V128H0Z" />
    <path className="drive__hill" d="M0 70C38 50 84 48 126 66C168 52 226 46 272 64C314 50 366 50 400 66V128H0Z" />
    <g className="drive__firs">
      <path d="M16 82L26 56L30 64L34 50L45 82ZM42 84L49 66L56 84ZM350 84L357 64L364 84ZM360 82L371 48L375 58L379 52L391 82Z" />
      <path d="M98 82L104 68L110 82ZM292 82L299 66L306 82Z" />
    </g>
    <path className="drive__lot" d="M0 80C70 74 140 78 200 78S330 74 400 80V128H0Z" />
    <path className="drive__lot-edge" d="M0 80C70 74 140 78 200 78S330 74 400 80" />
    <path className="drive__tracks" d="M-4 116C50 108 96 107 142 110M-4 123C50 117 92 115 138 117" />
    <path className="drive__tufts" d="M71 97C71 93 69 90 66 88.6M73 97C73 92 73.4 89 74.6 86M75 97C75 93.4 76.8 91 79.6 90M291 94C291 90.6 289.4 88 287 87M293 94C293 89.6 293.4 87 294.4 84.6M295 94C295 91 296.6 89 299 88" />
  </svg>
);

/** The two posts the screen stands on, with their struts. */
export const Posts = () => (
  <svg className="drive__posts" viewBox="0 0 200 44" preserveAspectRatio="none" focusable="false" aria-hidden="true">
    <path className="drive__post-line" d="M14 0V42M44 0V42M156 0V42M186 0V42M14 8L44 34M44 8L14 34M156 8L186 34M186 8L156 34" />
    <path className="drive__post" d="M14 0V41M44 0V41M156 0V41M186 0V41" />
    <path className="drive__strut" d="M14 8L44 34M44 8L14 34M156 8L186 34M186 8L156 34" />
  </svg>
);

/** The speaker on its pole beside the car: where a drive-in's sound comes from. */
export const Speaker = () => (
  <svg className="drive__speaker" viewBox="0 0 48 72" focusable="false" aria-hidden="true">
    <ellipse className="drive__shade" cx="24" cy="67" rx="15" ry="3.4" />
    <path d="M22 24H26.4V66H22Z" fill="var(--i-metal-3)" stroke="var(--i-metal-4)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M33 28C43 34 43.6 49 35 52.6C31 54.2 28 53.4 25.6 51" fill="none" stroke="var(--i-metal-4)" strokeWidth="2" strokeLinecap="round" />
    <path d="M12 9.5C12 6.5 14 4.6 17 4.6H31.4C34.4 4.6 36.4 6.5 36.4 9.5V25C36.4 28 34.4 29.8 31.4 29.8H17C14 29.8 12 28 12 25Z" fill="var(--i-mint-2)" stroke="var(--i-mint-4)" strokeWidth="1.5" />
    <path d="M12.8 24.4C20 26.4 28.6 26.4 35.6 24.4V25C35.6 27.6 34 29 31.4 29H17C14.4 29 12.8 27.6 12.8 25Z" fill="var(--i-mint-3)" />
    <path d="M17.4 11.4H31M17.4 15.2H31M17.4 19H31" stroke="var(--i-mint-4)" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M15.2 9.8C15.2 8.2 16 7.4 17.6 7.4" fill="none" stroke="var(--i-mint-1)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
/** Two notes that leave the speaker now and then while it plays. */
export const Notes = () => (
  <svg className="drive__notes" viewBox="0 0 48 60" focusable="false" aria-hidden="true">
    <g className="drive__note">
      <path d="M20 49V37.4L28.6 35.2V46.6" fill="none" stroke="var(--i-gold-1)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.2 49.2a3.1 2.4 -14 1 1 -6 1.4a3.1 2.4 -14 1 1 6 -1.4ZM28.8 46.8a3.1 2.4 -14 1 1 -6 1.4a3.1 2.4 -14 1 1 6 -1.4Z" fill="var(--i-gold-1)" />
    </g>
    <g className="drive__note" data-later="">
      <path d="M34 50V39C35.6 42 39 41.4 39 45" fill="none" stroke="var(--i-lilac-2)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34.2 50.2a3.1 2.4 -14 1 1 -6 1.4a3.1 2.4 -14 1 1 6 -1.4Z" fill="var(--i-lilac-2)" />
    </g>
  </svg>
);

/**
 * The car, seen from behind, and the two in it. In layers, so that each can move by itself: the body (it leans when it
 * stops), the two heads, the light in the cabin, the brake lights, the ribbon on the aerial.
 */
export const Car = () => (
  <span className="drive__car-in">
    <svg className="drive__under" viewBox="0 0 140 92" focusable="false" aria-hidden="true">
      <ellipse className="drive__shade" cx="70" cy="85" rx="60" ry="5" />
      <path d="M20 66H38V80C38 83 36 85 33 85H25C22 85 20 83 20 80ZM102 66H120V80C120 83 118 85 115 85H107C104 85 102 83 102 80Z" fill="var(--i-ink-3)" stroke="var(--i-ink-4)" strokeWidth="1.5" />
      <path d="M24 74V80M29 74V80M34 74V80M106 74V80M111 74V80M116 74V80" stroke="var(--i-ink-1)" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    <span className="drive__body">
      <span className="drive__aerial">
        <svg viewBox="0 0 30 48" focusable="false" aria-hidden="true">
          <path d="M5 46L15 5" stroke="var(--i-metal-4)" strokeWidth="3" strokeLinecap="round" />
          <path d="M5 46L15 5" stroke="var(--i-metal-2)" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="15.2" cy="4.4" r="2.2" fill="var(--i-metal-1)" stroke="var(--i-metal-4)" strokeWidth="1.2" />
          <g className="drive__ribbon">
            <path d="M14 9C18 5 24 7 22.6 10.4C21.6 13 16.4 12 14 9ZM14 9C15 14.6 21 18.6 26 16.4M14 9C13.4 14 15.4 19 19.6 21.4" fill="var(--i-lilac-2)" stroke="var(--i-lilac-4)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      </span>
      <svg className="drive__cabin" viewBox="0 0 140 92" focusable="false" aria-hidden="true">
        <path d="M34 42C35 20 46 10 70 10S105 20 106 42Z" fill="var(--i-red-2)" stroke="var(--i-red-4)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M43 40C44 24 51 17 70 17S96 24 97 40Z" fill="var(--i-night-4)" stroke="var(--i-red-4)" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <svg className="drive__lamp" viewBox="0 0 140 92" focusable="false" aria-hidden="true">
        <path d="M44 39.4C45 24.6 51.6 17.8 70 17.8S95 24.6 96 39.4Z" fill="var(--i-gold-2)" />
      </svg>
      <span className="drive__two">
        {/* pointed ears and round ones: different, but clearly together */}
        <svg className="drive__one" viewBox="0 0 30 26" focusable="false" aria-hidden="true">
          <path d="M4 26C2.6 19 3.4 14.6 5 12L5.6 2.4L12.4 7.2C14 6.8 16 6.8 17.6 7.2L24.4 2.4L25 12C26.6 14.6 27.4 19 26 26Z" fill="var(--i-pumpkin-2)" stroke="var(--i-pumpkin-4)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.8 6.6L8 10.6L11 8.6ZM22.2 6.6L22 10.6L19 8.6Z" fill="var(--i-pumpkin-4)" />
        </svg>
        <svg className="drive__one" data-other="" viewBox="0 0 30 26" focusable="false" aria-hidden="true">
          <path d="M3.6 26C2.4 19 3 14 6.2 10.8C3 9.6 2.8 4.6 6.6 3.6C9.6 2.8 11.6 5 11.6 7.4C13.8 6.8 16.2 6.8 18.4 7.4C18.4 5 20.4 2.8 23.4 3.6C27.2 4.6 27 9.6 23.8 10.8C27 14 27.6 19 26.4 26Z" fill="var(--i-lilac-2)" stroke="var(--i-lilac-4)" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7 6.2A1.7 1.7 0 0 1 9.4 6.8M23 6.2A1.7 1.7 0 0 0 20.6 6.8" fill="none" stroke="var(--i-lilac-4)" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </span>
      <svg className="drive__boot" viewBox="0 0 140 92" focusable="false" aria-hidden="true">
        <path d="M12 58C12 46 20 40.6 32 40H108C120 40.6 128 46 128 58V68C128 73 125 76 120 76H20C15 76 12 73 12 68Z" fill="var(--i-red-2)" stroke="var(--i-red-4)" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13 62C40 66 100 66 127 62V68C127 72.4 124.4 75 120 75H20C15.6 75 13 72.4 13 68Z" fill="var(--i-red-3)" />
        <path d="M42 41C42.6 50 44 56 47.4 60H92.6C96 56 97.4 50 98 41" fill="none" stroke="var(--i-red-4)" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M66 46.4H74" stroke="var(--i-metal-2)" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M18.4 50C20.6 46 25.4 44.4 31 44.2M41 25C44 19 49.6 15.4 57 14" fill="none" stroke="var(--i-red-1)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="27" cy="56" r="6.4" fill="var(--i-metal-2)" stroke="var(--i-metal-4)" strokeWidth="1.5" />
        <circle cx="113" cy="56" r="6.4" fill="var(--i-metal-2)" stroke="var(--i-metal-4)" strokeWidth="1.5" />
        <circle cx="27" cy="56" r="3.9" fill="var(--i-red-3)" stroke="var(--i-red-4)" strokeWidth="1.2" />
        <circle cx="113" cy="56" r="3.9" fill="var(--i-red-3)" stroke="var(--i-red-4)" strokeWidth="1.2" />
        <path d="M9 69.4C9 66.6 10.6 65.4 13 65.4H127C129.4 65.4 131 66.6 131 69.4S129.4 73.4 127 73.4H13C10.6 73.4 9 72.2 9 69.4Z" fill="var(--i-metal-2)" stroke="var(--i-metal-4)" strokeWidth="1.5" />
        <path d="M14 68H50M90 68H102" stroke="var(--i-metal-1)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M56 58.6C56 57.4 56.8 56.6 58 56.6H82C83.2 56.6 84 57.4 84 58.6V67.4C84 68.6 83.2 69.4 82 69.4H58C56.8 69.4 56 68.6 56 67.4Z" fill="var(--i-wax-1)" stroke="var(--i-ink-2)" strokeWidth="1.4" />
        <path d="M70 67C66.4 64.6 64.8 63 64.8 61.2A2.5 2.5 0 0 1 70 60.4A2.5 2.5 0 0 1 75.2 61.2C75.2 63 73.6 64.6 70 67Z" fill="var(--i-red-2)" />
        <path d="M60 60.6V65.6M80 60.6V65.6" stroke="var(--i-ink-1)" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <svg className="drive__brakes" viewBox="0 0 140 92" focusable="false" aria-hidden="true">
        <defs>
          <radialGradient id="drive-brake">
            <stop offset="0" stopColor="#ff8f8f" stopOpacity=".9" />
            <stop offset="1" stopColor="#ff8f8f" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="27" cy="56" r="17" fill="url(#drive-brake)" />
        <circle cx="113" cy="56" r="17" fill="url(#drive-brake)" />
        <circle cx="27" cy="56" r="4" fill="var(--i-red-1)" />
        <circle cx="113" cy="56" r="4" fill="var(--i-red-1)" />
        <path d="M25.4 54.4L26.4 53.6M111.4 54.4L112.4 53.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  </span>
);

/** The strip of film before the film: a circle, a cross, a hand that goes round, and a heart where the number would be. */
export const Leader = () => (
  <span className="drive__leader" aria-hidden="true">
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" focusable="false">
      <path className="drive__leader-line" d="M0 45H160M80 0V90" />
      <circle className="drive__leader-line" cx="80" cy="45" r="31" />
      <circle className="drive__leader-line" cx="80" cy="45" r="27" />
      <path className="drive__leader-heart" d="M80 60C70.4 53.4 65.6 48.6 65.6 42.6A7.3 7.3 0 0 1 80 39.6A7.3 7.3 0 0 1 94.4 42.6C94.4 48.6 89.6 53.4 80 60Z" />
    </svg>
    <span className="drive__hand">
      <i />
    </span>
  </span>
);
