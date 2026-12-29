// The day it came home: a film over the whole screen, once on each phone, and again whenever they like (its card). Their own road
// under the sky, the season and the hour of this moment (the Us page's own colours and trees); what happens is live/reunion.js.
// The land is one still picture; only the pet, its bag and what was in it move.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCard, usePartnerCard } from "../../lib/account.js";
import { haptic, setBarText } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { collarOf, tagText } from "../../lib/pet.js";
import { createTicker } from "../companions/engine/ticker.js";
import { Critter, critterOf } from "../me/us/critters.jsx";
import { BigTree, Bush, Cottage, Fence, FirTree, GRASS, Lamp, LEAF, Mailbox, at } from "../me/us/road.jsx";
import { SkyOnly, useHere, useLook } from "../me/us/walk.jsx";
import { breedOf } from "./body/breeds.js";
import { MIDDLE, drawPet } from "./body/draw.js";
import { GROUND } from "./body/rig.js";
import { BUNDLE, CLOTH, bagInMouth, bagReady, biscuit } from "./live/bag.js";
import { Film, HORIZON, STILLS, TALL, WIDE, land, road, spot } from "./live/reunion.js";
import { BALL, YARN } from "./live/things.js";
import "./reunion.css";

const FRAME = [-34, -44, 172, 154];
/** The largest it's ever drawn: px a unit of its sheet. */
const MOST = 2.36;
const r = (n) => Math.round(n * 10) / 10;

/** The land they live in, seen from the ground: hills, their houses, trees by the road, the road itself. */
const Land = memo(function Land({ look, light }) {
  const { p, season, mid, hills } = look;
  const snow = season === "winter";
  const put = (z, side, s) => {
    const l = land(z, side);
    return { x: r(l.x), y: r(l.y), s: r((s / z) * 100) / 100 };
  };
  const flowers = { spring: ["#f4738b", "#fff6dd"], summer: ["#ffd56b", "#ffffff"], autumn: ["#e98a3c", "#c9552f"], winter: ["#ffffff", "#dbe6f0"], bare: ["#e4d9ac", "#cfc79a"] }[season];
  const tuft = (x, y, s, k) => (
    <g key={`${x} ${y}`} {...at(x, y, s, k % 2 === 1)}>
      <path d="M-9 0C-9-6-11-10-14-13M-4 0C-4-8-5-14-7-19M2 0C2-9 3-15 6-21M7 0C8-6 10-9 14-12" fill="none" stroke={p.t(snow ? "#a9bccb" : GRASS[season])} strokeWidth="3.400" strokeLinecap="round" />
      {k % 3 !== 2 && <circle cx="6" cy="-23" r="4" fill={p.t(flowers[k % 2])} stroke={p.ink} strokeWidth="1.600" />}
    </g>
  );
  return (
    <svg className="pt-film__land" viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden="true" focusable="false">
      <path d={`M0 ${HORIZON + 8}V${HORIZON - 26}C40 ${HORIZON - 52} 84 ${HORIZON - 58} 128 ${HORIZON - 34} 176 ${HORIZON - 70} 236 ${HORIZON - 74} 282 ${HORIZON - 36} 320 ${HORIZON - 62} 372 ${HORIZON - 60} ${WIDE} ${HORIZON - 34}V${HORIZON + 8}Z`} fill={look.ridge2} />
      <path d={`M0 ${HORIZON + 10}V${HORIZON - 8}C60 ${HORIZON - 32} 118 ${HORIZON - 28} 170 ${HORIZON - 6} 222 ${HORIZON - 26} 318 ${HORIZON - 40} ${WIDE} ${HORIZON - 10}V${HORIZON + 10}Z`} fill={look.hill} />
      <path d={`M0 ${HORIZON}C120 ${HORIZON - 9} 300 ${HORIZON - 7} ${WIDE} ${HORIZON + 1}V${TALL}H0Z`} fill={look.field} />
      <Cottage p={hills} {...put(7.600, -760, 13)} roof="#d6304f" stack={5} />
      <Cottage p={hills} {...put(8.400, -1130, 12)} roof="#8f78c9" />
      <Cottage p={hills} {...put(8.800, 1010, 12)} roof="#7f9ed0" stack={-5} />
      {[[7.900, 560, 8], [8.600, 790, 8], [7.200, -420, 7]].map(([z, x, s], k) => <FirTree key={k} p={hills} season={season} {...put(z, x, s)} />)}
      <path d={`M0 ${HORIZON + 58}C110 ${HORIZON + 46} 300 ${HORIZON + 44} ${WIDE} ${HORIZON + 62}V${TALL}H0Z`} fill={look.near} opacity=".55" />
      <path d={`M0 ${HORIZON + 150}C130 ${HORIZON + 132} 292 ${HORIZON + 130} ${WIDE} ${HORIZON + 156}V${TALL}H0Z`} fill={look.near} />
      <path d={road(128, 11)} fill={look.roadEdge} />
      <path d={road()} fill={look.road} />
      <FirTree p={mid} season={season} {...put(4.300, 690, 8.600)} />
      <Bush p={mid} season={season} {...put(4.800, -330, 8)} />
      <BigTree p={mid} season={season} {...put(4.100, -560, 8.800)} />
      <Lamp p={p} {...put(3.300, 440, 7)} />
      <Fence p={p} x={r(put(2.700, -560, 1).x)} y={r(put(2.700, -560, 1).y)} n={6} />
      <Bush p={p} season={season} {...put(2.800, 540, 5.600)} />
      <g transform={`translate(${r(land(2.050, 372).x)} ${r(land(2.050, 372).y)}) scale(2)`}>
        <Mailbox p={p} x={0} y={0} />
      </g>
      {[[26, 588, 1.100], [70, 640, 1.200], [386, 634, 1.200], [22, 716, 1.600], [398, 724, 1.700], [352, 676, 1.200]].map(([x, y, s], k) => tuft(x, y, s, k))}
      {season === "autumn" && <path d="M96 602l7-4M330 612l8 2M60 676l8 3M118 760l9-4M368 700l8-3" stroke={p.t(LEAF.autumn[0])} strokeWidth="6" strokeLinecap="round" />}
      {light < 0.35 && <rect width={WIDE} height={TALL} y={HORIZON} fill={p.t("#1c1440")} opacity=".12" />}
    </svg>
  );
});

const Art = ({ w, h, art }) => <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;

export default function Reunion({ pet, name, collar, home, now, onEnd }) {
  const mine = useCard();
  const theirs = usePartnerCard().data;
  // (The sky of the moment it's watched, held still while it's on.)
  const [moment] = useState(now);
  const here = useHere(moment);
  const look = useLook(here);
  const calm = useMemo(() => still(), []);
  const cat = pet.species === "cat";
  const [over, setOver] = useState(false);
  const [away, setAway] = useState(false);
  const box = useRef(null);
  const world = useRef(null);
  const canvas = useRef(null);
  const parts = { bag: useRef(null), cloth: useRef(null), ball: useRef(null), treat: useRef(null), photo: useRef(null), shade: useRef(null) };
  const button = useRef(null);
  const end = () => {
    if (away) return;
    setAway(true);
    setTimeout(onEnd, calm ? 0 : 380);
  };

  useLayoutEffect(() => {
    const [w, h] = [innerWidth, innerHeight];
    const f = Math.max(w / WIDE, h / TALL);
    // (The ground in front stays in sight on every phone; what's cut off is sky.)
    const [x0, y0] = [(w - WIDE * f) / 2, h - TALL * f];
    Object.assign(world.current.style, { width: `${WIDE}px`, height: `${TALL}px`, transform: `translate3d(${x0}px,${y0}px,0) scale(${f})` });
    const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    const el = canvas.current;
    const most = MOST * f;
    el.width = Math.round(FRAME[2] * most * dpr);
    el.height = Math.round(FRAME[3] * most * dpr);
    el.style.width = `${FRAME[2] * most}px`;
    el.style.height = `${FRAME[3] * most}px`;
    const ctx = el.getContext("2d");
    const wears = { collar: collarOf(collar), tag: tagText(name), font: getComputedStyle(document.body).fontFamily };
    const say = (what) => {
      if (calm) return;
      if (what === "step" || what === "purr") haptic("selection");
      if (what === "land" || what === "open") haptic("light");
      if (what === "hug") haptic("medium"), hearts();
      if (what === "home") haptic("success"), setOver(true);
    };
    let film = new Film(breedOf(pet.breed), { say });
    const hearts = () => {
      const s = spot(film.z, film.side);
      [-34, 6, 40].forEach((dx, k) => {
        const one = document.createElement("i");
        one.className = "pt-film__heart";
        one.innerHTML = '<svg viewBox="0 0 24 23" width="26" height="25"><path d="M12 20.5S3 14.7 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z"/></svg>';
        one.style.cssText = `left:${x0 + (s.x + dx * 1.500) * f}px;top:${y0 + (s.y - 212 - (k % 2) * 22) * f}px;animation-delay:${k * 130}ms`;
        one.addEventListener("animationend", () => one.remove());
        box.current?.append(one);
      });
    };
    const paint = () => {
      const { cam, rig } = film;
      const seen = (x, y) => [x0 + (x * cam.k + cam.x) * f, y0 + (y * cam.k + cam.y) * f];
      const t = `translate3d(${r(cam.x)}px,${r(cam.y)}px,0) scale(${Math.round(cam.k * 1000) / 1000})`;
      if (world.current.firstChild.style.transform !== t) world.current.firstChild.style.transform = t;
      const s = spot(film.z, film.side);
      const scale = Math.min(MOST, s.k * cam.k) * f;
      const [px, py] = seen(s.x, s.y - film.up / film.z);
      const k = scale * dpr;
      const [ax, ay] = [(MIDDLE - FRAME[0]) * most * dpr, (GROUND + 0.9 - FRAME[1]) * most * dpr];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(k, 0, 0, k, ax - MIDDLE * k, ay - (GROUND + 0.9) * k);
      drawPet(ctx, film.b, rig.bones(), { ...wears, dull: film.dull, fine: scale < 0.95, holds: film.holds ? bagInMouth : null });
      el.style.transform = `translate3d(${px - ax / dpr}px,${py - ay / dpr}px,0)`;
      const [sx, sy] = seen(s.x, s.y);
      parts.shade.current.style.transform = `translate3d(${r(sx)}px,${r(sy)}px,0) scale(${Math.round(scale * (1 - film.up / 260) * 100) / 100})`;
      const b = film.bag;
      const lay = (ref, one, z, spin, size, show = 1) => {
        const node = ref.current;
        if (!one || !show) return void (node.style.opacity = 0);
        const g = land(z, one.side);
        const [x, y] = seen(g.x, g.y - (one.h ?? 0) / z);
        node.style.opacity = 1;
        node.style.transform = `translate3d(${r(x)}px,${r(y)}px,0) rotate(${r(spin)}deg) scale(${Math.round((size * cam.k * f * 1000) / z) / 1000})`;
      };
      lay(parts.bag, b, b?.z ?? 1, b?.spin ?? 0, 1.900, b && b.open < 0.5 ? 1 : 0);
      lay(parts.cloth, b, b?.z ?? 1, 0, 1.900 * (0.6 + 0.4 * (b?.open ?? 0)), b && b.open >= 0.5 ? 1 : 0);
      const i = film.bits;
      lay(parts.ball, i?.ball, b?.z ?? 1, i?.ball.spin ?? 0, 1.700 * (i?.ball.size ?? 0));
      lay(parts.treat, i?.treat, b?.z ?? 1, i?.treat.spin ?? 0, 1.700 * (i?.treat.size ?? 0));
      lay(parts.photo, i?.photo, b?.z ?? 1, i?.photo.spin ?? 0, i?.photo.size ?? 0);
    };
    const pictures = STILLS[pet.species];
    let timer = 0;
    let ticker = null;
    if (calm) {
      // Four still pictures, one after the other.
      const show = (n) => {
        film = new Film(breedOf(pet.breed)).at(pictures[n]);
        paint();
        box.current?.removeAttribute("data-between");
        if (n === pictures.length - 1) return setOver(true);
        timer = setTimeout(() => {
          box.current?.setAttribute("data-between", "");
          timer = setTimeout(() => show(n + 1), 420);
        }, 2600);
      };
      bagReady().then(() => show(0));
    } else {
      paint();
      ticker = createTicker((dt) => {
        for (let left = Math.min(dt, 0.1); left > 0; left -= 0.034) film.tick(Math.min(left, 0.034));
        paint();
      });
      ticker.block("starting");
      bagReady().then(() => (timer = setTimeout(() => ticker.block("starting", false), 500)));
    }
    if (import.meta.env.DEV) window.petFilm = { at: (s) => ((film = new Film(breedOf(pet.breed), { say })), film.at(s), paint()), go: (ms) => { for (let t = 0; t < ms - 1; t += 1000 / 60) film.tick(1 / 60); paint(); }, stop: () => ticker?.block("lab"), film: () => film };
    const hidden = () => ticker?.block("hidden", document.hidden);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer);
      ticker?.stop();
      document.removeEventListener("visibilitychange", hidden);
      box.current?.querySelectorAll(".pt-film__heart").forEach((one) => one.remove());
    };
  }, [pet.breed]); // eslint-disable-line react-hooks/exhaustive-deps

  // The status bar's words belong to the sky while it's on.
  const ink = here.light < 0.45 ? "light" : "dark";
  useEffect(() => {
    const back = document.documentElement.dataset.scheme === "dark" ? "dark" : "light";
    setBarText(ink === "light" ? "dark" : "light");
    return () => setBarText(back);
  }, [ink]);
  useEffect(() => {
    if (over) button.current?.focus({ preventScroll: true, focusVisible: false });
  }, [over]);

  const day = new Date(home * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toLowerCase();
  const kinds = [critterOf(mine, theirs), critterOf(theirs, mine, "bunny", "cat")];
  return createPortal(
    <div ref={box} className="pt-film" role="dialog" aria-modal="true" aria-label={`the day ${name} came home`} data-ink={ink} data-over={over || undefined} data-away={away || undefined}>
      <div ref={world} className="pt-film__world">
        <div className="pt-film__zoom">
          <div className="pt-film__sky" style={{ background: `linear-gradient(${here.sky.top} 79px, ${here.sky.foot} 82%)` }}>
            <SkyOnly here={here} />
          </div>
          <Land look={look} light={here.light} />
        </div>
      </div>
      <span ref={parts.shade} className="pt-film__shade" aria-hidden="true" />
      <canvas ref={canvas} className="pt-film__pet" aria-hidden="true" />
      <div className="pt-film__things" aria-hidden="true">
        <span ref={parts.cloth} style={{ margin: "-17px 0 0 -34px", transformOrigin: "34px 17px" }}>
          <Art w={69} h={19} art={CLOTH} />
        </span>
        <span ref={parts.photo} className="pt-film__photo">
          <svg viewBox="0 0 92 84" width="92" height="84">
            <path d="M4 4h84v76H4Z" fill="#c98a50" stroke="#46152a" strokeWidth="4.600" strokeLinejoin="round" />
            <path d="M13 13h66v58H13Z" fill="#dff0f7" stroke="#46152a" strokeWidth="3" strokeLinejoin="round" />
            <path d="M14.500 56C30 50 62 50 77.500 56V69.500H14.500Z" fill="#a9d897" />
            <path d="M46 26.500c-3.400-2.400-6.200-4.200-6.200-7 0-3.300 4.500-4 6.200-1 1.700-3 6.200-2.300 6.200 1 0 2.800-2.800 4.600-6.200 7Z" fill="#e0475b" />
          </svg>
          {kinds.map((kind, k) => (
            <span key={k} style={{ left: k ? 41 : 11 }}>
              <Critter name={kind} size={40} still sit flip={k === 1} />
            </span>
          ))}
        </span>
        <span ref={parts.ball} style={{ margin: "-13px 0 0 -13px", transformOrigin: "13px 13px" }}>
          <Art w={26} h={26} art={cat ? YARN : BALL} />
        </span>
        <span ref={parts.treat} style={{ margin: "-12px 0 0 -12px", transformOrigin: "12px 12px" }}>
          <Art w={24} h={14} art={biscuit(cat)} />
        </span>
        <span ref={parts.bag} style={{ margin: "-20px 0 0 -18px", transformOrigin: "18px 20px" }}>
          <Art w={36} h={39} art={BUNDLE} />
        </span>
      </div>
      <div className="pt-film__words" aria-live="polite">
        {over && (
          <>
            <b>{name} came home</b>
            <span>{day}</span>
          </>
        )}
      </div>
      {over ? (
        <button ref={button} type="button" className="pt-go pt-film__done" onClick={end}>
          welcome home, {name}
        </button>
      ) : (
        <button type="button" className="pt-film__skip" onClick={end}>
          skip
        </button>
      )}
    </div>,
    document.body,
  );
}
