// Which part of the song plays on the shrine (request 445 B1), like choosing a story's music: the song's
// waveform, a box dragged along it, how long (15, 30, 45 or 60 s) and a play button to hear it.
// Inside Apple's 30-second preview for everyone (its real waveform, lib/shrineAudio.js); a subscriber
// can turn on "the whole song", a plain timeline as long as the song (MusicKit plays it; there is no
// waveform for it, Apple doesn't hand the whole file to an app).
import { useEffect, useRef, useState } from "react";
import { CLIP_LENGTHS, PREVIEW_SECONDS, cleanClip, loadPreview, peaksOf, playPart } from "../../lib/shrineAudio.js";
import { pauseFull, playFull } from "../../lib/music.js";

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ClipChooser({ song, clip, onClip, subscriber = false }) {
  const [peaks, setPeaks] = useState(null);
  const [buffer, setBuffer] = useState(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const player = useRef(null);
  const track = useRef(null);
  const drag = useRef(null);
  const duration = song?.duration ? Math.floor(song.duration) : 0;
  const canWhole = Boolean(subscriber && song?.catalogId && duration > PREVIEW_SECONDS);
  const whole = Boolean(clip?.whole && canWhole);
  const span = whole ? duration : Math.min(PREVIEW_SECONDS, buffer ? Math.floor(buffer.duration) : PREVIEW_SECONDS);
  const now = cleanClip(clip ?? { start: 0, length: 15 }, { duration: span }) ?? { start: 0, length: 15 };

  useEffect(() => {
    let live = true;
    setPeaks(null);
    setFailed(false);
    if (!song?.preview) return undefined;
    loadPreview(song.preview)
      .then((decoded) => {
        if (!live) return;
        setBuffer(decoded);
        setPeaks(peaksOf(decoded, 72));
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [song?.preview]);
  const stop = () => {
    player.current?.stop();
    player.current = null;
    if (whole) pauseFull();
    setPlaying(false);
  };
  useEffect(() => stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (next) => {
    stop();
    onClip(cleanClip({ ...now, ...next, ...(whole ? { whole: true } : {}) }, { duration: span }));
  };
  const hear = async () => {
    if (playing) return stop();
    if (whole) {
      const started = await playFull({ ...song, start: now.start });
      if (started) {
        setPlaying(true);
        player.current = { stop: () => pauseFull() };
        setTimeout(() => player.current && stop(), now.length * 1000);
      }
      return;
    }
    if (!buffer) return;
    setPlaying(true);
    player.current = playPart(buffer, { start: now.start, length: now.length, loop: false, onEnd: () => setPlaying(false) });
  };
  const onDown = (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const box = track.current.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * span;
    // On the box: it moves with the finger; beside it: the box jumps there first.
    const inside = at >= now.start && at <= now.start + now.length;
    drag.current = { x: event.clientX, from: inside ? now.start : Math.max(0, at - now.length / 2), width: box.width };
    if (!inside) set({ start: drag.current.from });
  };
  const onMove = (event) => {
    if (!drag.current) return;
    const moved = ((event.clientX - drag.current.x) / drag.current.width) * span;
    set({ start: drag.current.from + moved });
  };
  const onUp = () => (drag.current = null);

  if (!song?.preview && !canWhole)
    return <p className="clip-chooser__none">this song has no preview to play here, so it keeps a “listen” button instead.</p>;
  const left = (now.start / span) * 100;
  const width = (now.length / span) * 100;
  return (
    <div className="clip-chooser" data-whole={whole || undefined}>
      <div className="clip-chooser__head">
        <button type="button" className="clip-chooser__play" onClick={hear} aria-label={playing ? "stop" : "hear this part"} disabled={!whole && !buffer}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {playing ? <path d="M8 7v10M16 7v10" /> : <path d="M9 6.6v10.8l8.4-5.4Z" />}
          </svg>
        </button>
        <span className="clip-chooser__time">
          {clock(now.start)} – {clock(now.start + now.length)}
        </span>
        <div className="clip-chooser__lengths" role="radiogroup" aria-label="how long">
          {CLIP_LENGTHS.map((length) => (
            <button key={length} type="button" role="radio" aria-checked={now.length === length} disabled={length > span} onClick={() => set({ length })}>
              {length}s
            </button>
          ))}
        </div>
      </div>
      <div
        ref={track}
        className="clip-chooser__track"
        role="slider"
        aria-label="which part plays"
        aria-valuemin={0}
        aria-valuemax={span}
        aria-valuenow={now.start}
        aria-valuetext={`from ${clock(now.start)} to ${clock(now.start + now.length)}`}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            set({ start: now.start + (event.key === "ArrowRight" ? 1 : -1) });
          }
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="clip-chooser__wave" aria-hidden="true">
          {(whole || !peaks ? Array.from({ length: 72 }, () => (failed || whole ? 0.18 : 0.08)) : peaks).map((h, i) => (
            <i key={i} style={{ "--h": h, "--lit": (i / 72) * 100 >= left && (i / 72) * 100 <= left + width ? 1 : 0 }} />
          ))}
        </div>
        <span className="clip-chooser__box" style={{ left: `${left}%`, width: `${width}%` }} aria-hidden="true" />
      </div>
      <p className="clip-chooser__note">
        {whole
          ? "from the whole song: Apple Music subscribers hear this part; everyone else hears the preview."
          : failed
            ? "the preview didn’t load, so it plays from the start."
            : "inside Apple’s 30-second preview, so everyone hears it."}
      </p>
      {canWhole && (
        <label className="clip-chooser__whole">
          <input type="checkbox" checked={whole} onChange={(event) => (stop(), onClip(cleanClip({ start: 0, length: now.length, ...(event.target.checked ? { whole: true } : {}) }, { duration: event.target.checked ? duration : PREVIEW_SECONDS })))} />
          <span>choose from the whole song</span>
        </label>
      )}
    </div>
  );
}
