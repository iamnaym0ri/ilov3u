// Herb patch's own drawings: six herbs told apart by shape as well as colour, the special pieces and
// the tangled vine. Each is one or two closed shapes with a darker line of its own colour.
const round = { strokeLinecap: "round", strokeLinejoin: "round" };

const f = (n) => Number(n.toFixed(2));
const at = (r, a) => `${f(24 + r * Math.sin(a))} ${f(24 - r * Math.cos(a))}`;
/** `n` petals round the middle as one closed line: `inner` where they meet, `outer` at their tips. */
function petals(n, inner, outer, full = 1.1, turn = 0) {
  const half = Math.PI / n;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = turn + i * half * 2;
    d += `${i ? "L" : "M"}${at(inner, a - half)}C${at(outer * 0.74, a - half * full)} ${at(outer * 1.04, a - half * 0.72)} ${at(outer, a)}C${at(outer * 1.04, a + half * 0.72)} ${at(outer * 0.74, a + half * full)} ${at(inner, a + half)}`;
  }
  return `${d}Z`;
}
/** A ruffled edge: `n` round bumps on a circle of radius `r`. */
function ruffle(n, r, turn = 0) {
  const half = Math.PI / n, s = f(r * Math.sin(half) * 1.12);
  let d = `M${at(r, turn - half)}`;
  for (let i = 0; i < n; i++) d += `A${s} ${s} 0 0 1 ${at(r, turn + i * half * 2 + half)}`;
  return `${d}Z`;
}

export const HERB_NAMES = {
  mint: "mint",
  lavender: "lavender",
  chamomile: "chamomile",
  rose: "rosebud",
  borage: "borage",
  marigold: "marigold",
};

const HERB_ART = {
  mint: (
    <g {...round} stroke="#1f6b45" strokeWidth="2.400">
      <path d="M24 45V24" fill="none" strokeWidth="3" />
      <path d="M23.500 36C12 37.500 4 30.500 4.500 19.500 16 18 24 25 23.500 36Z" fill="#69c287" />
      <path d="M24.500 34C36 34.500 43.500 27 43 16.500 31.500 15.500 24 23 24.500 34Z" fill="#69c287" />
      <path d="M24 26C15 20 15 9.500 24 3 33 9.500 33 20 24 26Z" fill="#94dba3" />
      <path d="M24 21v-9M10 24.500l8 6M37.500 21.500l-7.500 6.500" fill="none" strokeWidth="1.800" opacity=".6" />
    </g>
  ),
  lavender: (
    <g {...round} stroke="#4c3291" strokeWidth="2.300">
      <path d="M24 46V30" fill="none" stroke="#2f7a4c" strokeWidth="3" />
      <path d="M24 41C18 41 13.500 38 12 33 18 32.500 23 35.500 24 41ZM24 41c6 0 10.500-3 12-8-6-.5-11 2.500-12 8Z" fill="#74c088" stroke="#2f7a4c" strokeWidth="2" />
      <path d="M24 2C28.500 5 29.500 8.500 28 11.500 33 11 35.500 14 34 18.500 38 19.500 38.500 25 34 27.500 35 32 28.500 34.500 24 32 19.500 34.500 13 32 14 27.500 9.500 25 10 19.500 14 18.500 12.500 14 15 11 20 11.500 18.500 8.500 19.500 5 24 2Z" fill="#a684ea" />
      <path d="M20 11.500C22.500 13.500 25.500 13.500 28 11.500M14 18.500c3 3 7 3.200 10 .5 3 2.700 7 2.500 10-.5M14 27.500c3.500 1.500 7.500 1 10-1.500 2.500 2.500 6.500 3 10 1.500" fill="none" strokeWidth="1.900" />
      <path d="M20 8C20.500 6.500 21.500 5.500 23 5" fill="none" stroke="#e6dbff" strokeWidth="2" />
    </g>
  ),
  chamomile: (
    <g {...round}>
      <path d={petals(9, 8, 21.500)} fill="#fffef8" stroke="#a5813c" strokeWidth="2.300" />
      <path d={ruffle(9, 8.200)} fill="#fbc531" stroke="#a5680f" strokeWidth="2.200" />
      <path d="M20 22.500c.5-1.500 1.800-2.600 3.500-2.800" fill="none" stroke="#fff3c0" strokeWidth="2.200" />
    </g>
  ),
  rose: (
    <g {...round} stroke="#8a1533" strokeWidth="2.400">
      <path d="M24 46V34" fill="none" stroke="#2f7a4c" strokeWidth="3" />
      <path d="M24 42C16.500 43 10.500 39 9 32.500 17 31.500 23 35 24 42ZM24 42c7.500 1 13.500-3 15-9.500-8-1-14 2.500-15 9.500Z" fill="#74c088" stroke="#2f7a4c" strokeWidth="2" />
      <path d="M24 35.500C13.500 35.500 7 28 8 16.500 9 11.500 14 11.500 16 14 16.500 7 21 3.500 24 3.500S31.500 7 32 14C34 11.500 39 11.500 40 16.500 41 28 34.500 35.500 24 35.500Z" fill="#ee4f6e" />
      <path d="M16 14C15.500 22 18.500 27 24 27S32.500 22 32 14M19.500 11.500C19.500 17 21 19.500 24 19.500S28.500 17 28.500 11.500C27 9.500 21 9.500 19.500 11.500Z" fill="none" strokeWidth="2.100" />
      <path d="M12 18c0 4 1.500 7.500 4 10" fill="none" stroke="#ffc2cc" strokeWidth="2.200" />
    </g>
  ),
  borage: (
    <g {...round} stroke="#24408f" strokeWidth="2.400">
      <path d="M24 2C28 8 29.500 12 29 16.500 33.500 14.500 39 14 45.500 16 41 21.500 37.500 24.500 33 26 36 29.500 38 34.500 38 41 31 39 27 36.500 24 33 21 36.500 17 39 10 41 10 34.500 12 29.500 15 26 10.500 24.500 7 21.500 2.500 16 9 14 14.500 14.500 19 16.500 18.500 12 20 8 24 2Z" fill="#6a9df2" />
      <path d="M24 16.500C27 16.500 30 20 30 23.500S27.500 29.500 24 29.500 18 27 18 23.500 21 16.500 24 16.500Z" fill="#f4f8ff" strokeWidth="1.900" />
      <path d="M24 23.200v.1" fill="none" strokeWidth="6" />
      <path d="M22 9c.5-1 1-1.800 1.600-2.600M9.500 18.300l3 1.300" fill="none" stroke="#d7e6ff" strokeWidth="2.200" />
    </g>
  ),
  marigold: (
    <g {...round} stroke="#a3480f" strokeWidth="2.300">
      <path d={ruffle(11, 17.500)} fill="#f98a2b" />
      <path d={ruffle(8, 11, 0.4)} fill="#fdb04a" strokeWidth="2" />
      <path d={ruffle(5, 5, 0.1)} fill="#ffd879" strokeWidth="1.900" />
      <path d="M11 15.500c1.300-2.400 3-4.200 5.200-5.400" fill="none" stroke="#ffe3b8" strokeWidth="2.200" />
    </g>
  ),
};

/** Inline sprite every herb on the board points at with <use>, so 56 herbs stay light. */
export function HerbSprite() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(HERB_ART).map(([kind, art]) => (
          <symbol key={kind} id={`herb-${kind}`} viewBox="0 0 48 48">{art}</symbol>
        ))}
        <symbol id="herb-star" viewBox="0 0 48 48">
          <g {...round}>
            <path className="herb-star__petals" d={petals(5, 7, 19, 1.150)} strokeWidth="2.600" />
            <circle className="herb-star__eye" cx="24" cy="24" r="4.800" strokeWidth="2.200" />
          </g>
        </symbol>
        <symbol id="herb-honey" viewBox="0 0 48 48">
          <g {...round}>
            <path d="M15 17h18c5 4 7 9 7 14 0 8-7 12-16 12S8 39 8 31c0-5 2-10 7-14z" fill="#fbbf3c" stroke="#94590b" strokeWidth="2.2" />
            <path d="M13 14h22v5H13z" fill="#e6963a" stroke="#94590b" strokeWidth="2" />
            <path d="M16 19c0 5 2 6 3 6s2-2 2-4c1 4 3 5 4 5 2 0 3-3 3-6" fill="#ffe08a" stroke="#94590b" strokeWidth="1.5" />
            <path d="M18 9c3-3 9-3 12 0" fill="none" stroke="#8a5a2b" strokeWidth="2" />
            <path d="M13 31c0-4 2-7 4-8" stroke="#fff1c4" strokeWidth="2" fill="none" />
            <path d="M24 38C20.500 35.500 18.500 33.500 18.500 31 18.500 28 22.500 27 24 29.800 25.500 27 29.500 28 29.500 31 29.500 33.500 27.500 35.500 24 38Z" fill="#e8476a" stroke="#8a1533" strokeWidth="1.700" />
          </g>
        </symbol>
        <symbol id="herb-ribbon-row" viewBox="0 0 48 48">
          <g {...round}>
            <path d="M3 24c5-3 9-3 13 0M45 24c-5-3-9-3-13 0" stroke="#d9304f" strokeWidth="4.500" fill="none" />
            <path d="M1 24l4-3v6zM47 24l-4-3v6z" fill="#d9304f" stroke="#7f1231" strokeWidth="1.200" />
          </g>
        </symbol>
        <symbol id="herb-ribbon-col" viewBox="0 0 48 48">
          <g {...round}>
            <path d="M24 3c-3 5-3 9 0 13M24 45c-3-5-3-9 0-13" stroke="#d9304f" strokeWidth="4.500" fill="none" />
            <path d="M24 1l-3 4h6zM24 47l-3-4h6z" fill="#d9304f" stroke="#7f1231" strokeWidth="1.200" />
          </g>
        </symbol>
        <symbol id="herb-dew" viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="21" fill="#dff1ff" fillOpacity="0.85" stroke="#8fbde6" strokeWidth="2" />
          <path d="M11 17c2-4 5-6 9-7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M39 3.5c3 4 4.5 6.3 4.5 8.3a4.5 4.5 0 0 1-9 0c0-2 1.5-4.3 4.5-8.3z" fill="#9fd0f0" stroke="#4f7fae" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M37.4 11.4c0-1 .5-1.9 1.2-2.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </symbol>
        <symbol id="herb-vine" viewBox="0 0 48 48">
          <g {...round} fill="none" stroke="#3f7a45" strokeWidth="3.600">
            <path d="M2 40c6-6 10 2 16-4s2-12 9-14 8 6 13 2 4-10 6-12" />
            <path d="M4 8c6 2 6 8 12 8s6-6 12-4" opacity="0.8" />
          </g>
          <g fill="#8bc36e" stroke="#2f5f36" strokeWidth="1.4">
            <path d="M18 36c-4-1-5-4-4-6 3 0 5 2 4 6z" />
            <path d="M40 24c0-4 2-6 5-6 0 3-2 6-5 6z" />
            <path d="M28 12c-2-3-1-6 2-7 1 3 0 6-2 7z" />
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

export function HerbIcon({ kind, size = 28 }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {HERB_ART[kind]}
    </svg>
  );
}

const SOIL = "#8a5a3c";
/** A wicker basket on its nail: it fills up as herbs come in (`full` 0 to 1). */
export function Basket({ kind, full = 0 }) {
  const up = 30 * (1 - Math.min(1, full));
  return (
    <svg className="herb-basket__art" viewBox="0 0 108 88" aria-hidden="true">
      <path className="herb-basket__nail" d="M54 1v9" />
      <path className="herb-basket__handle" d="M20 44C20 20 34 8 54 8s34 12 34 36" />
      <path className="herb-basket__in" d="M12 42C12 37 30 34 54 34s42 3 42 8-18 8-42 8-42-3-42-8Z" />
      <g className="herb-basket__heap" style={{ transform: `translateY(${up}px)` }} data-empty={full <= 0 || undefined}>
        <use href={`#herb-${kind}`} x="12" y="14" width="32" height="32" />
        <use href={`#herb-${kind}`} x="64" y="14" width="32" height="32" />
        <use href={`#herb-${kind}`} x="36" y="8" width="36" height="36" />
      </g>
      <path className="herb-basket__body" d="M12 42c10 5 74 5 84 0l-6 36c-1 5-5 8-10 8H28c-5 0-9-3-10-8Z" />
      <path className="herb-basket__weave" d="M16 60c10 4 66 4 76 0M18 73c10 4 62 4 72 0M32 47l3 38M54 48v38M76 47l-3 38" />
      <path className="herb-basket__rim" d="M10 41c0-3 3-4 5-3 12 5 66 5 78 0 2-1 5 0 5 3s-2 5-4 6c-14 5-66 5-80 0-2-1-4-3-4-6Z" />
      <path className="herb-basket__mouth" d="M34 34H74V48H34Z" fill="none" />
    </svg>
  );
}

/** The kitchen garden behind it all: a soft hedge over the fence, the grass the bed stands on. */
export const Yard = () => (
  <svg className="herb-place" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="herb-place__far" d="M-10 170C20 132 52 128 78 146 98 112 150 108 172 140 200 116 236 118 252 144 282 112 330 114 346 146 368 130 400 134 430 164V300H-10Z" />
    <path className="herb-place__grass" d="M-10 262H424V900H-10Z" />
  </svg>
);

/** The shelf card's picture: three herbs coming up in a wooden bed. */
export function HerbMatchIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g transform="translate(-1 13) scale(.62)">{HERB_ART.mint}</g>
      <g transform="translate(34 14) scale(.62)">{HERB_ART.chamomile}</g>
      <g transform="translate(15 1) scale(.72)">{HERB_ART.rose}</g>
      <path d="M8 40C16 35 26 38 32 36S48 35 56 40V48H8Z" fill={SOIL} stroke="#5a3522" strokeWidth="2.200" strokeLinejoin="round" />
      <path d="M4 43H60L57 60H7Z" fill="#dcb48c" stroke="#7d5439" strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M7 51.500H57" stroke="#7d5439" strokeWidth="1.600" opacity=".6" />
    </svg>
  );
}
