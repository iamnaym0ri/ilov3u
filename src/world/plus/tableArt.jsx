// The little drawings in the table (Table.jsx): out of the app itself where there is one, else drawn the same way (rows.jsx).
import { SignalIcon } from "../chat/signals.jsx";
import { WaxSeal } from "../mail/stationery.jsx";
import { Critter } from "../me/us/critters.jsx";
import { Item } from "../../shrine/stage/items/gifts.jsx";
import RoomArt from "./RoomArt.jsx";
import { Chat } from "./rows.jsx";

const line = { stroke: "var(--pl-line)", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" };
const Art = ({ children }) => <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">{children}</svg>;
const HEART = "M0 4.600S-5.200 1.300-5.200-2A2.750 2.750 0 0 1 0-3.300 2.750 2.750 0 0 1 5.200-2C5.200 1.300 0 4.600 0 4.600Z";
const Small = ({ x, y, s = 1, fill = "#d2324f" }) => <path d={HEART} transform={`translate(${x} ${y}) scale(${s})`} fill={fill} />;

export const ART = {
  signals: <SignalIcon signal="love" size={26} />,
  mail: <WaxSeal seal="flower" size={29} />,
  shrine: <Item gift="tulips" />,
  chat: <Chat />,
  us: <Critter name="fox" size={33} still />,
  room: <RoomArt />,
  widgets: (
    <Art>
      <rect x="3.500" y="4" width="25" height="11.500" rx="4" fill="#fff6f0" {...line} />
      <path d="M8 7.400h16" fill="none" stroke="#d2324f" strokeWidth="1.300" strokeLinecap="round" />
      <rect x="6" y="9.300" width="6" height="4" rx="1.500" fill="#f4c6ef" /><rect x="13" y="9.300" width="6" height="4" rx="1.500" fill="#ffc4cd" /><rect x="20" y="9.300" width="6" height="4" rx="1.500" fill="#ffe0ae" />
      <rect x="3.500" y="17.500" width="11.500" height="11" rx="3.600" fill="#ffe9ee" {...line} /><Small x={9.25} y={23} s={0.72} />
      <rect x="17" y="17.500" width="11.500" height="11" rx="3.600" fill="#e9e3fb" {...line} />
      <path d="M19.800 25.400c1.400-3.600 2.800-4.300 3.400-2.600.5 1.500 1.300 1.700 2.600-1.200" fill="none" stroke="#7a5bb5" strokeWidth="1.400" strokeLinecap="round" />
    </Art>
  ),
  play: (
    <Art>
      <rect x="5" y="6.500" width="14" height="19" rx="3" fill="#ddd3f6" {...line} transform="rotate(-9 12 16)" />
      <rect x="12.500" y="6.500" width="14" height="19" rx="3" fill="#fffaf3" {...line} transform="rotate(8 19.500 16)" />
      <Small x={19.6} y={16} s={1.02} />
      <circle cx="15.900" cy="9.700" r="1" fill="#d2324f" /><circle cx="23.300" cy="22.400" r="1" fill="#d2324f" />
    </Art>
  ),
  emoji: (
    <Art>
      <path d="M8.600 12.400C7 6.600 8.300 3.300 10.600 3.700c2.200.4 3.300 3.700 3.600 6.900a13 13 0 0 1 3.800 0c.3-3.200 1.400-6.500 3.600-6.900 2.300-.4 3.600 2.900 2 8.700 2.300 1.700 3.500 4.100 3.500 6.900 0 5.500-4.500 9-11 9s-11-3.500-11-9c0-2.800 1.200-5.200 3.500-6.900Z" fill="#fffaf3" {...line} />
      <circle cx="12.300" cy="18" r="1.350" fill="#46152a" /><circle cx="19.900" cy="18" r="1.350" fill="#46152a" />
      <circle cx="9.800" cy="21.400" r="1.700" fill="#ffb7c5" /><circle cx="22.400" cy="21.400" r="1.700" fill="#ffb7c5" />
      <path d="M13.700 21.400q2.400 2.700 4.800 0" fill="none" stroke="#d2324f" strokeWidth="1.600" strokeLinecap="round" />
    </Art>
  ),
  talk: (
    <Art>
      <path d="M8 4.500h11.500a5 5 0 0 1 5 5v2a5 5 0 0 1-5 5H10l-4.600 3.200.9-4.500A5 5 0 0 1 3 11.500v-2a5 5 0 0 1 5-5Z" fill="#fffaf3" {...line} />
      <path d="M25.500 13.500c2 .7 3.500 2.600 3.500 4.800v1.400c0 2-1.200 3.700-2.900 4.500l.7 3.800-4.200-3.300h-5.400a5 5 0 0 1-4.600-3h3.600c5.300 0 9.300-3.600 9.300-8.200Z" fill="#f49bb4" {...line} />
      <Small x={13.8} y={10.6} s={0.8} />
    </Art>
  ),
  draw: (
    <Art>
      <rect x="7" y="2.500" width="16" height="27" rx="4.500" fill="#4a4a86" {...line} />
      <path d="M11 20.500c1.800-7.500 4-9.500 4.500-5.500.4 3 1.600 3 3.500-2.500" fill="none" stroke="#ffe3a1" strokeWidth="2" strokeLinecap="round" />
      <path d="m18.600 17.600 8.200-9 2.600 2.400-8.200 9-3.500 1.100Z" fill="#f49bb4" {...line} />
      <path d="M12.500 6h5" stroke="#8f88cf" strokeWidth="1.500" strokeLinecap="round" />
    </Art>
  ),
  road: (
    <Art>
      <path d="M3 27.500C4.500 19 9 15 16 15s11.500 4 13 12.500Z" fill="#b9d8a0" {...line} />
      <path d="M13 27.500c-1.500-4 5-5 3.500-8-.7-1.600-2.500-2-1.700-4.500h2.600c-.6 1.800 2.300 2.300 2.500 4.800.3 3.400-2.900 4.400-1.700 7.700Z" fill="#ffefd2" {...line} strokeWidth="1.200" />
      <circle cx="24" cy="8" r="3.600" fill="#ffd257" {...line} />
      <Small x={9.5} y={9.4} s={1.02} />
    </Art>
  ),
  pet: (
    <Art>
      <path d="M6.500 24.500h19l-1.600 3.300a2 2 0 0 1-1.800 1.200H9.900a2 2 0 0 1-1.800-1.200Z" fill="#8fb3e6" {...line} />
      <path d="M9 24.500c.6-2.300 3.500-3.500 7-3.500s6.400 1.200 7 3.500Z" fill="#c98a4e" {...line} />
      <path d="M16 16.600c-2.600 0-5-.9-5-2.900 0-1.900 2.600-4.400 5-4.400s5 2.500 5 4.400c0 2-2.400 2.900-5 2.900Z" fill="#e9a3b5" {...line} />
      <g fill="#e9a3b5" {...line} strokeWidth="1.300"><ellipse cx="9.600" cy="8.900" rx="1.900" ry="2.500" transform="rotate(-24 9.600 8.900)" /><ellipse cx="13.700" cy="5.700" rx="1.900" ry="2.600" transform="rotate(-7 13.700 5.700)" /><ellipse cx="18.300" cy="5.700" rx="1.900" ry="2.600" transform="rotate(7 18.300 5.700)" /><ellipse cx="22.400" cy="8.900" rx="1.900" ry="2.500" transform="rotate(24 22.400 8.900)" /></g>
    </Art>
  ),
  ask: (
    <Art>
      <rect x="4" y="5" width="24" height="17" rx="4" fill="#ffe9ee" {...line} />
      <path d="M9 10.500h10M9 14h6.500" stroke="#c9758a" strokeWidth="1.700" strokeLinecap="round" />
      <path d="M21.500 29.500c-4.300 0-6.500-2.900-6.500-7.200 0-5.300 1.700-8.800 5.200-8.800s5.700 3.400 5.700 8.500c0 4.600-1.300 7.500-4.400 7.500Z" fill="#fffaf3" {...line} />
      <path d="M17.600 22.600c0-3.700.9-6.300 2.800-6.300s3 2.600 3 5.900M19.700 26.600c-.6-1.400-.4-5.800.8-5.800s1 3.400.9 5.300" fill="none" stroke="#d2324f" strokeWidth="1.200" strokeLinecap="round" />
    </Art>
  ),
  safe: (
    <Art>
      <path d="M10 14V10.500a6 6 0 0 1 12 0V14" fill="none" stroke="var(--pl-line)" strokeWidth="4.400" /><path d="M10 14V10.500a6 6 0 0 1 12 0V14" fill="none" stroke="#e7c27a" strokeWidth="1.800" />
      <rect x="6" y="13.500" width="20" height="15" rx="4.500" fill="#ffd98a" {...line} /><Small x={16} y={21} s={0.98} />
    </Art>
  ),
  mend: (
    <Art>
      <path d="M15 27.500S3.500 20 3.500 12A6.200 6.200 0 0 1 14.500 8.200l-2 5 4 3.500-2.500 4Z" fill="#e0526c" {...line} />
      <path d="M17.500 27.500S28.500 20 28.500 12A6.200 6.200 0 0 0 18 8l-2 5 4 3.500-3 4.500Z" fill="#f49bb4" {...line} />
      <path d="m11 12.500 11-1.500M11.500 19l9.500-1.500" stroke="#fff8ee" strokeWidth="1.700" strokeLinecap="round" strokeDasharray="2.400 2.600" />
    </Art>
  ),
};
