// The shrine's song. Two things can sound here, never both:
//
// - its part, by itself (request 445 B1): what its designer chose, on a loop, faded in and out, from the moment the
//   shrine opens; quiet while muted (remembered on this phone), while another app plays, and once the shrine is left
//   or the app goes to the background. When it plays and why it doesn't is songPlayer.js; what plays is said in
//   lib/shrineAudio.js: the 30-second preview for everyone, the whole song from its chosen part only for an Apple
//   Music subscriber whose designer picked a part past the preview.
// - the whole song, by a tap (round 4), in the service this person listens in (shared/music/player.js).
//
// The card has one button for both: a pause while anything sounds, else on from where it was, else the best way there
// is. The first time ever, it asks how they listen.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { cleanClip, isMuted, loadPreview, onMuted, onSoundState, playAloud, playPart, renewSound, restSound, setMuted, soundRuns, wakeSound } from "../../lib/shrineAudio.js";
import { fullState, musicStatus, openSong, otherAudioPlaying, pauseFull, playFull, spotifyReady } from "../../lib/music.js";
import { hearAloud, player as whole, waysNow } from "../../shared/music/drivers.js";
import { askHow } from "../../shared/music/how.js";
import { useListens, useMember, wasAsked } from "../../shared/music/listen.js";
import { endTurn, takeTurn, turnTaken } from "../../shared/music/turns.js";
import { SERVICE_NAMES, appleIdOf, waysOf } from "../../shared/music/ways.js";
import { makeSongPlayer } from "./songPlayer.js";

const HERE = "shrine";
let quietly = false; // the mute is taken off for the whole song: the part mustn't start under it
let madeWay = false; // the part was quieted for the whole song, not by the listener: it's there again afterwards
const visibleNow = () => typeof document === "undefined" || !document.hidden;

const makePart = () => {
  const hears = new Set();
  const mine = () => takeTurn(HERE, () => part.set({ held: true }));
  const part = makeSongPlayer({
    sound: {
      aloud: (on) => playAloud(hears, on),
      wake: wakeSound,
      renew: renewSound,
      running: soundRuns,
      sleep: restSound,
      onState: (listener) => hears.add(listener),
      load: loadPreview,
      play(buffer, clip, { onLoop }) {
        mine();
        return playPart(buffer, { start: clip.start, length: clip.length, loop: true, onLoop });
      },
    },
    music: {
      status: musicStatus,
      play(song, start) {
        mine();
        return playFull({ ...song, start });
      },
      pause: pauseFull,
      state: fullState,
      // (A song of ours from the chat, still playing, is other music too.)
      others: async () => turnTaken(HERE) || otherAudioPlaying(),
    },
    clip: (clip, duration) => cleanClip(clip.whole ? { length: clip.length } : clip, { duration }) ?? { start: 0, length: 15 },
  });
  part.watch(() => !part.state().playing && endTurn(HERE));
  return { ...part, listen: () => onSoundState((running) => hears.forEach((listener) => listener(running))) };
};

/**
 * What the card needs for the shrine's newest song:
 *   `kind`      "loop" (its part can play by itself), "tube" (only YouTube plays it here), "link" (it only opens elsewhere)
 *   `playing`   it's heard; `muted`, remembered; `held`, paused by a tap, this visit
 *   `round`     the part playing and when this round of it began
 *   `trouble`   why it's quiet when it should play, or null (songPlayer.js, player.js `why`)
 *   `phase`     player.js, for the whole song; "part" while its part is what this card is about
 *   `ways`      how this person can hear it, best first; `way`: what sounds, or what a tap would bring
 *   `mark`      where the whole song is: `{ at, length, since }`; `film`: the way, while the little cinema is up
 *   `toggle(card)`, `all(card)` (the whole song), `other(way, card)` (that way, when YouTube can't), `fold()`, `how()` (ask again); `card`: the node it comes out of
 */
export function useShrineSong(song, { enabled = true } = {}) {
  const [part] = useState(makePart);
  const { playing, round, trouble } = useSyncExternalStore(part.watch, part.state, part.state);
  const held = useSyncExternalStore(part.watch, part.held, part.held);
  const muted = useSyncExternalStore(onMuted, isMuted, isMuted);
  const now = useSyncExternalStore(whole.watch, whole.state, whole.state);
  const listens = useListens();
  const member = useMember(listens === "apple" && enabled);
  const loops = Boolean(song && (song.preview || song.catalogId));
  const songKey = JSON.stringify(song ? [song.id, song.preview, song.catalogId, song.clip] : null);
  const wholeKey = JSON.stringify(song ? [song.id, song.url, song.links] : null);

  useEffect(() => {
    const stops = [
      part.listen(),
      // Unmuting is always a tap's doing. The whole song, if it was in hand, is what comes back.
      onMuted((on) => {
        const { place, phase } = whole.state();
        const inHand = place === HERE && ["loading", "playing", "paused", "tap"].includes(phase);
        if (on) {
          part.set({ muted: true });
          if (inHand) whole.pause();
        } else if (inHand && phase === "paused") {
          part.set({ muted: false, held: true });
          whole.resume();
        } else if (inHand || quietly) part.set({ muted: false, held: true });
        else part.unmute();
      }),
    ];
    const seen = () => {
      part.set({ shown: visibleNow() });
      // YouTube never plays on behind another app.
      if (!visibleNow() && whole.state().by === "youtube") whole.pause("away");
    };
    const touched = () => part.touched();
    document.addEventListener("visibilitychange", seen);
    document.addEventListener("pointerup", touched, true);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      document.removeEventListener("pointerup", touched, true);
      stops.forEach((stop) => stop());
      part.end();
      whole.leave(HERE);
    };
  }, [part]);
  useEffect(() => {
    part.set({ song: loops ? song : null, enabled, muted: isMuted(), shown: visibleNow() });
  }, [part, enabled, loops, songKey, wholeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Another song in front, or the editor over the page: the whole one goes with its card.
  useEffect(
    () => () => {
      whole.leave(HERE);
      if (madeWay) part.set({ enabled: false, held: false });
      madeWay = false;
    },
    [part, enabled, wholeKey],
  );

  const ways = useMemo(() => waysOf(song, { listens, member, spotify: spotifyReady(), broken: whole.broken() }), [song, listens, member, now.phase === "no"]); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = now.place === HERE && now.phase !== "idle";
  const actions = useMemo(() => {
    /** This way, or the best there is, for a tap. */
    const best = (card, by = null) => {
      const way = by ? waysNow(song).find((one) => one.by === by) : waysNow(song)[0];
      if (!way) return;
      if (way.by === "open") return void openSong(way.url);
      if (way.by === "part") {
        whole.leave(HERE);
        if (isMuted()) setMuted(false);
        else if (!part.state().playing) part.toggle();
        return;
      }
      quietly = true;
      hearAloud();
      quietly = false;
      madeWay ||= !part.held();
      part.set({ held: true });
      whole.hear(song, { place: HERE, from: card, by });
    };
    /** The first time ever: how do they listen? Whatever they answer, the song they asked for plays. */
    const askedFirst = async (card) => {
      if (!wasAsked()) await askHow();
      best(card);
    };
    return {
      all: (card) => askedFirst(card),
      toggle(card) {
        const { place, phase } = whole.state();
        if (place === HERE && (phase === "playing" || phase === "loading")) {
          madeWay = false; // (they want it quiet)
          return void whole.pause();
        }
        if (place === HERE && (phase === "paused" || phase === "tap")) {
          if (isMuted()) return void setMuted(false); // (which brings it back)
          return void whole.resume();
        }
        if (part.state().playing) return void part.toggle();
        return void askedFirst(card);
      },
      other: (way, card) => best(card, way.by),
      fold: () => whole.leave(HERE),
      how: () => void askHow(),
    };
  }, [part, song]);

  return useMemo(() => {
    const sounding = mine ? now.phase === "playing" : playing;
    // While only its part sounds: how to come by all of it. (Before they've been asked, that asks.)
    const best = ways[0];
    const couldBe = best?.whole || (!listens && !wasAsked() && appleIdOf(song));
    return {
      more: mine || !playing || muted || !couldBe ? null : best.by === "open" ? `open in ${SERVICE_NAMES[best.service] ?? "its app"}` : "hear it all",
      kind: !song ? null : loops ? "loop" : ways[0]?.by === "youtube" ? "tube" : "link",
      playing: sounding,
      muted,
      held: mine ? now.phase === "paused" : held,
      round: mine ? null : round,
      trouble: mine ? now.why : trouble,
      phase: mine ? now.phase : "part",
      ways,
      // (After a refusal: what the next tap brings.)
      way: mine && now.phase !== "no" ? now.way : playing ? (ways.find((way) => way.by === "part") ?? ways[0]) : (ways[0] ?? null),
      mark: mine ? now.mark : null,
      film: mine && now.by === "youtube" && now.phase !== "over" && now.way,
      ...actions,
    };
  }, [song, loops, ways, mine, now, playing, muted, held, round, trouble, listens, actions]);
}

/** The other shrine's song, opened ahead (its preview only), so that turning to it has no silence in the middle. */
export function useSongAhead(song, wanted) {
  const preview = wanted ? song?.preview : null;
  useEffect(() => {
    if (!preview) return undefined;
    const timer = setTimeout(() => loadPreview(preview).catch(() => {}), 1800);
    return () => clearTimeout(timer);
  }, [preview]);
}
