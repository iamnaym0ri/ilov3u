// Making one of the couple's own emoji (request 409; the film: round 3). The little paper that was tapped becomes the
// page. On it they draw, or put a photo and draw round what they want of it. Then that comes off the page as a sticker,
// goes up to where its name is typed under it, all of it above the keyboard, and flies to its place: in the list, or in
// the words if it was started from there. Every way there is also the way back.
//
// The page has one size, whatever the keyboard does. What's half made stays (keep.js).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useEmojiActions } from "../../../lib/emoji.js";
import { haptic } from "../../../lib/native.js";
import { ChatIcon } from "../parts.jsx";
import { clockwork } from "./clockwork.js";
import { CUTS, boundsOf, drawSticker, scaleOf, stickerFile } from "./cut.js";
import { PAGE, hasInk } from "./ink.js";
import { halfMade, keepHalf, writeHalf } from "./keep.js";
import { NameField, NameSays, useName } from "./Name.jsx";
import Pad from "./Pad.jsx";
import Photo, { ZOOM_MAX, openPhoto, placed, sourceOf } from "./Photo.jsx";
import "./card.css";
import "./maker.css";
import { pointOut } from "../../../shared/missing/missing.js";

const INKS = [
  ["ink", "#3a1b2c"],
  ["white", "#ffffff"],
  ["red", "#db2f51"],
  ["pink", "#ff9db4"],
  ["orange", "#ff934f"],
  ["butter", "#ffd157"],
  ["green", "#58b368"],
  ["blue", "#4f8fe0"],
  ["brown", "#96603f"],
];
// On the page's 800: an emoji is seen tiny, so even the thin one is bold.
const WIDTHS = [
  ["thin", 20],
  ["medium", 38],
  ["thick", 72],
];
const CUT_WORDS = { trace: "draw round it", square: "a square", round: "a circle", heart: "a heart" };

const GO = "cubic-bezier(.22, 1, .36, 1)";
const MOVE = "cubic-bezier(.65, 0, .35, 1)";
const LEAVE = "cubic-bezier(.5, 0, .75, 0)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";
const shift = (x, y, k = 1, turn = 0) => `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${turn}deg) scale(${k.toFixed(4)})`;

const Line = ({ size = 24, children }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const CUT_ICONS = {
  trace: <path d="M12.5 4.5c4-1.5 8 1 7.5 5.5-.4 3.6-2.5 3.7-2.3 6 .2 2.6-2.7 4-6 3.5-4-.6-7.7-2.5-7.2-6.2.3-2.4 2.3-2.7 2.5-4.8.2-2 2.5-3 5.5-4Z" strokeDasharray="2.6 3.1" />,
  square: <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" />,
  round: <circle cx="12" cy="12" r="8" />,
  heart: <path d="M12 20S3.8 14.8 3.8 9A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8.2 2C20.2 14.8 12 20 12 20Z" />,
};

/** Where everything is: the page and its tools under the thumb, the sticker and its name above the keyboard. */
function placesFor(node, keyboard) {
  const style = getComputedStyle(node);
  const [w, h] = [node.clientWidth, node.clientHeight];
  const top = parseFloat(style.paddingTop) || 0;
  const foot = Math.max(parseFloat(style.paddingBottom) || 0, 10) + 8;
  const bar = top + 50;
  const [inks, tools, next] = [44, 48, 52];
  const least = inks + tools + next + 22;
  const side = Math.round(Math.min(w - 32, h - bar - least - foot - 24, 440));
  // What's left over goes between them all, most of it round the page.
  const free = h - bar - side - least - foot;
  const gap = 11 + Math.min(16, Math.round(free * 0.1));
  const rest = free - (gap - 11) * 2;
  const page = bar + Math.round(rest * 0.48);
  const inksAt = page + side + Math.round(rest * 0.52);
  // The name: a sticker, its name, a line that speaks, and the button, all between the bar and the keyboard.
  const line = h - Math.max(keyboard, 240);
  const words = 44 + 20 + 52;
  const gaps = 8 + 2 + 14;
  const st = Math.round(Math.max(96, Math.min(216, line - 14 - bar - words - gaps - 8)));
  const sy = bar + Math.round(Math.max(4, (line - 14 - bar - words - gaps - st) * 0.5));
  return {
    side,
    px: Math.round((w - side) / 2),
    py: page,
    inks: inksAt,
    tools: inksAt + inks + gap,
    next: inksAt + inks + tools + gap * 2,
    st,
    sx: Math.round((w - st) / 2),
    sy,
    name: sy + st + 8,
    go: sy + st + 8 + 44 + 2 + 20 + 14,
  };
}

/**
 * `origin()`: the little paper it grows out of (and folds back into). `first`: a name they already typed. `taken`: the
 * names in use. `keys`: keyboard.js. `onMade(id, emoji)`: resolves with where the new one goes ({ node, landed(), keyboard }).
 */
export default function MakeEmoji({ origin, first = "", taken: names = [], keys, onClose, onMade }) {
  const half = useRef(halfMade() ?? {}).current;
  const root = useRef(null);
  const [at, setAt] = useState(null); // placesFor
  const [step, setStep] = useState("page"); // page | name
  const [from, setFrom] = useState(half.from === "photo" && half.shot ? "photo" : "draw");
  const [strokes, setStrokes] = useState(half.strokes ?? []);
  const [begun, setBegun] = useState(Boolean(half.strokes?.length));
  const [ink, setInk] = useState(half.ink ?? INKS[2][1]);
  const [width, setWidth] = useState(half.width ?? WIDTHS[1][1]);
  const [rub, setRub] = useState(false);
  const [shot, setShot] = useState(half.shot ?? null);
  const [edge, setEdge] = useState(half.edge ?? null); // null: not chosen; a photo gets one, a drawing doesn't
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { make } = useEmojiActions();

  const pad = useRef(null);
  const picker = useRef(null);
  const input = useRef(null);
  const nodes = useRef({});
  const holders = useRef({});
  const hold = (key) => (holders.current[key] ??= (node) => void (nodes.current[key] = node));
  const coming = useRef(null); // the way in
  const peel = useRef(null); // the way off the page
  const cut = useRef(null); // { source, bounds }
  const over = useRef(false);
  // The one just made is in the list before this is gone: its own name isn't "taken".
  const before = useRef(names);
  if (!over.current) before.current = names;
  const taken = before.current;
  const name = useName(first || half.name, taken, { good: "this big in a message" });

  const edged = edge ?? from === "photo";
  const source = from === "photo" ? shot && sourceOf(shot) : hasInk(strokes) ? { strokes } : null;

  // ---------- what's half made ----------
  useEffect(() => {
    if (over.current) return undefined;
    keepHalf({ from, strokes, ink, width, shot, edge, name: name.typed });
    const later = setTimeout(writeHalf, 900);
    return () => clearTimeout(later);
  }, [from, strokes, ink, width, shot, edge, name.typed]);
  useEffect(() => {
    const hidden = () => document.visibilityState === "hidden" && writeHalf();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", writeHalf);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", writeHalf);
      writeHalf();
    };
  }, []);

  // ---------- places ----------
  useLayoutEffect(() => {
    const fit = () => setAt(placesFor(root.current, keys.tall()));
    fit();
    window.addEventListener("resize", fit);
    const off = keys.listen((height) => height && fit());
    return () => {
      window.removeEventListener("resize", fit);
      off();
    };
  }, [keys]);

  // ---------- in: the little paper becomes the page ----------
  useLayoutEffect(() => {
    if (!at || coming.current) return;
    const n = nodes.current;
    const small = origin?.();
    const box = small?.getBoundingClientRect();
    small?.setAttribute("data-away", "");
    const start = box?.width ? shift(box.left + box.width / 2 - (at.px + at.side / 2), box.top + box.height / 2 - (at.py + at.side / 2), box.width / at.side) : shift(0, 40, 0.92);
    const rise = (when, y) => [
      { at: when, opacity: 0, transform: `translate3d(0, ${y}px, 0)`, ease: GO },
      { at: when + 260, opacity: 1, transform: "none" },
    ];
    const film = clockwork(
      [
        [n.ground, [{ at: 0, opacity: 0, ease: "ease-out" }, { at: 240, opacity: 1 }]],
        [n.page, [{ at: 0, transform: start, ease: GO }, { at: 440, transform: "none" }]],
        [n.inside, [{ at: 60, opacity: 0, ease: "ease-out" }, { at: 280, opacity: 1 }]],
        [n.bar, rise(150, -14)],
        [n.inks, rise(170, 22)],
        [n.tools, rise(210, 22)],
        [n.next, rise(250, 22)],
      ],
      520,
    );
    coming.current = film;
    if (still()) film.seek(film.total);
    else film.go(1);
  }, [at, origin]);
  useEffect(
    () => () => {
      coming.current?.end();
      coming.current = null;
      peel.current?.end();
      peel.current = null;
      origin?.()?.removeAttribute("data-away");
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const close = useCallback(() => {
    haptic("light");
    root.current?.setAttribute("data-off", "");
    if (still()) return onClose();
    return coming.current.go(-1.5).then((there) => there && onClose());
  }, [onClose]);

  // ---------- off the page, and back on ----------
  /** The way from where it lies on the page to where it's named, worked out for how it looks now. */
  const wayOff = () => {
    const n = nodes.current;
    const { bounds } = cut.current;
    const k = at.side / PAGE;
    const small = k / (scaleOf(bounds, edged) * at.st);
    const x = at.px + (bounds.x + bounds.w / 2) * k - (at.sx + at.st / 2);
    const y = at.py + (bounds.y + bounds.h / 2) * k - (at.sy + at.st / 2);
    const sink = (when, by) => [
      { at: when, opacity: 1, transform: "none", ease: LEAVE },
      { at: when + 150, opacity: 0, transform: `translate3d(0, ${by}px, 0)` },
    ];
    const swap = (a, b) => [
      { at: 0, opacity: a, ease: "steps(1, start)" },
      { at: 8, opacity: b },
    ];
    peel.current?.end();
    peel.current = clockwork(
      [
        // One picture takes over from the other in the same frame, at the same place and size.
        [n.sticker, swap(0, 1)],
        [from === "draw" ? n.sheet : null, swap(1, 0)],
        [from === "photo" ? n.hole : null, swap(0, 1)],
        [
          n.lift,
          [
            { at: 0, transform: shift(x, y, small), ease: "cubic-bezier(.3, 0, .3, 1)" },
            { at: 170, transform: shift(x, y - 10, small * 1.07, -4), ease: MOVE },
            { at: 540, transform: shift(0, 0) },
          ],
        ],
        [
          n.page,
          [
            { at: 150, transform: "none", opacity: 1, ease: LEAVE },
            { at: 400, transform: "translate3d(0, 54px, 0) scale(.96)", opacity: 0 },
          ],
        ],
        [n.inks, sink(0, 16)],
        [n.tools, sink(30, 16)],
        [n.next, sink(60, 16)],
        [n.choice, sink(0, -8)],
        [
          n.close,
          [
            { at: 0, opacity: 1, transform: "none", ease: "ease-in" },
            { at: 140, opacity: 0, transform: "rotate(90deg) scale(.6)" },
          ],
        ],
        [
          n.back,
          [
            { at: 160, opacity: 0, transform: "translate3d(10px, 0, 0)", ease: GO },
            { at: 400, opacity: 1, transform: "none" },
          ],
        ],
        [
          n.name,
          [
            { at: 400, opacity: 0, transform: "translate3d(0, 16px, 0)", ease: GO },
            { at: 640, opacity: 1, transform: "none" },
          ],
        ],
        [
          n.go,
          [
            { at: 440, opacity: 0, transform: "translate3d(0, 16px, 0)", ease: GO },
            { at: 700, opacity: 1, transform: "none" },
          ],
        ],
      ],
      700,
    );
    return peel.current;
  };
  /** One look of it (with the white edge, or without), as sharp as it's shown. */
  const paintSticker = (which) => {
    const canvas = nodes.current[which ? "edged" : "plain"];
    if (!canvas) return;
    const size = Math.round(at.st * Math.min(window.devicePixelRatio || 1, 3));
    canvas.width = canvas.height = size;
    canvas.getContext("2d").drawImage(drawSticker(cut.current.source, cut.current.bounds, { size, edge: which }), 0, 0);
  };

  function off() {
    const bounds = source && boundsOf(source);
    if (step === "name") return;
    if (!bounds) return void pointOut([{ at: () => nodes.current.page, say: from === "photo" ? "a photo" : "a little drawing" }], { so: "it peels off" });
    haptic("medium");
    coming.current?.seek(coming.current.total);
    // On its way back already, and nothing drawn since: it turns round where it is.
    const same = peel.current && (source.strokes ? cut.current?.source.strokes === source.strokes : cut.current?.source.path === source.path);
    if (!same) {
      cut.current = { source, bounds };
      paintSticker(edged);
    }
    flushSync(() => {
      setStep("name");
      setError("");
    });
    const film = same ? peel.current : wayOff();
    // (Straight from the tap, so the keyboard may come with the sticker.)
    input.current?.focus({ preventScroll: true });
    if (still()) film.seek(film.total);
    else film.go(1);
    setTimeout(() => cut.current && paintSticker(!edged), 720);
  }
  function back() {
    if (busy) return;
    haptic("light");
    input.current?.blur();
    // Turned round in the middle, it goes on from there; from rest, for how it looks by now.
    let film = peel.current;
    if (film.now() >= film.total) {
      film = wayOff();
      film.seek(film.total);
    }
    setStep("page");
    // Home again, it lets go of everything it moved: the page may go back where it came from.
    const home = () => {
      film.end();
      if (peel.current === film) peel.current = null;
    };
    if (still()) home();
    else film.go(-1.35).then((there) => there && home());
  }

  // ---------- done ----------
  async function save(event) {
    event?.preventDefault();
    if (busy) return;
    if (!name.ready) {
      haptic("light");
      input.current?.focus({ preventScroll: true });
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { file, size } = await stickerFile(cut.current.source, cut.current.bounds, edged);
      over.current = true;
      const id = await make.mutateAsync({ file, size, name: name.name, taken });
      keepHalf(null);
      writeHalf();
      await fly(await onMade(id, name.name));
    } catch (e) {
      over.current = false;
      setBusy(false);
      setError(e?.message ?? "that couldn’t be saved just now");
    }
  }
  /** Everything else goes, and it flies to its place, small as it's going to be. */
  async function fly(to) {
    const n = nodes.current;
    const box = to?.node?.getBoundingClientRect();
    root.current?.setAttribute("data-off", "");
    origin?.()?.removeAttribute("data-away");
    if (!to?.keyboard) input.current?.blur();
    if (box?.width && !still()) {
      const x = box.left + box.width / 2 - (at.sx + at.st / 2);
      const y = box.top + box.height / 2 - (at.sy + at.st / 2);
      const gone = [
        { at: 0, opacity: 1, ease: "ease-in" },
        { at: 130, opacity: 0 },
      ];
      const film = clockwork(
        [
          [n.name, gone],
          [n.go, gone],
          [n.back, gone],
          [n.ground, [{ at: 60, opacity: 1, ease: "ease-in-out" }, { at: 330, opacity: 0 }]],
          [n.side, [{ at: 40, transform: "none", ease: MOVE }, { at: 500, transform: `translate3d(${x.toFixed(2)}px, 0, 0)` }]],
          [
            n.fly,
            [
              { at: 0, transform: "none", ease: "ease-out" },
              { at: 110, transform: "translate3d(0, -8px, 0) scale(1.05)", ease: "cubic-bezier(.5, 0, .4, 1)" },
              { at: 500, transform: shift(0, y, box.width / at.st) },
            ],
          ],
        ],
        500,
      );
      await film.go(1);
    }
    to?.landed?.();
    haptic("success");
    onClose();
  }

  async function photo(file) {
    if (!file) return;
    try {
      const next = await openPhoto(file);
      setShot(next);
      setFrom("photo");
      setError("");
    } catch {
      setError("that photo didn’t open. try another one?");
    }
  }
  const zoomTo = (event) => {
    const zoom = Number(event.target.value);
    const k = zoom / shot.zoom;
    setShot(placed(shot, zoom, { x: shot.at.x * k, y: shot.at.y * k }));
  };
  const own = !INKS.some(([, colour]) => colour === ink);
  const style = useMemo(() => at && Object.fromEntries(Object.entries(at).map(([key, value]) => [`--m-${key}`, `${value}px`])), [at]);
  const named = step === "name";
  return (
    <section ref={root} className="maker" role="dialog" aria-modal="true" aria-label="make an emoji" data-step={step} data-from={from} data-rides-keyboard="" style={style ?? { visibility: "hidden" }}>
      <div ref={hold("ground")} className="maker__ground" aria-hidden="true" />
      <header ref={hold("bar")} className="maker__bar">
        <button ref={hold("close")} type="button" className="maker__round" aria-label="close, it stays as it is" inert={named} onClick={close}>
          <ChatIcon name="close" size={20} stroke={2} />
        </button>
        <button ref={hold("back")} type="button" className="maker__round maker__back" aria-label="back to the page" inert={!named} onClick={back}>
          <ChatIcon name="back" size={22} stroke={2} />
        </button>
        <div ref={hold("choice")} className="maker__choice" role="tablist" aria-label="made from" inert={named} data-at={from}>
          <i aria-hidden="true" />
          <button
            type="button"
            role="tab"
            aria-selected={from === "draw"}
            onClick={() => {
              haptic("light");
              setFrom("draw");
            }}
          >
            draw it
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={from === "photo"}
            onClick={() => {
              haptic("light");
              if (shot) setFrom("photo");
              else picker.current?.click();
            }}
          >
            a photo
          </button>
        </div>
      </header>

      <div ref={hold("page")} className="maker__page" inert={named}>
        <div ref={hold("inside")} className="maker__inside">
          <div className="maker__draw" data-off={from !== "draw" || undefined}>
            <div ref={hold("sheet")}>{at && <Pad ref={pad} side={at.side} strokes={strokes} ink={ink} width={width} rub={rub} onStart={() => setBegun(true)} onChange={setStrokes} />}</div>
            <p className="maker__ask" data-off={begun || undefined}>
              {error && !named ? error : "draw something only you two get"}
            </p>
          </div>
          {shot && (
            <div className="maker__shot" data-off={from !== "photo" || undefined}>
              <Photo shot={shot} onChange={setShot} hole={hold("hole")} />
            </div>
          )}
        </div>
      </div>

      <div ref={hold("inks")} className="maker__row maker__row--first" inert={named}>
        <div className="maker__inks" role="group" aria-label="its colour" data-off={from !== "draw" || undefined}>
          {INKS.map(([word, colour]) => (
            <button
              key={colour}
              type="button"
              style={{ "--ink": colour }}
              aria-label={word}
              aria-pressed={!rub && ink === colour}
              onClick={() => {
                haptic("light");
                setInk(colour);
                setRub(false);
              }}
            />
          ))}
          <label data-on={(own && !rub) || undefined} style={own ? { "--ink": ink } : undefined}>
            <input
              type="color"
              value={ink}
              aria-label="a colour of your own"
              onChange={(event) => {
                setInk(event.target.value);
                setRub(false);
              }}
            />
          </label>
        </div>
        <div className="maker__cuts" role="radiogroup" aria-label="how it’s cut" data-off={from !== "photo" || undefined}>
          {CUTS.map((one) => (
            <button
              key={one}
              type="button"
              role="radio"
              aria-checked={shot?.cut === one}
              aria-label={CUT_WORDS[one]}
              onClick={() => {
                haptic("light");
                if (shot) setShot({ ...shot, cut: one });
              }}
            >
              <Line>{CUT_ICONS[one]}</Line>
            </button>
          ))}
        </div>
      </div>
      <div ref={hold("tools")} className="maker__row maker__row--second" inert={named}>
        <div className="maker__tools" data-off={from !== "draw" || undefined}>
          <div className="maker__widths" role="group" aria-label="how thick">
            {WIDTHS.map(([word, size]) => (
              <button
                key={word}
                type="button"
                aria-label={word}
                aria-pressed={width === size}
                style={{ "--dot": `${Math.round(size / 5 + 4)}px` }}
                onClick={() => {
                  haptic("light");
                  setWidth(size);
                }}
              >
                <i aria-hidden="true" />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="maker__tool"
            aria-label="eraser"
            aria-pressed={rub}
            onClick={() => {
              haptic("light");
              setRub(!rub);
            }}
          >
            <Line>
              <path d="m9.2 18.5-4-4a2 2 0 0 1 0-2.8l7.3-7.3a2 2 0 0 1 2.8 0l4.3 4.3a2 2 0 0 1 0 2.8l-7 7ZM9 8.2l7 7M9.2 18.5H19" />
            </Line>
          </button>
          <span />
          <button
            type="button"
            className="maker__tool"
            aria-label="undo"
            disabled={!strokes.length}
            onClick={() => {
              haptic("light");
              pad.current?.undo();
            }}
          >
            <Line>
              <path d="M8.5 13.5 4.2 9.2l4.3-4.3M4.6 9.2h9.2a5.3 5.3 0 0 1 0 10.6H9.5" />
            </Line>
          </button>
          <button
            type="button"
            className="maker__tool"
            aria-label="a fresh page"
            disabled={!hasInk(strokes)}
            onClick={() => {
              haptic("medium");
              pad.current?.clear();
            }}
          >
            <ChatIcon name="trash" size={23} />
          </button>
        </div>
        <div className="maker__tools" data-off={from !== "photo" || undefined}>
          <ChatIcon name="image" size={17} />
          <input type="range" min={1} max={ZOOM_MAX} step={0.02} value={shot?.zoom ?? 1} aria-label="how big the photo is" style={{ "--at": `${(((shot?.zoom ?? 1) - 1) / (ZOOM_MAX - 1)) * 100}%` }} onChange={zoomTo} />
          <ChatIcon name="image" size={25} />
          <button type="button" className="maker__other" onClick={() => picker.current?.click()}>
            another
          </button>
        </div>
      </div>
      <button ref={hold("next")} type="button" className="maker__next" inert={named} onClick={off}>
        {from === "photo" ? "cut it out" : "peel it off"}
      </button>

      <div ref={hold("side")} className="maker__fly" aria-hidden="true">
        <div ref={hold("fly")}>
          <div ref={hold("lift")}>
            <div ref={hold("sticker")} className="maker__sticker" data-edge={edged || undefined}>
              <canvas ref={hold("plain")} />
              <canvas ref={hold("edged")} />
            </div>
          </div>
        </div>
      </div>

      <form className="maker__form" onSubmit={save} inert={!named}>
        <div ref={hold("name")} className="maker__name">
          <NameField
            ref={input}
            value={name.typed}
            onType={(value) => {
              setError("");
              name.type(value);
            }}
            readOnly={busy}
          />
          <NameSays name={name} error={named ? error : ""}>
            <Small paint={() => nodes.current[edged ? "edged" : "plain"]} show={named} edge={edged} />
          </NameSays>
        </div>
        <div ref={hold("go")} className="maker__go">
          <button
            type="button"
            className="maker__edge"
            role="switch"
            aria-checked={edged}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              haptic("light");
              setEdge(!edged);
            }}
          >
            <span aria-hidden="true" />
            white edge
          </button>
          <button type="submit" className="maker__done" data-wait={busy || undefined} aria-disabled={!name.ready || busy} onPointerDown={(event) => event.preventDefault()}>
            {busy ? "saving…" : "done"}
          </button>
        </div>
      </form>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          photo(file);
        }}
      />
    </section>
  );
}

/** As small as it's going to be among words. */
function Small({ paint, show, edge }) {
  const node = useRef(null);
  useEffect(() => {
    if (!show) return undefined;
    const draw = () => {
      const [own, big] = [node.current, paint()];
      if (!own || !big?.width) return;
      own.width = own.height = 72;
      const ctx = own.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(big, 0, 0, 72, 72);
    };
    draw();
    const later = setTimeout(draw, 780); // (the other look is painted a moment after)
    return () => clearTimeout(later);
  }, [show, edge]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={node} className="maker__small" aria-hidden="true" />;
}
