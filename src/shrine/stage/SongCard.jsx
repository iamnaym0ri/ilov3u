// The song card (lists/71 section 4; refs v7): full width, white (a card that holds an object), the
// cover art from the song's provider (its own picture, with the provider's link kept on the song) or
// a vinyl record when there's none, the little equaliser bars while it plays (resting when paused,
// still with Reduce Motion), "playing for {name}", the title and artist, and play or pause.
import { useMusic } from "../../shared/music/MusicRoom.jsx";
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { EqBars, Plus, Vinyl } from "./art.jsx";

/** Where the song came from, said the way its provider asks (the link back goes with the card). */
export function providerOf(url = "") {
  if (/spotify\.com/.test(url)) return "Spotify";
  if (/music\.apple\.com/.test(url)) return "Apple Music";
  if (/youtu\.?be/.test(url)) return "YouTube";
  if (/soundcloud\.com/.test(url)) return "SoundCloud";
  return null;
}

export function SongCard({ songs, name, designer, onAdd }) {
  const music = useMusic();
  const song = songs?.[0];
  if (!song)
    return designer ? (
      <button type="button" className="shrine-song shrine-song--empty" onClick={onAdd}>
        <Vinyl />
        <span>{`pick a song for ${name}`}</span>
        <Plus />
      </button>
    ) : null;
  const playing = Boolean(music?.playing && music?.song?.url === song.url);
  const provider = providerOf(song.url);
  return (
    <section className="shrine-song" id="shrine-song" aria-label={`A song for ${name}`} data-playing={playing || undefined}>
      <span className="shrine-song__cover">{song.cover ? <SongArtwork song={song} /> : <Vinyl />}</span>
      <span className="shrine-song__words">
        <span className="shrine-song__for">
          <EqBars playing={playing} />
          {playing ? `playing for ${name}` : `a song for ${name}`}
        </span>
        <strong>{song.title ?? "a song"}</strong>
        {(song.artist || provider) && (
          <small>
            {song.artist}
            {song.artist && provider ? " · " : ""}
            {provider && (
              <a href={song.url} target="_blank" rel="noreferrer">
                {provider}
              </a>
            )}
          </small>
        )}
      </span>
      <button type="button" className="shrine-song__play" onClick={() => music?.toggle(song)} aria-label={playing ? `Pause ${song.title ?? "the song"}` : `Play ${song.title ?? "the song"}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {playing ? <path d="M9 7v10M15 7v10" /> : <path d="M9 6.6v10.8l8.4-5.4Z" />}
        </svg>
      </button>
    </section>
  );
}
