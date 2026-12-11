// Two number cards laid down in order under a little moon: partner A's (a heart) and partner B's (a star).
export default function Icon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M50.5 5.5a8.5 8.5 0 1 0 8 11.3 7 7 0 1 1-8-11.3z" fill="#ffd98a" />
      <circle cx="9" cy="14" r="1.6" fill="#c9b6ec" />
      <circle cx="40" cy="7" r="1.2" fill="#c9b6ec" />
      <g transform="translate(-2 0) rotate(-12 22 38)">
        <rect x="9" y="20" width="26" height="36" rx="6" fill="#fffdfb" stroke="#f3b6cd" strokeWidth="2.5" />
        <text x="22" y="44" textAnchor="middle" fontFamily="Gaegu, cursive" fontWeight="700" fontSize="17" fill="#a3305f">12</text>
        <path d="M29.5 51.5c-1.9-1.3-3-2.4-3-3.7 0-.9.7-1.6 1.5-1.6.6 0 1.1.3 1.5.9.4-.6.9-.9 1.5-.9.8 0 1.5.7 1.5 1.6 0 1.3-1.1 2.4-3 3.7z" fill="#ec5f95" />
      </g>
      <g transform="translate(3 0) rotate(10 41 40)">
        <rect x="28" y="22" width="26" height="36" rx="6" fill="#fffdfb" stroke="#c4c5f1" strokeWidth="2.5" />
        <text x="41" y="46" textAnchor="middle" fontFamily="Gaegu, cursive" fontWeight="700" fontSize="17" fill="#474ba6">27</text>
        <path d="M48.5 48.3l.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.2z" fill="#6f74d8" />
      </g>
    </svg>
  );
}
