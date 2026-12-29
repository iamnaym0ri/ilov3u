// The shelf card's picture for "look twice": the same little window twice, one thing changed, ringed.
const Sky = ({ y, moon }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M8 4H56C58 4 59 5 59 7V26C59 28 58 29 56 29H8C6 29 5 28 5 26V7C5 5 6 4 8 4Z" fill="#cfe8ff" />
    <path d="M5.500 22C16 14 26 18 36 21S52 21 58.500 17V26C58.500 28 57.500 28.500 56 28.500H8C6 28.500 5.500 28 5.500 26Z" fill="#94cf8c" />
    <path d="M17 23C10.500 18.800 8.800 16 8.800 13.300 8.800 11 10.300 9.500 12.300 9.500 14.400 9.500 16.200 10.800 17 12.700 17.800 10.800 19.600 9.500 21.700 9.500 23.700 9.500 25.200 11 25.200 13.300 25.200 16 23.500 18.800 17 23Z" fill="#ee4f6e" stroke="#8a1533" strokeWidth="2" />
    {moon ? (
      <path d="M46 8.500C40.500 8.700 37 12 37 16.500 37 20.800 40.500 23.500 44.500 23 47 22.700 48.800 21.500 49.800 19.500 45.500 20.500 42 18 42.300 14 42.500 11.500 43.800 9.500 46 8.500Z" fill="#fdcf5c" stroke="#93600b" strokeWidth="2" />
    ) : (
      <path d="M44 8.500C48.500 8.500 51.500 11.700 51.500 16S48.500 23.500 44 23.500 36.500 20.300 36.500 16 39.500 8.500 44 8.500Z" fill="#fdcf5c" stroke="#93600b" strokeWidth="2" />
    )}
    <path d="M8 4H56C58 4 59 5 59 7V26C59 28 58 29 56 29H8C6 29 5 28 5 26V7C5 5 6 4 8 4Z" fill="none" stroke="#46152a" strokeWidth="2.400" />
  </g>
);

export default function SpotIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <Sky y={-1} />
      <Sky y={31} moon />
      <path d="M33 47C32 39 38 35.500 45 36.500 52.500 37.500 56 42 55 48.500 54 55.500 48 59 41.500 57.500 36 56.500 33 52.500 34 46" fill="none" stroke="#fff" strokeWidth="5.500" />
      <path d="M33 47C32 39 38 35.500 45 36.500 52.500 37.500 56 42 55 48.500 54 55.500 48 59 41.500 57.500 36 56.500 33 52.500 34 46" fill="none" stroke="#d9304f" strokeWidth="2.800" />
    </svg>
  );
}
