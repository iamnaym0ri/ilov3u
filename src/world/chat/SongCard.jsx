// A song in the chat (phase 5a; MIGRATION-MAP §5): the message holds the link only. This phone
// fetches its title, artist and cover from the music service (lib/songCard.js). It plays through the
// app's one music player (shared/music/MusicRoom.jsx) in the service this person listens in (round 4):
// the whole song where that can be, else Apple's 30 seconds; YouTube comes out of the bubble on a card
// of its own. Every card opens the song in its own app too.
import { useMemo, useRef } from "react";
import { useSongPreview } from "../../lib/songCard.js";
import { useMusic, useWays } from "../../shared/music/MusicRoom.jsx";
import { muchOf } from "../../shared/music/ways.js";
import { WHY } from "../../shrine/stage/SongCard.jsx";
import { ChatIcon } from "./parts.jsx";

export function SongCard({ media }) {
  const link = media?.url ?? null;
  const preview = useSongPreview(link).data;
  const music = useMusic();
  const card = useRef(null);
  const song = useMemo(() => (link ? { url: link, title: preview?.title ?? null, artist: preview?.artist ?? null, cover: preview?.cover ?? null, preview: preview?.preview ?? null } : null), [link, preview]);
  const ways = useWays(song);
  if (!song) return null;
  const place = `chat:${link}`;
  const mine = music?.place === place && music.song?.url === link;
  const phase = mine ? music.phase : "idle";
  const on = phase === "playing" || phase === "loading";
  const way = ways[0];
  const canPlay = Boolean(way && way.by !== "open");
  // While it plays: how much of it. (The line under its title is short: where it's from is said the rest of the time.)
  const said = on ? muchOf(ways.find((one) => one.by === music.by) ?? way, song) : phase === "no" || (phase === "paused" && music.why) ? (WHY[music.why] ?? null) : null;
  const toggle = (event) => {
    event.stopPropagation();
    music?.toggle(song, { place, from: card.current });
  };
  const open = (event) => {
    event.stopPropagation();
    window.open(preview?.url ?? link, "_blank", "noopener");
  };
  return (
    <div ref={card} className="bubble bubble--song song-card" data-phase={phase}>
      <span className="song-card__cover" aria-hidden="true">
        {preview?.cover ? <img src={preview.cover} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>♫</span>}
      </span>
      <span className="song-card__words">
        <strong>{preview?.title ?? "a song"}</strong>
        <small aria-live="polite">{said ?? ([preview?.artist, preview?.providerName].filter(Boolean).join(" · ") || "tap to listen")}</small>
      </span>
      <span className="song-card__actions">
        {canPlay && (
          <button type="button" onClick={toggle} data-loading={phase === "loading" || undefined} aria-label={on ? "Pause the song" : way.whole ? "Play the whole song" : "Play 30 seconds"}>
            <ChatIcon name={on ? "pause" : "play"} size={18} stroke={2.2} />
          </button>
        )}
        <button type="button" onClick={open} aria-label={`Open in ${preview?.providerName || "its app"}`}>
          ↗
        </button>
      </span>
    </div>
  );
}
