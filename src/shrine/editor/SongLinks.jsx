// "so mochi hears the whole song too" (round 4): the same song in the other services, for someone without Apple Music.
// A place for a YouTube link and one for a Spotify link. "find it" opens their own search for this title and artist;
// back here one tap pastes what was copied, and its title and picture ask "is this it?". It's all optional, it's never
// asked for a partner who listens on Apple Music, and what's wrong is said in the place itself.
import { useEffect, useRef, useState } from "react";
import { DrivePic, RadioPic } from "../../shared/music/HowSheet.jsx";
import { SERVICE_NAMES, linksFor, tubeLink } from "../../shared/music/ways.js";
import { useSongPreview } from "../../lib/songCard.js";
import { openSong } from "../../lib/music.js";
import { haptic } from "../../lib/native.js";
import { parseSongUrl, startIn } from "../../../shared/songLinks.js";
import { Icon, doneTyping } from "./parts.jsx";
import { clock } from "./songs.js";

const PIC = { youtube: DrivePic, spotify: RadioPic };
const TERMS = "https://www.youtube.com/t/terms";
/** Their own search for this song (the app, where it's installed). */
const search = {
  youtube: (words) => `https://www.youtube.com/results?search_query=${encodeURIComponent(words)}`,
  spotify: (words) => `https://open.spotify.com/search/${encodeURIComponent(words)}`,
};
const wordsOf = (song) => [song?.title, song?.artist].filter(Boolean).join(" ");
const HOLD_MS = 420;

/** A pasted link as it's kept for `service`, or what's wrong with it. */
function read(service, text) {
  const link = /https?:\/\/\S+/.exec(String(text ?? ""))?.[0];
  if (!link) return { wrong: "no link was copied. there: share, then copy link" };
  const parsed = parseSongUrl(link);
  if (parsed.provider !== service) return { wrong: `that isn’t a ${SERVICE_NAMES[service]} link` };
  if (service === "spotify" && !parsed.embedId.startsWith("track/")) return { wrong: "that’s a whole list. open the song itself, then share it" };
  return { link: service === "youtube" ? tubeLink(parsed.embedId, startIn(link) ?? 0) : parsed.url };
}

const plain = (link) => (link ? parseSongUrl(link).url : null);

/** − and + around a time; held down, they run. */
function Nudge({ at, onAt }) {
  const timer = useRef(0);
  const now = useRef(at);
  now.current = at;
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const by = (n) => {
    const next = Math.max(0, now.current + n);
    if (next === now.current) return;
    haptic("selection");
    now.current = next;
    onAt(next);
  };
  const down = (n) => () => {
    by(n);
    const again = (wait) => (timer.current = setTimeout(() => (by(n * 2), again(90)), wait));
    stop();
    again(HOLD_MS);
  };
  const button = (n, label, path) => (
    <button type="button" aria-label={label} onPointerDown={down(n)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop} onKeyDown={(event) => event.key === "Enter" && by(n)} disabled={n < 0 && at <= 0}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={path} />
      </svg>
    </button>
  );
  return (
    <span className="song-link__nudge">
      starts at
      {button(-1, "a second sooner", "M7 12h10")}
      <b aria-live="polite">{clock(at)}</b>
      {button(1, "a second later", "M12 7v10M7 12h10")}
    </span>
  );
}

/** One service's place: empty, asking about what was pasted, or holding its link. `at`: where it starts by itself. */
function Slot({ service, song, name, link, own, at, lead, onLink }) {
  const [asked, setAsked] = useState(null); // the link that was pasted, until they say it's the one
  const [wrong, setWrong] = useState(null);
  const [away, setAway] = useState(false); // they went to look for it
  const [byHand, setByHand] = useState(false);
  const field = useRef(null);
  // (Looked up without its start: a nudge is still the same video.)
  const about = useSongPreview(plain(asked ?? link));
  const Pic = PIC[service];
  const label = SERVICE_NAMES[service];
  useEffect(() => {
    if (byHand) field.current?.focus();
  }, [byHand]);

  const take = (text) => {
    const found = read(service, text);
    if (found.wrong) return void (haptic("warning"), setWrong(found.wrong));
    haptic("light");
    doneTyping();
    setWrong(null);
    setByHand(false);
    setAsked(found.link);
  };
  const find = () => {
    setAway(true);
    setWrong(null);
    openSong(search[service](wordsOf(song)));
  };
  const paste = async () => {
    // (Not given, or an older iPhone: a field to put it in by hand.)
    const text = await navigator.clipboard?.readText?.().catch(() => null);
    if (text == null) setByHand(true);
    else take(text);
  };
  const yes = () => {
    haptic("success");
    onLink(asked);
    setAsked(null);
    setAway(false);
  };

  const shown = asked ?? link;
  const { title = null, artist = null, cover = null } = about.data ?? {};
  const picture = (
    <span className="song-link__cover" data-wide={service === "youtube" || undefined}>
      {about.isPending ? <i className="song-link__wait" /> : cover ? <img src={cover} alt="" referrerPolicy="no-referrer" /> : <Pic />}
    </span>
  );
  const start = service === "youtube" && link ? (startIn(link) ?? at) : 0;
  return (
    <li className="song-link" data-state={asked ? "asked" : link ? "kept" : "empty"} data-lead={lead || undefined}>
      {!shown && (
        <div className="song-link__row" key="empty">
          <Pic />
          <span className="song-link__words">
            <strong>
              <i className="song-mark" data-service={service} aria-hidden="true" />
              {label}
            </strong>
            <small role={wrong ? "status" : undefined} data-wrong={wrong ? "" : undefined}>
              {wrong ?? (away ? "found it? share, then copy link" : service === "youtube" ? "with its picture" : "in their own app")}
            </small>
          </span>
          {/* The one that comes next is the full one; the other stays beside it, small. */}
          {away ? (
            <>
              <button type="button" className="song-link__small" onClick={find} aria-label={`Look on ${label} again`}>
                <Icon name="look" />
              </button>
              <button type="button" className="tool-button" data-main onClick={paste}>
                paste it
              </button>
            </>
          ) : (
            <>
              <button type="button" className="song-link__small" onClick={paste} aria-label={`Paste a ${label} link`}>
                <svg className="studio-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M9 5.6H7.4a1.8 1.8 0 0 0-1.8 1.8v10.8c0 1 .8 1.8 1.8 1.8h9.2c1 0 1.8-.8 1.8-1.8V7.4c0-1-.8-1.8-1.8-1.8H15" />
                  <path d="M9.4 4h5.2v3.4H9.4zM9 11.6h6M9 15h4" />
                </svg>
              </button>
              <button type="button" className="tool-button" data-main={lead || undefined} onClick={find} aria-label={`Find it on ${label}`}>
                find it
              </button>
            </>
          )}
        </div>
      )}
      {!shown && byHand && (
        <div className="song-link__field" data-typed>
          <input ref={field} type="url" inputMode="url" placeholder={`the ${label} link`} aria-label={`the ${label} link`} autoComplete="off" autoCorrect="off" spellCheck={false} onChange={(event) => event.target.value.trim() && take(event.target.value)} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
        </div>
      )}
      {asked && (
        <div className="song-link__ask" key={asked} role="group" aria-label="is this it?">
          {picture}
          <span className="song-link__words">
            <em>is this it?</em>
            <strong>{about.isPending ? "looking…" : (title ?? "we can’t see its name just now")}</strong>
            {artist && <small>{artist}</small>}
          </span>
          <span className="song-link__do">
            <button type="button" className="tool-button" data-main onClick={yes}>
              yes, that’s it
            </button>
            <button type="button" className="tool-button" onClick={() => (haptic("light"), setAsked(null))}>
              no
            </button>
          </span>
        </div>
      )}
      {!asked && link && (
        <div className="song-link__row" key="kept">
          {picture}
          <span className="song-link__words">
            <strong>{title ?? label}</strong>
            {service === "youtube" ? <Nudge at={start} onAt={(next) => onLink(tubeLink(parseSongUrl(link).embedId, next))} /> : <small>{`opens for ${name} in Spotify`}</small>}
          </span>
          {own && (
            <button type="button" className="song-link__small" onClick={() => (haptic("light"), onLink(null))} aria-label={`Take the ${label} link out`}>
              <Icon name="cross" />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * `listens`: the partner's service ("spotify", "youtube"), or null while their phone hasn't said. `onLinks(next)`:
 * the song's own links from now on, or null for none. `onClose()`: on to its part.
 */
export default function SongLinks({ name, song, listens, onLinks, onClose }) {
  const links = linksFor(song);
  const has = Boolean(links.youtube || links.spotify);
  const at = song?.clip?.whole ? song.clip.start : 0;
  const order = listens === "spotify" ? ["spotify", "youtube"] : ["youtube", "spotify"];
  const put = (service) => (link) => {
    const next = { ...(song.links ?? {}) };
    if (link) next[service] = link;
    else delete next[service];
    onLinks(Object.keys(next).length ? next : null);
  };
  return (
    <>
      <div className="song-links__top">
        <div>
          <strong>{`so ${name} hears the whole song`}</strong>
          <small>{listens ? `${name} listens on ${SERVICE_NAMES[listens]}. without its link, 30 seconds play` : "not everyone has Apple Music. with a link it plays without"}</small>
        </div>
        <button type="button" className="tool-button" data-main={has || undefined} onClick={() => (doneTyping(), haptic("light"), onClose())}>
          {has ? "done" : "not now"}
        </button>
      </div>
      <ul className="song-links">
        {order.map((service, i) => (
          <Slot key={`${song.id}:${song.url}:${service}`} service={service} song={song} name={name} link={links[service] ?? null} own={Boolean(song.links?.[service])} at={at} lead={i === 0 && !links[service]} onLink={put(service)} />
        ))}
      </ul>
      <p className="tool-help">
        playing it tells YouTube, as on their own site.{" "}
        <a href={TERMS} target="_blank" rel="noreferrer">
          their terms
        </a>
      </p>
    </>
  );
}

/** In the song's tools: whether the partner hears all of it, and the way to its links. */
export function LinksRow({ name, song, listens, onOpen }) {
  const links = linksFor(song);
  const [mine, other] = listens === "spotify" ? ["spotify", "youtube"] : ["youtube", "spotify"];
  const on = links[mine] ? mine : links[other] ? other : null;
  const Pic = PIC[on ?? mine];
  return (
    <button type="button" className="song-for" onClick={() => (haptic("light"), onOpen())}>
      <Pic />
      <span>
        <strong>{on ? `${name} hears it all` : `let ${name} hear it all`}</strong>
        <small>{on ? (on === "youtube" ? "the whole song, on YouTube" : "the whole song, in their Spotify") : listens ? `${name} listens on ${SERVICE_NAMES[listens]}` : "with a YouTube or Spotify link"}</small>
      </span>
      <Icon name={on ? "tick" : "next"} />
    </button>
  );
}
