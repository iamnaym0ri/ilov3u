// A song in the chat (phase 5a; MIGRATION-MAP §5): the message holds the link only. This phone
// fetches its title, artist and cover from the music service (lib/songCard.js). It plays through the
// app's one music player (phase 5b, shared/music/MusicRoom.jsx): the whole song for an Apple Music
// subscriber, else its 30-second preview; every card opens the song in its own app too.
import { useSongPreview } from "../../lib/songCard.js";
import { useMusic } from "../../shared/music/MusicRoom.jsx";
import { ChatIcon } from "./parts.jsx";

export function SongCard({ media }) {
  const link = media?.url ?? null;
  const preview = useSongPreview(link).data;
  const music = useMusic();
  if (!link) return null;
  const song = { url: link, title: preview?.title ?? null, artist: preview?.artist ?? null, cover: preview?.cover ?? null, preview: preview?.preview ?? null };
  const playing = Boolean(music?.playing && music.song?.url === link);
  const full = playing && music.mode === "full";
  const canPlay = Boolean(preview?.preview || preview?.provider === "apple");
  const toggle = (event) => {
    event.stopPropagation();
    music?.toggle(song);
  };
  const open = (event) => {
    event.stopPropagation();
    window.open(preview?.url ?? link, "_blank", "noopener");
  };
  return (
    <div className="bubble bubble--song song-card">
      <span className="song-card__cover" aria-hidden="true">
        {preview?.cover ? <img src={preview.cover} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span>♫</span>}
      </span>
      <span className="song-card__words">
        <strong>{preview?.title ?? "a song"}</strong>
        <small>{[preview?.artist, preview?.providerName].filter(Boolean).join(" · ") || "tap to listen"}</small>
      </span>
      <span className="song-card__actions">
        {canPlay && (
          <button type="button" onClick={toggle} aria-label={playing ? (full ? "Pause the song" : "Pause the preview") : "Play a preview"}>
            <ChatIcon name={playing ? "pause" : "play"} size={18} stroke={2.2} />
          </button>
        )}
        <button type="button" onClick={open} aria-label={`Open in ${preview?.providerName || "its app"}`}>
          ↗
        </button>
      </span>
    </div>
  );
}
