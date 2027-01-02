// A little shelf on the wall of the room where you meet them (AdoptSheet.jsx).
/** What stands on the wall between two windows: a plant, a ball, a small picture, a book or two. */
const Shelf = ({ i, className = "" }) => (
  <svg className={className} viewBox="0 0 84 62" width="84" height="62" aria-hidden="true" focusable="false">
    <path d="M13 50h10v3c0 4-4 6.500-10 6.500ZM71 50H61v3c0 4 4 6.500 10 6.500Z" fill="var(--pt-wood-deep)" stroke="#46152a" strokeWidth="1.800" strokeLinejoin="round" />
    <path d="M16 31c-5-1.600-8-5.400-8.400-10.600 5-.2 8.400 2.600 9.800 7.400M18.400 30c-1-6.400 1-12 6-15.400 3.200 5.600 2 11.600-3 15.400" fill="var(--pt-leaf)" stroke="#46152a" strokeWidth="1.800" strokeLinejoin="round" />
    <path d="M9.500 31h18l-2 13.500a2 2 0 0 1-2 1.700h-10a2 2 0 0 1-2-1.700Z" fill={i % 4 === 1 ? "#e58a72" : "#8fb6e6"} stroke="#46152a" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 33h17l-.5 3.300h-16Z" fill={i % 4 === 1 ? "#f5b39c" : "#bdd6f4"} />
    {i % 4 === 1 ? (
      <>
        <path d="M37 24h7v22h-7ZM44 20h8v26h-8Z" fill="#b9a1ea" stroke="#46152a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M45 21h6v24h-6Z" fill="#e0647c" />
        <path d="M39 28h3M46.500 25h3M46.500 41h3" stroke="#fff1e6" strokeWidth="1.500" strokeLinecap="round" />
        <circle cx="64" cy="38.500" r="7.500" fill="#cfe06a" stroke="#46152a" strokeWidth="2" />
        <path d="M58 34.500c3.400.4 5.600-1.200 6-3.400M70 42.500c-3.400-.4-5.600 1.200-6 3.400" fill="none" stroke="#fffbe0" strokeWidth="1.600" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M38 22h20v24H38Z" fill="var(--pt-wood)" stroke="#46152a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M41.500 25.500h13v17h-13Z" fill="#fff3e2" stroke="#46152a" strokeWidth="1.300" />
        <path d="M48 38.500c-3.400-2-4.800-3.700-4.800-5.600 0-1.600 1.100-2.600 2.400-2.600 1.100 0 1.900.600 2.400 1.500.500-.9 1.300-1.500 2.400-1.500 1.300 0 2.400 1 2.400 2.600 0 1.900-1.400 3.600-4.800 5.600Z" fill="#e0475b" />
        <path d="M63 36h11v8.500a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2Z" fill="#fff6ea" stroke="#46152a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M74 38.500h2.600a2 2 0 0 1 2 2v.8a2 2 0 0 1-2 2H74" fill="none" stroke="#46152a" strokeWidth="1.800" />
      </>
    )}
    <path d="M6 46h72a2.200 2.200 0 0 1 0 4.800H6A2.200 2.200 0 0 1 6 46Z" fill="var(--pt-wood)" stroke="#46152a" strokeWidth="1.900" />
    <path d="M7 47.500h68" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".45" />
  </svg>
);
export default Shelf;
