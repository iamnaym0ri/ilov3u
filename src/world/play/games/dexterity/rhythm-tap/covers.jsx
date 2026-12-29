// A small cover for each song, drawn flat in the solo games' own colours.
const INK = "#46152a";
const BOX = { viewBox: "0 0 64 64", width: 60, height: 60, "aria-hidden": true };

const COVERS = {
  // the sun coming up out of a teal sea
  "teal-morning": (
    <>
      <path fill="#cfeae3" d="M0 0h64v64H0z" />
      <path fill="#ffd97a" d="M12 38C12 26 21 17 32 17s20 9 20 21z" />
      <path fill="#fff1b8" d="M19 38c0-8 6-14 13-14s13 6 13 14z" />
      <path fill="none" stroke="#e8a53a" strokeWidth="3" strokeLinecap="round" d="M32 6v5M12 14l3.5 3.5M52 14l-3.5 3.5" />
      <path fill="#5fb3a6" d="M0 38c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0v26H0z" />
      <path fill="none" stroke="#dff4ee" strokeWidth="2.6" strokeLinecap="round" d="M9 50c4-2.6 7-2.6 11 0M35 47c4-2.6 7-2.6 11 0M24 57c4-2.6 7-2.6 11 0" />
    </>
  ),
  // a bow with two long tails, mid-skip
  "twin-tail-skip": (
    <>
      <path fill="#fbd9dc" d="M0 0h64v64H0z" />
      <path fill="#b01832" d="M29 30C24 40 18 47 9 52l3 5.5C23 52 31 43 34 32zM35 30c5 10 11 17 20 22l-3 5.5C41 52 33 43 30 32z" />
      <path fill="#d7385a" d="M32 28C23 13 9 10 7 19s8 17 25 9zM32 28c9-15 23-18 25-9s-8 17-25 9z" />
      <path fill="#a5132f" d="M32 28c-7-4-13-6-18-6M32 28c7-4 13-6 18-6" stroke="#a5132f" strokeWidth="2.4" strokeLinecap="round" />
      <path fill="#ee7f92" stroke={INK} strokeWidth="2" strokeLinejoin="round" d="M26.5 24.5c3-2 8-2 11 0 1.5 3 1.5 5 0 8-3 2-8 2-11 0-1.5-3-1.5-5 0-8z" />
    </>
  ),
  // a tall glass of soda with a star in it
  "starlight-soda": (
    <>
      <path fill="#d9ccf3" d="M0 0h64v64H0z" />
      <path fill="none" stroke="#d7385a" strokeWidth="3.6" strokeLinecap="round" d="M37 22L43 5h8" />
      <path fill="#fffdfb" d="M17 17h30l-4 41H21z" />
      <path fill="#a98be0" d="M18.5 28c5-3 8 2 13.5 0s8.5-3 13.5 0L43 58H21z" />
      <path fill="#ffd97a" d="M32 34l2.9 6 6.6.8-4.9 4.5 1.3 6.5-5.9-3.2-5.9 3.2 1.3-6.5-4.9-4.5 6.6-.8z" />
      <path fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" d="M17 17h30l-4 41H21z" />
      <path fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" d="M9 12v5M6.5 14.5h5M56 30v5M53.5 32.5h5" />
    </>
  ),
};

export const Cover = ({ id }) => (
  <svg className="rhythm-cover" {...BOX}>
    {COVERS[id]}
  </svg>
);
