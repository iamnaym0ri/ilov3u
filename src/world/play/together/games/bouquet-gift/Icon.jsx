// A little bouquet in lilac paper: a rose, a daisy and a tulip. (Small and plain on purpose: the shelf needn't load the flowers' drawing kit.)
const round = { strokeLinecap: "round", strokeLinejoin: "round" };
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M12.500 25C15 17 24 11 33 12.500S50 18 51.500 26L36 46H28Z" fill="#cdbbea" stroke="#7a62a8" strokeWidth="1.500" {...round} />
      <path d="M17 23C12 20 11 14 13 10 18 12 21 17 20 22ZM47 22C46 16 49 11 54 10 55 16 53 21 49 24ZM34 14C32 9 34 5 37 3 40 7 40 12 37 15Z" fill="#86b98a" stroke="#41744f" strokeWidth="1.300" {...round} />
      <path d="M14.500 12.500L18.500 21M52.500 12.500L48.500 21.500M37 6L36 13" fill="none" stroke="#5d9468" strokeWidth="1" {...round} />
      <path d="M33 9.500C35.500 10 37 12 37.500 14 40 11.500 43 11 45.500 12 45 15 46 21 42.500 24 39 26.500 34.500 25.500 32.500 22.500 30.500 19 32.500 13 33 9.500Z" fill="#f7a94a" stroke="#b0632a" strokeWidth="1.500" {...round} />
      <path d="M37.500 14C40.500 17.500 40.500 22 38.500 25.300 35.500 22.500 35 17.500 37.500 14Z" fill="#ffc878" stroke="#b0632a" strokeWidth="1.200" {...round} />
      <g fill="#fffdfa" stroke="#a493c4" strokeWidth="1.100" transform="translate(-1.500 -3)" {...round}>
        {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((turn) => <path key={turn} d="M42 28.500C39 25.800 39.200 21.500 42 20.500S45 25.800 42 28.500Z" transform={`rotate(${turn + 8} 42 29.500)`} />)}
      </g>
      <circle cx="40.500" cy="26.500" r="3.200" fill="#f6bf3c" stroke="#b57a1e" strokeWidth="1.100" />
      <path d="M24.500 13.500C28 12 32.500 13.500 33.500 16.500 37 18 38 23 36 26 36 30 32 33.500 28 33 24.500 35.500 19 34 17.500 30.500 14 28.500 13.500 23.500 16 20.500 16.500 16.500 20.500 13.500 24.500 13.500Z" fill="#f285a8" stroke="#a8335f" strokeWidth="1.500" {...round} />
      <path d="M17.500 30.500C22 32.500 28 31 30.500 27M36 26C33 28.500 29 27.500 27 25M16 20.500C17.500 25.500 21.500 28.500 25.500 28M24.500 13.500C21.500 16 20.500 20 22 23M33.500 16.500C31 15.500 27.500 16.500 26 18.500" fill="none" stroke="#a8335f" strokeWidth="1.200" {...round} />
      <path d="M22 23C21.500 19.500 24.500 17.500 27.500 18.500 30.500 19.500 31 23 29 25 27 26.800 23 26.500 22 23ZM25 23.500C24.500 21.500 27 20.800 27.800 22.300" fill="#d95384" stroke="#a8335f" strokeWidth="1.100" {...round} />
      <path d="M11.500 26C17 31 25 35.500 36.500 39.500L35 49H28.500Z" fill="#efe6fb" stroke="#7a62a8" strokeWidth="1.500" {...round} />
      <path d="M52.500 27C47 33 38 38.500 28 43L28.500 49H35.500Z" fill="#e0d2f6" stroke="#7a62a8" strokeWidth="1.500" {...round} />
      <path d="M28.500 49C27 53 25.500 57 24 60.500L28 59 31 61 34.500 59 39 60.500C37.500 56.500 36.500 53 35.500 49Z" fill="#dccdf4" stroke="#7a62a8" strokeWidth="1.500" {...round} />
      <path d="M31 52L30.500 57.500M33.500 52L35 57" stroke="#a48fcd" strokeWidth="1" {...round} />
      <path d="M31 48.500C26 44 20.500 43.500 20 46.500S25 53.500 31 49.500ZM33 48.500C38 44 43.500 43.500 44 46.500S39 53.500 33 49.500Z" fill="#ee6f97" stroke="#a02c58" strokeWidth="1.400" {...round} />
      <path d="M29.500 46.800H34.500V51H29.500Z" fill="#f78fb0" stroke="#a02c58" strokeWidth="1.300" {...round} />
    </svg>
  );
}
