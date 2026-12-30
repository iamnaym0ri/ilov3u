import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Card, EndCard, Go, Little, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, now, spring, squash, stillness, stop, swell, way } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { LuckGame } from "../_kit/parts.jsx";
import { useLuck, useLuckAction, usePageVisible, useReducedMotion, useStageSize } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { Coin, Evening, Lantern, Meadow, Posts, Tufts } from "./art.jsx";
import { GOLDEN_CHANCE, PICKS_PER_SKY, lanternAt, newSky } from "./logic.js";
import "./lanterns.css";

// Wishing lanterns, over a meadow in the evening. They come up from behind it, get smaller as they climb and go out among the stars. One
// that's tapped comes to you, big and warm, with its wish; kept, it's hung on the thread between the two of them. Three, and all of them go
// up into the sky once more.

const STEPS = ["tap a lantern: it comes to you with the wish it carries.", "catch three and keep their wishes.", "a golden one sometimes carries a spare capsule coin."];
const [WIDE, HIGH] = [116, 168]; // (drawn twice as big as it flies, so it stays sharp when it comes near)
const nodeRect = (node) => {
  const box = node.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
};

export default function LanternsGame({ onSticker }) {
  const luck = useLuck();
  const claimCoin = useLuckAction("lantern-coin");
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const root = useRef(null);
  const me = useRef(null);
  const them = useRef(null);
  const sky = useStageSize(root);
  const nodes = useRef(new Map());
  const hooks = useRef([]);
  const clock = useRef({ t: 0, last: 0 });
  const frame = useRef(0);
  const show = useShow();

  const coinToday = luck.data?.lanterns?.coinToday ?? true;
  const [round, setRound] = useState(0);
  const [used, setUsed] = useState([]);
  const lanterns = useMemo(
    () => newSky(Math.random, { count: 7, golden: !coinToday && Math.random() < GOLDEN_CHANCE, usedWishes: used }),
    // A sky is made once per round; later changes to `used` or the coin wait for the next sky.
    [round, luck.isSuccess], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [caught, setCaught] = useState([]); // lantern ids caught this sky
  const caughtNow = useRef(caught);
  const [hung, setHung] = useState([]); // … and those that hang on the thread
  const [picks, setPicks] = useState([]); // { text, kind, tint }
  const [card, setCard] = useState(null); // { kind: loading | wish | golden | coin, text, id, tint }
  const [open, setOpen] = useState(false);
  const [end, setEnd] = useState(false);
  const done = picks.length >= PICKS_PER_SKY;

  // ---------- the sky ----------
  const place = useCallback(() => {
    const { width, height } = sky;
    if (!width) return;
    lanterns.forEach((lantern, index) => {
      const node = nodes.current.get(lantern.id);
      if (!node || caughtNow.current.includes(lantern.id)) return;
      // Reduced motion: the lanterns hang still, spread down the sky above the hills.
      const at = reduced ? { x: lantern.x, y: 0.1 + (((index * 3) % lanterns.length) / lanterns.length) * 0.56, swayX: 0, tilt: 0 } : lanternAt(lantern, clock.current.t);
      const x = 6 + at.x * (width - 12) - WIDE / 2 + at.swayX;
      const y = at.y * (height - 96) - HIGH / 2;
      const far = Math.max(0, Math.min(1, 1 - at.y)); // (the higher, the farther away)
      Object.assign(node.style, {
        translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
        rotate: `${at.tilt.toFixed(1)}deg`,
        scale: (lantern.size * (0.6 - 0.24 * (reduced ? 0.3 : far))).toFixed(3),
        opacity: Math.max(0, Math.min(1, (at.y + 0.01) / 0.09)).toFixed(2),
      });
    });
  }, [lanterns, sky, reduced]);

  useLayoutEffect(() => {
    place();
    if (reduced || !visible || done) return undefined;
    clock.current.last = performance.now();
    const tick = (time) => {
      clock.current.t += Math.min(0.05, (time - clock.current.last) / 1000);
      clock.current.last = time;
      place();
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [place, reduced, visible, done]);

  // ---------- one comes to you ----------
  const catchLantern = (lantern) => {
    if (card || done || caughtNow.current.includes(lantern.id)) return;
    const golden = lantern.kind === "golden";
    const tint = golden ? "golden" : lantern.tint;
    caughtNow.current = [...caughtNow.current, lantern.id];
    setCaught(caughtNow.current);
    setCard({ kind: "loading", text: "", id: lantern.id, tint });
    play(golden ? "sparkle" : "chime");
    feel(golden ? "right" : "lift", golden ? 3 : 0, { quiet: true });
    const node = nodes.current.get(lantern.id);
    const answer = golden
      ? claimCoin.mutateAsync({}).then(
          (data) => (data.granted ? { kind: "coin", text: "one more turn at the charm capsules today", rewards: data.rewards ?? [] } : null),
          () => null, // No coin this time; the golden lantern still carries a wish.
        )
      : null;
    show(async (rest) => {
      const near = { x: sky.width / 2 - WIDE / 2, y: Math.max(8, (sky.height - 270) / 2 - HIGH / 2 - 6), scale: Math.min(1.12, (sky.height - 270) / 190) };
      const there = spring(node, null, near, { kind: "soft", hold: true });
      await Promise.race([there, rest(golden ? 420 : 300)]);
      let next = { kind: golden ? "golden" : "wish", text: lantern.wish };
      if (answer) {
        // (It wobbles while it makes up its mind.)
        let waits = true;
        (async () => {
          while (waits) {
            squash(node.firstElementChild, { hard: 0.5 });
            await rest(440);
          }
        })();
        next = (await answer) ?? next;
        waits = false;
      }
      setCard((old) => ({ ...old, ...next }));
      setOpen(true);
      if (next.kind === "wish") return;
      const [[x, y], box] = [nodeRect(node), root.current.getBoundingClientRect()];
      burst(root.current, x - box.left, y - box.top, { count: 14, kinds: ["star", "spark"], far: 140, size: 20 });
      if (next.kind !== "coin") return void feel("right", 5);
      feel("win");
      // The first golden lantern's sticker: given by the server with the coin.
      for (const one of next.rewards) onSticker?.(one);
    });
  };

  /** Kept: it goes down to the two of them and hangs on their thread. */
  const keep = () => {
    if (!card || card.kind === "loading" || !open) return;
    const { id, kind, text, tint } = card;
    const slot = picks.length;
    const last = slot + 1 >= PICKS_PER_SKY;
    setOpen(false);
    feel("tap", 0, { quiet: true });
    if (kind !== "coin") setUsed((list) => [...list, text].slice(-20));
    show(async (rest) => {
      const node = nodes.current.get(id);
      const hook = hooks.current[slot];
      if (!stillness() && node && hook) {
        const from = now(node);
        const [[ax, ay], [bx, by]] = [nodeRect(node), nodeRect(hook)];
        const small = hook.offsetWidth / WIDE;
        const frames = Array.from({ length: 31 }, (_, i) => {
          const t = i / 30;
          const e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
          return { translate: `${(from.x + (bx - ax) * e - 34 * Math.sin(Math.PI * e)).toFixed(1)}px ${(from.y + (by - ay) * e - 26 * Math.sin(Math.PI * e)).toFixed(1)}px`, scale: (from.sx + (small - from.sx) * e).toFixed(3), rotate: `${(12 * Math.sin(Math.PI * 2 * e)).toFixed(1)}deg` };
        });
        play("whoosh");
        await node.animate(frames, { duration: 500, fill: "forwards" }).finished.catch(() => {});
      }
      setHung((list) => [...list, id]);
      setPicks((list) => [...list, { text, kind, tint }]);
      setCard(null);
      feel("set");
      play("clink");
      const swing = way("lively").map((t) => ({ rotate: `${(-13 * (1 - t)).toFixed(2)}deg` }));
      if (!stillness()) hook?.animate(swing, { duration: swing.length * 16.67 });
      hop(me.current, { high: 9 });
      hop(them.current, { high: 9, delay: 70 });
      if (last) await finish(rest);
    });
  };

  /** All three: they light up one after the other and go up together. */
  const finish = async (rest) => {
    if (!stillness()) {
      // (Those nobody caught go on up and out.)
      for (const lantern of lanterns) {
        const node = nodes.current.get(lantern.id);
        if (!node || caughtNow.current.includes(lantern.id)) continue;
        const { y, opacity } = now(node);
        const x = node.style.translate.split(" ")[0];
        node.animate([{ translate: `${x} ${y}px`, opacity }, { translate: `${x} ${y - 190}px`, opacity: 0 }], { duration: 1300, easing: "cubic-bezier(.3, 0, .6, 1)", fill: "forwards" });
      }
      await rest(420);
      for (const [i, hook] of hooks.current.entries()) {
        swell(hook, { much: 0.22 });
        play("chime");
        feel("step", i, { quiet: true });
        await rest(170);
      }
      await rest(140);
      const box = root.current.getBoundingClientRect();
      const free = box.height - (root.current.querySelector(".bo-wl-front").offsetHeight > 200 ? 420 : 396);
      hooks.current.forEach((hook, i) => {
        const [x, y] = nodeRect(hook);
        const to = { x: box.left + box.width * [0.2, 0.5, 0.8][i] - x, y: box.top + Math.max(56, free * [0.62, 0.42, 0.62][i]) - y, scale: Math.min(1.7, 0.8 + free / 260), rotate: [-4, 0, 4][i] };
        spring(hook, null, to, { kind: [70, 15], delay: i * 80, hold: true });
      });
      play("whoosh");
      hop(me.current, { high: 16 });
      hop(them.current, { high: 16, delay: 90 });
      await rest(560);
      burst(root.current, box.width / 2, Math.max(70, free * 0.5), { count: 12, kinds: ["heart", "star", "spark"], far: 170, size: 19 });
    }
    feel("win");
    setEnd(true);
  };

  const again = () => {
    setEnd(false);
    feel("tap");
    play("whoosh");
    show(async (rest) => {
      if (!stillness()) {
        for (const [i, hook] of hooks.current.entries()) {
          const from = now(hook);
          hook.animate([{ translate: `${from.x}px ${from.y}px`, scale: from.sx, opacity: 1 }, { translate: `${from.x + [-16, 0, 16][i]}px ${from.y - 320}px`, scale: from.sx * 0.4, opacity: 0 }], { duration: 620, delay: i * 50, easing: "cubic-bezier(.5, 0, .7, .6)", fill: "both" });
        }
        await rest(640);
      }
      caughtNow.current = [];
      setPicks([]);
      setCaught([]);
      setHung([]);
      for (const hook of hooks.current) {
        stop(hook);
        for (const one of hook.getAnimations()) one.cancel();
      }
      clock.current.t = 0;
      setRound((n) => n + 1);
    });
  };

  const say = done || card ? "" : picks.length ? (picks.length === PICKS_PER_SKY - 1 ? "one more" : `${PICKS_PER_SKY - picks.length} more`) : "tap a lantern";

  return (
    <LuckGame
      game="lanterns"
      className="lanterns-game"
      ground="sky"
      bests={false}
      aria-label="wishing lanterns"
      steps={STEPS}
      status={
        <>
          <span aria-label={`${picks.length} of ${PICKS_PER_SKY} lanterns caught`}>
            <b aria-hidden="true">{picks.length}</b> <small aria-hidden="true">of {PICKS_PER_SKY} wishes</small>
          </span>
          {luck.data?.lanterns?.coinToday && (
            <span className="bo-wl-found">
              <Coin size={22} /> <small>coin found</small>
            </span>
          )}
        </>
      }
    >
      <Evening />
      <div ref={root} className="solo-col bo-wl">
        <div className="bo-wl-sky">
          {lanterns.map((lantern) =>
            hung.includes(lantern.id) ? null : (
              <button
                key={`${round}-${lantern.id}`}
                ref={(node) => {
                  if (node) nodes.current.set(lantern.id, node);
                  else nodes.current.delete(lantern.id);
                }}
                type="button"
                className="bo-wl-one"
                data-caught={caught.includes(lantern.id) || undefined}
                data-kind={lantern.kind}
                disabled={Boolean(card) || done || caught.includes(lantern.id)}
                aria-label={lantern.kind === "golden" ? "a golden lantern" : "a lantern"}
                onPointerDown={(event) => swell(event.currentTarget.firstElementChild, { much: 0.1 })}
                onClick={() => catchLantern(lantern)}
              >
                <span className="bo-wl-body">
                  <span className="bo-wl-glow" data-tint={lantern.kind === "golden" ? "golden" : lantern.tint} aria-hidden="true" />
                  <Lantern tint={lantern.kind === "golden" ? "golden" : lantern.tint} />
                </span>
              </button>
            ),
          )}
        </div>
        <div className="bo-wl-front">
          <Meadow />
          <Tufts />
          <i ref={me} className="bo-wl-little bo-wl-little--me" aria-hidden="true">
            <Little who="me" size={74} mood={card || done ? "happy" : "awake"} sit />
          </i>
          <i ref={them} className="bo-wl-little bo-wl-little--them" aria-hidden="true">
            <Little who="them" size={74} mood={card || done ? "happy" : "awake"} sit flip />
          </i>
          <div className="bo-wl-line" aria-hidden="true">
            <Posts />
            {Array.from({ length: PICKS_PER_SKY }, (_, i) => (
              <span key={i} ref={(node) => void (hooks.current[i] = node)} className="bo-wl-hook" data-on={picks[i] ? "" : undefined}>
                {picks[i] ? (
                  <>
                    <span className="bo-wl-glow" data-tint={picks[i].tint} />
                    <Lantern tint={picks[i].tint} />
                  </>
                ) : (
                  <i className="bo-wl-empty" />
                )}
              </span>
            ))}
          </div>
          <Say at={say}>{say}</Say>
        </div>
      </div>

      <Card open={open && Boolean(card)} veil="soft" className="bo-wl-card" label={card?.kind === "coin" ? "a golden lantern!" : card?.kind === "golden" ? "a golden wish" : "a wish for you"} top={card?.kind === "coin" ? <span className="bo-wl-card__coin"><Coin /></span> : null}>
        <p className="bo-wl-card__kind">{card?.kind === "coin" ? "it carried a spare coin" : card?.kind === "golden" ? "a golden wish" : "a wish for you"}</p>
        <p className="bo-wl-card__text">{card?.text}</p>
        <Go onClick={keep}>keep it</Go>
      </Card>
      <EndCard open={end} title="tonight’s wishes" again="another sky" onAgain={again}>
        <ul className="bo-wl-wishes">
          {picks.map((pick, i) => (
            <li key={i}>
              {pick.kind === "coin" ? <Coin size={30} /> : <Lantern tint={pick.tint} />}
              <span>{pick.text}</span>
            </li>
          ))}
        </ul>
      </EndCard>
    </LuckGame>
  );
}
