// Their front door, seen from the street: what you sent waits on the mat until they open it. The
// name plate says whose door it is; the lamp is lit; two pairs of boots stand by the wall. When
// they've opened your gift the door swings in and the light falls out.
export default function Doorstep({ name, open = false }) {
  return (
    <div className="step" data-open={open || undefined} aria-hidden="true">
      <svg className="step__back" viewBox="0 0 390 460">
        <path className="step-stone" d="M22 428h346a7 7 0 0 1 7 7v13a7 7 0 0 1-7 7H22a7 7 0 0 1-7-7v-13a7 7 0 0 1 7-7Z" />
        <path className="step-stone step-stone--top" d="M50 399h290a7 7 0 0 1 7 7v22H43v-22a7 7 0 0 1 7-7Z" />
        <path className="step-frame" d="M97 400V160a98 98 0 0 1 196 0v240Z" />
        <path className="step-hall" d="M113 400V160a82 82 0 0 1 164 0v240Z" />
        <path className="step-rug" d="M126 400l22-34h94l22 34Z" />
        <g className="step-hall__picture">
          <rect x="172" y="196" width="46" height="54" rx="4" />
          <path d="M195 236c-9-6-13-10-13-15 0-4 3-7 7-7 2.6 0 4.8 1.4 6 3.5 1.2-2.1 3.4-3.5 6-3.5 4 0 7 3 7 7 0 5-4 9-13 15Z" />
        </g>
      </svg>
      <span className="step__leaf">
        <svg viewBox="0 0 164 322">
          <path className="step-leaf" d="M1.5 320.5V82a80.5 80.5 0 0 1 161 0v238.5Z" />
          <path className="step-glass" d="M22 84a60 60 0 0 1 120 0Z" />
          <path className="step-bar" d="M82 24v60M39.5 41.5 82 84l42.5-42.5" />
          <path className="step-panel" d="M22 178h54v64H22ZM88 178h54v64H88ZM22 256h54v46H22ZM88 256h54v46H88Z" />
          <path className="step-shade" d="M1.5 320.5V82A80.5 80.5 0 0 1 82 1.5C40 6 14 42 14 88v232.5Z" />
          <rect className="step-brass" x="28" y="142" width="108" height="26" rx="5" />
          <path className="step-brass__slot" d="M33 155h.01M131 155h.01" />
          <circle className="step-brass" cx="146" cy="196" r="6.5" />
          <path className="step-brass__shine" d="M142.5 193.5a4 4 0 0 1 3-2.5" />
        </svg>
        <span className="step__name">{name}</span>
      </span>
      <svg className="step__front" viewBox="0 0 390 460">
        <g className="step-lamp">
          <path className="step-iron" d="M318 168h-14M318 160v18" />
          <circle className="step-lamp__glow" cx="330" cy="202" r="44" />
          <path className="step-iron" d="M318 170c10 0 13 3 13 10" />
          <path className="step-lamp__cap" d="M317 189l14-10 14 10Z" />
          <path className="step-lamp__glass" d="M319 189h24l-4 27h-16Z" />
          <path className="step-lamp__cap" d="M322 216h18v4h-18Z" />
          <path className="step-lamp__flame" d="M331 212c-5-3-5-8 0-15 5 7 5 12 0 15Z" />
        </g>
        <g className="step-plant">
          <path className="step-leafy" d="M62 366C40 350 30 326 40 300c4 14 10 20 16 26-4-22 0-42 14-56 2 20 4 34 2 50 6-10 14-16 26-18-2 26-12 50-30 64Z" />
          <path className="step-leafy__vein" d="M63 364C60 340 62 312 69 286M60 350c-6-10-12-22-17-36M66 348c6-12 14-24 25-38" />
          <path className="step-pot" d="M44 360h40l-5 36a4 4 0 0 1-4 3.5H53a4 4 0 0 1-4-3.5Z" />
          <path className="step-pot__rim" d="M40 354h48v10H40Z" />
        </g>
        <path className="step-mat" d="M118 398h154l12 12H106Z" />
        <path className="step-mat__line" d="M124 402h142M118 406h154" />
        <g className="step-boots">
          <path className="step-boot step-boot--a" d="M306 372h13v15c0 3 11 3 11 9v3h-24Z" />
          <path className="step-boot step-boot--a" d="M299 374h12v15c0 3 10 3 10 8v2h-22Z" />
          <path className="step-boot step-boot--b" d="M331 364h14v22c0 3 12 3 12 9v4h-26Z" />
          <path className="step-boot__band" d="M299 378h12M331 369h14" />
        </g>
      </svg>
    </div>
  );
}
