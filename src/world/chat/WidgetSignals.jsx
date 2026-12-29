// "on your widgets" (round 7): the widget as it stands on their Home Screen, small with four or wide with six. Tap a place,
// then a signal: it goes in there, and the next place waits. Kept at once, on this phone only (lib/widgetSignals.js).
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { signalAllowed } from "../../../shared/limits.js";
import { SIGNALS } from "../../../shared/taps.js";
import { useNames } from "../../lib/account.js";
import { haptic } from "../../lib/native.js";
import { WIDGET_SIZES, placesOf, putIn, setWidgetSignals, widgetSignals, widgetSignalsKey } from "../../lib/widgetSignals.js";
import { usePageScheme } from "../../shrine/stage/useScene.js";
import { SignalsFace } from "../me/widgets/WidgetFaces.jsx";
import { signalPlaces } from "../me/widgets/widgetSizes.js";
import { PlusMark, plusSaid, usePlusGate } from "../plus/gate.jsx";
import { SIGNAL_LOOK, SignalPicture, colourOf } from "./signalArt.jsx";
import "./widgetSignals.css";

/** What's chosen on this phone; `data` is null where the app has no such thing (the website, an older app). */
export const useWidgetSignals = () => useQuery({ queryKey: widgetSignalsKey, queryFn: widgetSignals, staleTime: 60_000, retry: false, meta: { persist: false } });

const Grid = ({ wide }) => (
  <svg width={wide ? 21 : 15} height="15" viewBox={`0 0 ${wide ? 21 : 15} 15`} fill="currentColor" aria-hidden="true">
    {(wide ? [0, 7.5, 15] : [0, 8.5]).flatMap((x) => [0, 8.5].map((y) => <rect key={`${x} ${y}`} x={x} y={y} width={wide ? 6 : 6.5} height="6.5" rx="2.1" />))}
  </svg>
);

/** The small section under the signals: which widget to arrange. */
export function OnWidgets({ onPick }) {
  const chosen = useWidgetSignals();
  if (!chosen.data) return null;
  return (
    <div className="sigw-row">
      <p>on your widgets</p>
      {Object.entries(WIDGET_SIZES).map(([size, count]) => (
        <button key={size} type="button" aria-label={`choose the ${size} signals on the ${size === "six" ? "wide" : "small"} widget`} onClick={() => (haptic("light"), onPick(size))}>
          <Grid wide={size === "six"} />
          {count}
        </button>
      ))}
    </div>
  );
}

/** The page: the widget on top, every signal under it. `ours`: [{ key, emoji, label, named }]. */
export default function WidgetSignals({ size, onSize, ours, paid }) {
  const queryClient = useQueryClient();
  const { partner } = useNames();
  const dark = usePageScheme() === "dark";
  const chosen = useWidgetSignals().data;
  const count = WIDGET_SIZES[size];
  const places = useMemo(() => placesOf(chosen?.[size], count, ours.map((s) => s.key)), [chosen, size, count, ours]);
  const [at, setAt] = useState(0);
  const [note, setNote] = useState("");
  const stage = useRef(null);
  const [room, setRoom] = useState(0);
  useLayoutEffect(() => {
    const look = () => setRoom(stage.current?.clientWidth ?? 0);
    look();
    window.addEventListener("resize", look);
    return () => window.removeEventListener("resize", look);
  }, []);
  const h = 148;
  const w = size === "six" ? Math.min(316, room) : h;
  const spots = signalPlaces(w, h, count).tiles;
  const own = useMemo(() => Object.fromEntries(ours.map((s) => [s.key, { word: s.label, emoji: s.emoji, colour: colourOf(s.named) }])), [ours]);
  const turn = (to) => {
    if (to === size) return;
    haptic("light");
    setAt(0);
    setNote("");
    onSize(to);
  };
  const gate = usePlusGate();
  const put = async (tap, asked = false) => {
    // (One that stands there already may move about.)
    if (!asked && !gate.may({ ok: tap.named || places.includes(tap.key) || signalAllowed(tap.key, { paid }), reason: `signal:${tap.key}`, name: `“${tap.label}”`, art: <span className="pl-signal"><SignalPicture signal={tap.key} life="still" /></span>, kept: () => put(tap, true) })) return;
    const next = putIn(places, at, tap.key);
    haptic("light");
    setNote("");
    setAt((at + 1) % count);
    if (next.join() === places.join()) return;
    const before = queryClient.getQueryData(widgetSignalsKey);
    queryClient.setQueryData(widgetSignalsKey, { ...before, [size]: next });
    try {
      await setWidgetSignals(size, next);
    } catch {
      queryClient.setQueryData(widgetSignalsKey, before);
      setNote("that didn’t reach the widget. try again?");
    }
  };
  const tile = (tap, i) => {
    const place = places.indexOf(tap.key);
    const locked = gate.marks(tap.named || place >= 0 || signalAllowed(tap.key, { paid }));
    return (
      <button key={tap.key} type="button" className="sigtile" style={{ "--i": i, "--sig": colourOf(tap.named ?? tap) }} data-on={place >= 0 || undefined} aria-pressed={place >= 0} aria-label={`${tap.label}${plusSaid(locked)}${place >= 0 ? `, place ${place + 1}` : ""}`} onClick={() => put(tap)}>
        <SignalPicture {...(tap.named ? { signal: "own", emoji: tap.emoji, sound: tap.named.sound, colour: tap.named.colour } : { signal: tap.key })} life="still" i={i} />
        {locked && <PlusMark />}
        {place >= 0 && <span key={place} className="sigw-n" aria-hidden="true">{place + 1}</span>}
        <span className="sigtile__word" aria-hidden="true">{tap.named ? tap.label : (SIGNAL_LOOK[tap.key]?.word ?? tap.label)}</span>
      </button>
    );
  };
  const spot = spots[at] ?? spots[0];
  return (
    <div className="sigw">
      <div className="sigw-sizes" role="group" aria-label="which widget" data-size={size}>
        {Object.keys(WIDGET_SIZES).map((key) => (
          <button key={key} type="button" aria-pressed={key === size} onClick={() => turn(key)}>
            <Grid wide={key === "six"} />
            {key === "six" ? "wide, six" : "small, four"}
          </button>
        ))}
      </div>
      <div ref={stage} className="sigw-stage">
        {room > 0 && (
          <div key={size} className="sigw-widget" style={{ width: w, height: h }}>
            <span aria-hidden="true"><SignalsFace w={w} h={h} signals={places.map((id) => (own[id] ? { id, ...own[id] } : id))} line={`to ${partner || "your partner"}`} dark={dark} /></span>
            <i className="sigw-ring" style={{ width: spot.w, height: spot.h, transform: `translate(${spot.x}px, ${spot.y}px)` }} />
            {spots.map((p, i) => (
              <button key={i} type="button" className="sigw-spot" style={{ left: p.x, top: p.y, width: p.w, height: p.h }} aria-pressed={i === at} aria-label={`place ${i + 1}: ${own[places[i]]?.word ?? SIGNAL_LOOK[places[i]]?.word}`} onClick={() => (haptic("light"), setAt(i))} />
            ))}
          </div>
        )}
      </div>
      <p className="sigw-hint" role="status">{note || "tap a place, then a signal"}</p>
      <div className="sigrow" role="group" aria-label="signals">{SIGNALS.map(tile)}</div>
      {ours.length > 0 && <div className="sigrow sigrow--ours" role="group" aria-label="signals of your own">{ours.map(tile)}</div>}
    </div>
  );
}
