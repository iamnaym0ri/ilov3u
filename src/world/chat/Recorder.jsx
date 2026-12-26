// The field while it records (round 2): the same field, not something over it. The heart becomes a
// beating red dot, the hint becomes the time and the voice itself, drawn as it's spoken from the right.
import { useEffect, useRef } from "react";
import { clock } from "../../shared/voice.js";

const BAR = 3;
const GAP = 3;
const EVERY = 70; // ms per bar

/** Draws `stream`'s loudness as bars that travel left, in the field's own ink. */
function LiveWave({ stream }) {
  const canvas = useRef(null);
  useEffect(() => {
    const node = canvas.current;
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!node || !stream || !Audio) return undefined;
    let context;
    let source;
    let frame = 0;
    try {
      context = new Audio();
      context.resume?.().catch(() => {});
      source = context.createMediaStreamSource(stream);
    } catch {
      return undefined;
    }
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const paint = node.getContext("2d");
    const levels = [];
    let since = performance.now();
    let loud = 0;
    const step = (now) => {
      const scale = window.devicePixelRatio || 1;
      const w = node.clientWidth, h = node.clientHeight;
      if (node.width !== Math.round(w * scale)) (node.width = Math.round(w * scale)), (node.height = Math.round(h * scale));
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      loud = Math.max(loud, Math.min(1, Math.sqrt(sum / data.length) * 4.2));
      while (now - since >= EVERY) {
        levels.push(loud);
        if (levels.length > 200) levels.shift();
        loud = 0;
        since += EVERY;
      }
      const slide = ((now - since) / EVERY) * (BAR + GAP);
      paint.setTransform(scale, 0, 0, scale, 0, 0);
      paint.clearRect(0, 0, w, h);
      paint.fillStyle = getComputedStyle(node).color;
      for (let i = 0; i < levels.length; i += 1) {
        const x = w - slide - (levels.length - i) * (BAR + GAP);
        if (x < -BAR) continue;
        const tall = Math.max(BAR, levels[i] * h * 0.92);
        paint.globalAlpha = Math.min(1, Math.max(0, x / 36));
        paint.beginPath();
        paint.roundRect(x, (h - tall) / 2, BAR, tall, BAR / 2);
        paint.fill();
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      context.close().catch(() => {});
    };
  }, [stream]);
  return <canvas ref={canvas} className="rec__wave" aria-hidden="true" />;
}

export default function Recorder({ recording, elapsed, leaving = false }) {
  return (
    <span className="rec" data-leaving={leaving || undefined} role="status" aria-label={leaving ? undefined : "recording"}>
      <span className="rec__dot" aria-hidden="true">
        <i />
      </span>
      <span className="rec__time" aria-hidden="true">
        {clock(elapsed)}
      </span>
      <LiveWave stream={recording?.stream} />
    </span>
  );
}
