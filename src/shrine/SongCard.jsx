import { MusicObject } from "../shared/music/MusicRoom.jsx";
import { parseSongUrl } from "../../shared/songLinks.js";
import "./SongCard.css";

// The source app drew each service's logo here. simple-icons' trademark terms are only met where an
// icon links to the user's own profile, and this links to a song, so it names the service instead.
// It plays through the shared music player (phase 5b): a preview, the whole song for an Apple Music
// subscriber, or the song's own app. The old embedded players are gone.
const PROVIDERS = {
  apple: { label: "Apple Music" },
  youtube: { label: "YouTube" },
  spotify: { label: "Spotify" },
  soundcloud: { label: "SoundCloud" },
  niconico: { label: "niconico" },
};

export default function SongCard({ song }) {
  if (!song) return null;
  const provider = PROVIDERS[song.provider ?? parseSongUrl(song.url ?? "").provider];

  return (
    <section className="songcard" aria-labelledby="songcard-title">
      <div className="songcard__head">
        <span className="songcard__disc" aria-hidden="true" />
        <div className="songcard__meta">
          <span className="sr-only">On repeat: </span>
          <h2 id="songcard-title" className="songcard__title">
            {song.title ?? "A favourite song"}
          </h2>
          {song.artist && <p className="songcard__artist">{song.artist}</p>}
        </div>
        {provider && (
          <a className="songcard__source" href={song.url} target="_blank" rel="noreferrer" aria-label={`Open on ${provider.label}`}>
            <span aria-hidden="true">{provider.label} ↗</span>
          </a>
        )}
      </div>
      <MusicObject song={song} compact label="ON REPEAT ♫" />
    </section>
  );
}
