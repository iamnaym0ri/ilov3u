// Voice notes, one engine for the chat and the memories (round 2): one plays at a time in the whole app,
// the wave follows the sound smoothly, a finger on it scrubs, and the speed is remembered.
import { playAloud } from "../lib/shrineAudio.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMediaUrl } from "../lib/chatMedia.js";
import { haptic } from "../lib/native.js";

const PLAYING = "ilov3u:voice";
export const RATES = [1, 1.5, 2];
let lastRate = 1;

export const clock = (seconds) => `${Math.floor((seconds || 0) / 60)}:${String(Math.floor((seconds || 0) % 60)).padStart(2, "0")}`;

/** `n` bars from a voice note's peaks (0 to 1), or a calm made-up wave when it has none. */
export function barsOf(media, n) {
  const peaks = media?.peaks?.length ? media.peaks : Array.from({ length: 32 }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7)));
  return Array.from({ length: n }, (_, i) => {
    const from = Math.floor((i / n) * peaks.length), to = Math.max(from + 1, Math.floor(((i + 1) / n) * peaks.length));
    return Math.min(1, Math.max(0.1, Math.max(...peaks.slice(from, to))));
  });
}

/**
 * `wave`: a ref for the wave's element, which gets `--p` (0 to 1) as it plays, without a redraw.
 * `onEnd()`: it played to its end. Returns { ready, playing, started, at, rate, toggle, scrub, faster }.
 */
export function useVoice(media, { onEnd } = {}) {
  const src = useMediaUrl(media);
  const wave = useRef(null);
  const audio = useRef(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [rate, setRate] = useState(lastRate);
  const length = () => (Number.isFinite(audio.current?.duration) && audio.current.duration > 0 ? audio.current.duration : media?.duration || 1);
  const draw = useCallback(() => {
    const p = audio.current ? Math.min(1, audio.current.currentTime / length()) : 0;
    wave.current?.style.setProperty("--p", p.toFixed(4));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    const step = () => {
      draw();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, draw]);
  useEffect(() => {
    const others = (event) => event.detail !== audio.current && audio.current?.pause();
    window.addEventListener(PLAYING, others);
    return () => {
      window.removeEventListener(PLAYING, others);
      audio.current?.pause();
    };
  }, []);

  const make = () => {
    if (audio.current || !src) return audio.current;
    const element = new Audio(src);
    element.preload = "auto";
    // Somebody pressed play: it's heard with the switch on silent too, like a voice note anywhere else.
    element.addEventListener("play", () => (playAloud(element, true), setPlaying(true)));
    element.addEventListener("pause", () => (playAloud(element, false), setPlaying(false)));
    element.addEventListener("timeupdate", () => setAt(element.currentTime));
    element.addEventListener("ended", () => {
      element.currentTime = 0;
      setAt(0);
      draw();
      end.current?.();
    });
    audio.current = element;
    return element;
  };
  const play = () => {
    const element = make();
    if (!element) return;
    window.dispatchEvent(new CustomEvent(PLAYING, { detail: element }));
    lastRate = rate;
    element.playbackRate = rate;
    playAloud(element, true);
    element.play().catch(() => (playAloud(element, false), setPlaying(false)));
  };
  const toggle = (event) => {
    event?.stopPropagation();
    haptic("light");
    if (playing) audio.current.pause();
    else play();
  };
  const faster = (event) => {
    event?.stopPropagation();
    haptic("light");
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    lastRate = next;
    setRate(next);
    if (audio.current) audio.current.playbackRate = next;
  };
  /** Handlers for the wave: a tap or a drag along it moves to that moment. */
  const seek = (event) => {
    const box = wave.current?.getBoundingClientRect();
    if (!box?.width || !make()) return;
    const p = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    audio.current.currentTime = p * length();
    setAt(audio.current.currentTime);
    wave.current.style.setProperty("--p", p.toFixed(4));
  };
  const scrub = {
    onPointerDown: (event) => {
      event.stopPropagation();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      event.currentTarget.dataset.held = "";
      seek(event);
    },
    onPointerMove: (event) => event.currentTarget.dataset.held !== undefined && seek(event),
    onPointerUp: (event) => {
      if (event.currentTarget.dataset.held === undefined) return;
      delete event.currentTarget.dataset.held;
      if (!playing) play();
    },
    onPointerCancel: (event) => delete event.currentTarget.dataset.held,
    onClick: (event) => event.stopPropagation(),
  };
  return { ready: Boolean(src), playing, started: playing || at > 0, at, rate, wave, toggle, faster, scrub };
}
