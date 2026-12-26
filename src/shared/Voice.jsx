// A voice note's face (round 2), the same in the chat and in the memories: a round play button whose sign
// turns into pause, the wave (one drawing, filled from the left as it plays), the time left and, while
// it plays, its speed.
import { useMemo } from "react";
import { barsOf, clock, useVoice } from "./voice.js";
import "./Voice.css";

function Wave({ bars, wave, scrub }) {
  const step = 100 / bars.length;
  const d = bars.map((h, i) => `M${((i + 0.5) * step).toFixed(2)} ${(50 - h * 46).toFixed(1)}V${(50 + h * 46).toFixed(1)}`).join("");
  const drawing = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <span ref={wave} className="vn__wave" {...scrub}>
      {drawing}
      <span className="vn__played">
        <span>{drawing}</span>
      </span>
    </span>
  );
}

export function Voice({ media, bars = 30, onEnd, label = "voice note" }) {
  const voice = useVoice(media, { onEnd });
  const shape = useMemo(() => barsOf(media, bars), [media, bars]);
  const left = Math.max(0, (media?.duration ?? 0) - voice.at);
  return (
    <span className="vn" data-playing={voice.playing || undefined} data-started={voice.started || undefined}>
      <button type="button" className="vn__play" onClick={voice.toggle} disabled={!voice.ready} aria-label={!voice.ready ? `opening the ${label}` : voice.playing ? `pause the ${label}` : `play the ${label}, ${clock(media?.duration)}`}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path className="vn__tri" d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" />
          <path className="vn__bars" d="M8.4 5.8v12.4M15.6 5.8v12.4" />
        </svg>
      </button>
      <Wave bars={shape} wave={voice.wave} scrub={voice.scrub} />
      <span className="vn__side">
        <span className="vn__time">{clock(voice.started ? left : media?.duration)}</span>
        <button type="button" className="vn__rate" onClick={voice.faster} tabIndex={voice.started ? 0 : -1} aria-hidden={!voice.started || undefined} aria-label={`speed ${voice.rate} times`}>
          {voice.rate}×
        </button>
      </span>
    </span>
  );
}
