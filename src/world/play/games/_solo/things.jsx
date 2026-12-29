// The little things on the shelves of the thinking games: a sprig, a cosmos, a toadstool, a potion, a
// notebook, a cup of tea, a mortar and a paper lantern. One hand drew them all: two or three flat tones,
// one light, and an outline in a deeper shade of their own colour.
export const THING_NAMES = { leaf: "herb sprig", flower: "flower", bottle: "little bottle", mushroom: "mushroom", scroll: "notebook", cup: "tea cup", mortar: "mortar and pestle", lantern: "paper lantern" };

const petal = "M0-3C-3.4-7-9.4-12-8.2-19.6-6.6-21.8-3.6-20-2.4-18.2-1.4-20.6 1.6-22 3.2-19.4 5-21 8-20.4 8.4-17.6 8.8-11.6 3-7 0-3Z";
const leaf = "M0 0C-8.5-2-12.5-9.5-9.5-18.5-1.5-17 4-9 0 0Z";

const ART = {
  leaf: (
    <>
      <path d="M31 59C30 44 33 30 37 17" fill="none" stroke="#3f7352" strokeWidth="3.2" />
      <g fill="#8cc48a" stroke="#3f7352" strokeWidth="2.4">
        <path d={leaf} transform="translate(31 48) rotate(-38) scale(1.12)" />
        <path d={leaf} transform="translate(32 45) rotate(74) scale(1.12)" fill="#74b27c" />
        <path d={leaf} transform="translate(32.6 33) rotate(-32) scale(1.02)" />
        <path d={leaf} transform="translate(33.6 30) rotate(76) scale(1.02)" fill="#74b27c" />
        <path d={leaf} transform="translate(37 20.5) rotate(24) scale(.86)" fill="#a9d79c" />
      </g>
      <path d="M27 43.5l-6-6.4M39 41l6.6-3.4M29 28l-4.4-6.2M39.6 26.4l5.6-2.8" fill="none" stroke="#d5efc6" strokeWidth="1.7" />
    </>
  ),
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((turn, i) => (
        <path key={turn} d={petal} transform={`translate(32 32.5) rotate(${turn}) scale(1.12)`} fill={i % 2 ? "#f2a1b8" : "#f8b6c8"} stroke="#ae4465" strokeWidth="2.1" />
      ))}
      {[0, 72, 144, 216, 288].map((turn) => (
        <path key={turn} d="M0-9.5V-14.5" transform={`translate(32 32.5) rotate(${turn})`} stroke="#d0708d" strokeWidth="1.7" fill="none" />
      ))}
      <path d="M32 25.6c2.4-.6 4.2.7 4.9 2.4 2 .8 2.9 2.7 2.4 4.6.9 2-.1 4.2-2 5-1 1.9-3.1 2.6-5 1.9-2 .8-4.1 0-5-1.8-1.9-.7-3-2.8-2.4-4.8-.6-2 .4-4 2.3-4.8.8-1.8 2.7-3 4.8-2.5Z" fill="#f7ca6b" stroke="#a8691c" strokeWidth="2" />
      <path d="M29.4 30.4c.8-1 1.9-1.4 3-1.2" fill="none" stroke="#fff1c4" strokeWidth="1.9" />
    </>
  ),
  mushroom: (
    <>
      <path d="M25.5 34C25 43 24 49 21.5 55.4c6 3.6 15.6 3.6 21.4 0C40.4 49 39 43 38.6 34Z" fill="#fbeedd" stroke="#8d6146" strokeWidth="2.3" />
      <path d="M36 38c.4 6 1.4 11.6 3 16.4" fill="none" stroke="#e8d0b6" strokeWidth="2.6" />
      <path d="M25.4 38.6c4 2.6 9.6 2.6 13.4 0" fill="none" stroke="#c79f80" strokeWidth="2" />
      <path d="M6.6 35.4C6 19 17 7.4 32 7.4S58 19 57.4 35.4c-.2 3-3.4 4.2-6.4 3-12.4-4.6-25.6-4.6-38 0-3 1.2-6.2 0-6.4-3Z" fill="#cf3f58" stroke="#7f1f35" strokeWidth="2.4" />
      <path d="M12.4 28c1-7 5.4-12.6 11.6-15" fill="none" stroke="#f08d99" strokeWidth="2.8" />
      <path d="M29 14.4c3-1.6 7 .2 7 3.2s-4.4 4.4-7 2.6c-1.8-1.4-1.8-4.6 0-5.8ZM43.4 24.2c2.8-1 5.8 1 5.4 3.8-.4 2.6-4 3.4-6 1.6-1.6-1.6-1.4-4.6.6-5.4ZM17.6 27.4c2.4-1.4 5.8 0 6 2.6.2 2.4-3 4-5.4 2.8-2-1-2.4-4.2-.6-5.4Z" fill="#fff4ea" />
    </>
  ),
  bottle: (
    <>
      <path d="M25.5 17.5h13v7.8c7.4 3.4 12 10 12 17.4 0 9.6-7.4 14.6-18.5 14.6S13.500 52.300 13.500 42.700c0-7.400 4.600-14 12-17.400z" fill="#eef0ff" stroke="#584a94" strokeWidth="2.4" />
      <path d="M15.6 40.400c4-2.400 7.600 1.600 12 .2s7-2.800 11-.6 6.600 1.400 9.800.2c.5 8.800-5.800 15-16.400 15S14.800 49.400 15.600 40.400Z" fill="#a894e6" />
      <path d="M18 46.600c1.600 3.800 5 5.800 9 6.400" fill="none" stroke="#cbbcf6" strokeWidth="2.4" />
      <path d="M41 45.500c1.300 0 1.800 1.700.6 2.500-1.200.7-2.500-.4-2.200-1.500.2-.6.900-1 1.600-1ZM35.500 49.600c.9 0 1.200 1.200.4 1.700-.8.500-1.700-.3-1.500-1 .2-.5.600-.7 1.100-.700Z" fill="#fff" opacity=".85" />
      <path d="M23.800 11.400c5.400-1.400 11-1.400 16.400 0l-1 7c-4.800 1.200-9.600 1.200-14.400 0Z" fill="#d6a06c" stroke="#7d5439" strokeWidth="2.2" />
      <path d="M20 34.400c1-2.800 2.800-4.800 5.200-6.200" fill="none" stroke="#fff" strokeWidth="2.800" />
    </>
  ),
  scroll: (
    <>
      <path d="M15 11.500c0-2.500 2-4 4.500-4H50V50H19.500c-2.500 0-4.500 1.600-4.500 3.800Z" fill="#5d8fc4" stroke="#294f7c" strokeWidth="2.400" />
      <path d="M15 53.800C15 51.600 17 50 19.500 50H50v6.800H19c-2.400 0-4-1.200-4-3Z" fill="#fffaf0" stroke="#294f7c" strokeWidth="2.200" />
      <path d="M21.500 8v41.600" stroke="#294f7c" strokeWidth="1.900" fill="none" />
      <path d="M25.500 12.500h8" stroke="#a9cdf0" strokeWidth="2.400" fill="none" />
      <path d="M36 36.500c-6-3.900-8.600-7-8.600-10.500 0-2.700 2-4.700 4.400-4.700 1.800 0 3.300 1 4.200 2.600.9-1.600 2.400-2.600 4.200-2.600 2.400 0 4.400 2 4.400 4.700 0 3.500-2.600 6.600-8.600 10.500Z" fill="#ffe9e8" />
      <path d="M41 50v10.500l-3-2.600-3 2.600V50Z" fill="#cf3f58" stroke="#7f1f35" strokeWidth="1.700" />
    </>
  ),
  cup: (
    <>
      <path d="M45.500 28.500c8-2.500 12.500 2 11 8-1.400 5.600-7.500 8.500-14.500 7.500" fill="none" stroke="#a24a2a" strokeWidth="7" />
      <path d="M45.500 28.500c8-2.500 12.500 2 11 8-1.400 5.600-7.500 8.500-14.500 7.500" fill="none" stroke="#f7b183" strokeWidth="2.800" />
      <path d="M9 24.500h38.500c.5 9-1 17-5.800 22.500-2.600 3-7.200 4.600-13.400 4.600S17.400 50 14.800 47C10 41.500 8.500 33.500 9 24.500Z" fill="#f7b183" stroke="#a24a2a" strokeWidth="2.400" />
      <path d="M9.200 27c11 3.400 27 3.400 38.200 0-.1-4.300-8.600-6.600-19.200-6.600S9.300 22.700 9.200 27Z" fill="#8a4a2c" stroke="#a24a2a" strokeWidth="2.200" />
      <path d="M13.600 34c.6 4.400 2 7.800 4.400 10.400" fill="none" stroke="#ffdcc0" strokeWidth="2.800" />
      <path d="M7 54.500c12 4 31 4 43 0" fill="none" stroke="#a24a2a" strokeWidth="3.400" />
      <path d="M23 15.500c-3.400-3.200 2.600-5.300-.6-9.500M33 15.500c-3.400-3.200 2.600-5.300-.6-9.500" fill="none" stroke="#c9a89a" strokeWidth="2.400" />
    </>
  ),
  mortar: (
    <>
      <path d="M40.500 31 53 9.500c1.500-2.500-.6-5-3.200-4.700-1.300.2-2.200.9-2.900 2L33.500 28.500Z" fill="#f3ddc4" stroke="#7d5439" strokeWidth="2.400" />
      <path d="M11 30.500h42c0 10.500-4.400 18-11.500 20.500l2.500 6.500H20l2.500-6.500C15.400 48.500 11 41 11 30.500Z" fill="#9fb8bd" stroke="#3f5e66" strokeWidth="2.400" />
      <path d="M8.500 27.500h47c1.800 0 2.800 1.400 2.300 3l-.6 1.800c-.4 1.200-1.300 1.900-2.600 1.900H9.400c-1.300 0-2.200-.7-2.600-1.900l-.6-1.800c-.5-1.600.5-3 2.300-3Z" fill="#b7ccd0" stroke="#3f5e66" strokeWidth="2.400" />
      <path d="M17.500 38.500c1.200 3.600 3.200 6 6 7.500" fill="none" stroke="#dbe8ea" strokeWidth="2.600" />
      <path d="M22 27c1.500-5 6-7 9.500-5.500" fill="none" stroke="#4f8a5e" strokeWidth="2.600" />
      <path d="M24.500 22.500c-3.500-.6-5.600-3-5.500-6.500 3.600-.3 6.200 2.200 5.500 6.500Z" fill="#8cc48a" stroke="#3f7352" strokeWidth="1.900" />
    </>
  ),
  lantern: (
    <>
      <path d="M32 4v7M32 53v3.500" stroke="#7a4a12" strokeWidth="2.400" fill="none" />
      <path d="M29 56.500h6l-1 5.500h-4Z" fill="#cf3f58" stroke="#7f1f35" strokeWidth="1.700" />
      <path d="M32 13c15 0 22 8 22 18.500S47 50 32 50 10 42 10 31.500 17 13 32 13Z" fill="#fbd27a" stroke="#a8691c" strokeWidth="2.400" />
      <path d="M32 13c-6.500 4-9 11-9 18.500S25.500 46 32 50c6.500-4 9-11 9-18.500S38.500 17 32 13Z" fill="#fdeab4" stroke="#d0963a" strokeWidth="1.800" />
      <path d="M11 26c12 2.400 30 2.400 42 0M11 37c12 2.400 30 2.400 42 0" stroke="#d0963a" strokeWidth="1.800" fill="none" />
      <path d="M23.500 10h17v4.600h-17ZM23.500 48.600h17v4.600h-17Z" fill="#a24a2a" stroke="#5e2812" strokeWidth="2" />
      <path d="M15.500 27c.8-3.600 2.600-6.300 5-8.300" fill="none" stroke="#fff6d8" strokeWidth="2.600" />
    </>
  ),
};

export function Thing({ kind, className = "" }) {
  return (
    <svg viewBox="0 0 64 64" className={`thing ${className}`.trim()} aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      {ART[kind]}
    </svg>
  );
}
