// The board where a season begins on the whole road, on two legs in the edge of the hill (roadPage.css).
const SIGNS = {
  spring: <><path d="M8 8C5 4 6 1.500 8 1.500S11 4 8 8C11 4 14 4.500 14.500 6.500S12 10 8 8C12 10 12.500 13 11 14S7.500 13 8 8C7.500 13 5 15 3.500 13.500S4 10 8 8C4 10 1.500 9 1.500 7S4.500 4.500 8 8Z" fill="#ff9db5" /><circle cx="8" cy="8" r="1.900" fill="#f0a83c" /></>,
  summer: <><path d="M8 .8V3M8 13V15.200M.8 8H3M13 8H15.200M2.900 2.900 4.500 4.500M11.500 11.500 13.100 13.100M2.900 13.100 4.500 11.500M11.500 4.500 13.100 2.900" stroke="#ef9a2a" strokeWidth="1.700" strokeLinecap="round" /><circle cx="8" cy="8" r="3.900" fill="#ffc53d" /></>,
  autumn: <><path d="M8 1.500 9.800 4.500 13.500 3.800 12.300 7.300 15 9.300 11.300 10.200 11 13 8 11.300 5 13 4.700 10.200 1 9.300 3.700 7.300 2.500 3.800 6.200 4.500Z" fill="#e2672f" /><path d="M8 5V15" stroke="#96401f" strokeWidth="1.300" strokeLinecap="round" /></>,
  winter: <path d="M8 1.200V14.800M2.100 4.600 13.900 11.400M13.900 4.600 2.100 11.400M6 2.500 8 4.200 10 2.500M6 13.500 8 11.800 10 13.500M2.300 7.200 4.600 6.200 4.300 3.700M13.700 8.800 11.400 9.800 11.700 12.300M13.700 7.200 11.400 6.200 11.700 3.700M2.300 8.800 4.600 9.800 4.300 12.300" fill="none" stroke="#4f8fcf" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round" />,
};
export const SeasonSign = ({ season, children, ...rest }) => (
  <span className="stop__season" {...rest}>
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false">{SIGNS[season === "bare" ? "winter" : season]}</svg>
    {children}
  </span>
);
