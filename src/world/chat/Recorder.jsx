// The field while it records (round 2): the same field, not something over it. The heart becomes a beating red dot, the hint
// becomes the time and the voice itself: lines that rise and fall as it's spoken, from the right (round 7: the newest one
// grows live, so it's plain to see that it hears).
import { useEffect, useRef } from "react";
import { clock } from "../../shared/voice.js";
import { loudness } from "./loudness.js";

const BAR = 3;
const GAP = 3;
const EVERY = 80; // ms per bar

/** Listens to `stream` only to see it: `read()` is how loud it is now. It's never played. */
export function listenTo(stream) {
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!stream || !Audio) return null;
  try {
    const context = new Audio();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    // iOS lets it sound only once the microphone is open, and stops it for a call: it's asked again until it runs.
    const wake = () => context.state !== "running" && context.state !== "closed" && context.resume?.().catch(() => {});
    wake();
    const again = setInterval(wake, 400);
    return {
      read: () => (analyser.getByteTimeDomainData(data), loudness(data)),
      close: () => (clearInterval(again), source.disconnect(), context.close().catch(() => {})),
    };
  } catch (error) {
    console.warn("[voice note] its lines", error?.name, error?.message);
    return null;
  }
}

function LiveWave({ stream }) {
  const canvas = useRef(null);
  useEffect(() => {
    const node = canvas.current;
    const paint = node?.getContext("2d");
    if (!paint) return undefined;
    const ear = listenTo(stream);
    const colour = getComputedStyle(node).color;
    const levels = [];
    let frame = 0;
    let since = performance.now();
    let height = 0; // the newest line, as tall as it is right now
    let loud = 0; // the loudest it's been in this line's time
    const line = (x, h, level) => {
      const tall = Math.max(BAR, level * h);
      paint.globalAlpha = Math.min(1, Math.max(0, x / 40)) * (level > 0.06 ? 1 : 0.45);
      paint.beginPath();
      paint.roundRect(x, (h - tall) / 2, BAR, tall, BAR / 2);
      paint.fill();
    };
    const step = (now) => {
      const scale = window.devicePixelRatio || 1;
      const w = node.clientWidth, h = node.clientHeight;
      const [wide, high] = [Math.round(w * scale), Math.round(h * scale)];
      if (node.width !== wide || node.height !== high) (node.width = wide), (node.height = high);
      const heard = ear?.read() ?? 0;
      height += (heard - height) * (heard > height ? 0.55 : 0.16);
      loud = Math.max(loud, height);
      if (now - since > 2000) since = now - EVERY; // it was away for a while
      while (now - since >= EVERY) {
        levels.push(loud);
        if (levels.length > 160) levels.shift();
        loud = height;
        since += EVERY;
      }
      const slide = ((now - since) / EVERY) * (BAR + GAP);
      paint.setTransform(scale, 0, 0, scale, 0, 0);
      paint.clearRect(0, 0, w, h);
      paint.fillStyle = colour;
      const edge = w - BAR;
      line(edge, h, height);
      // The room before anything is said: small dots, so there's a line to speak into.
      for (let i = 1; edge - slide - i * (BAR + GAP) > -BAR; i += 1) line(edge - slide - (i - 1) * (BAR + GAP) - (BAR + GAP), h, levels[levels.length - i] ?? 0);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      ear?.close();
    };
  }, [stream]);
  return <canvas ref={canvas} className="rec__wave" aria-hidden="true" />;
}

/** `recording`: { mic, … } once the microphone is open; null while it opens (it's asked for) and while it folds away. */
export default function Recorder({ recording, elapsed, leaving = false }) {
  // (Its lines stay as they were while it folds away.)
  const stream = useRef(null);
  if (recording) stream.current = recording.mic.stream;
  return (
    <span className="rec" data-leaving={leaving || undefined} data-opening={(!recording && !leaving) || undefined} role="status" aria-label={leaving ? undefined : recording ? "recording" : "opening the microphone"}>
      <span className="rec__dot" aria-hidden="true">
        <i />
      </span>
      <span className="rec__time" aria-hidden="true">
        {clock(elapsed)}
      </span>
      <LiveWave stream={stream.current} />
    </span>
  );
}
