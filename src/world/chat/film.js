// Our own small film player (round 7), for the page's own full-screen viewer (viewerPage.js): the film's picture with one
// play button; once it runs the button is at the foot, beside a thin line to move along with the times, and the sound at
// the other end. At its end it's back at its picture. No controls of the phone's own. One that can't be opened says so,
// with a way to try again. (Round 13: the app plays its films itself, ios/App/App/ViewerFilm.swift, and none of this; it's
// what browsers use, and looks the same.)
//
// The rules an iPhone has for films, all kept here: `playsinline`; `play()` is called inside the tap itself (`ready()` for
// the one that's being opened, whose place on the page isn't there yet); the sound is asked for as for a voice note, so
// it's heard with the switch on silent. A sealed film is played from its bytes: from the app's own address an iPhone often
// waits for it for ever (measured 29 Dec: no data, no error), while the same address read whole is there at once. If the bytes
// can't be had, the address is tried after all.
import { mediaBlob } from "../../lib/chatMedia.js";
import { playAloud } from "../../lib/shrineAudio.js";
import { haptic } from "../../lib/native.js";
import { clock } from "./viewerRules.js";
import { icon } from "./viewerIcons.js";

/** Whoever plays says so, and everybody else stops (shared/voice.js). */
const PLAYING = "ilov3u:voice";
const SLOW_MS = 25_000; // nothing at all from a film for so long: it says it can't, and offers to try again
let quietly = false; // the sound was switched off: the next film in this viewer keeps it so

const GO = `<button type="button" class="mm-player__go"><svg class="mm-player__ring" viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="43"/></svg><svg class="mm-player__sign" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" fill="currentColor"/></svg></button>`;
const SORRY = `<div class="mm-player__sorry" role="alert"><b>this video won’t open just now</b><span>it’s still kept, nothing is lost</span><button type="button">try again</button></div>`;

/**
 * One film. `slide`: { src, poster, item?, duration? }. Returns { node, ready, play, pause, toggle, seek, at, length, state, destroy }.
 * `state()`: "rest" (at its picture), "wait" (on its way), "play", "pause" or "sorry"; `onChange(film)` after each change.
 */
export function makeFilm(slide, { onChange = () => {} } = {}) {
  const node = document.createElement("div");
  node.className = "mm-player";
  const video = document.createElement("video");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("disablepictureinpicture", "");
  video.setAttribute("disableremoteplayback", "");
  video.preload = "auto";
  video.playsInline = true;
  video.muted = quietly;
  node.append(video);
  if (slide.poster) node.append(Object.assign(new Image(), { className: "mm-player__poster", src: slide.poster, alt: "", draggable: false }));
  node.insertAdjacentHTML("beforeend", GO);
  const button = node.querySelector("button");
  let state = null, bytes = null, reading = null, second = false, want = false, slow = 0, gone = false;

  const say = (next) => {
    if (next === state || gone) return;
    state = next;
    if (next === "play" || next === "pause") node.dataset.begun = "";
    if (next === "rest" || next === "sorry") delete node.dataset.begun;
    node.dataset.state = next;
    button.setAttribute("aria-label", next === "play" ? "pause the video" : next === "wait" ? "the video is opening" : "play the video");
    // (Once it runs the button is at the foot, on the line; here it only comes back while it waits for more.)
    if (next === "sorry") {
      node.insertAdjacentHTML("beforeend", SORRY);
      node.querySelector(".mm-player__sorry button").addEventListener("click", (event) => (event.stopPropagation(), haptic("light"), again()));
    } else node.querySelector(".mm-player__sorry")?.remove();
    onChange(film);
  };
  const quiet = () => playAloud(video, false);
  const length = () => (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : slide.item?.duration || slide.duration || 0);
  /** The film, once: nothing is read for a film nobody comes to. */
  const load = () => {
    if (video.getAttribute("src") || reading) return;
    if (!slide.item) return void (video.src = slide.src ?? "");
    const mine = (reading = mediaBlob(slide.item).then(
      (blob) => {
        if (gone || reading !== mine) return;
        reading = null;
        bytes = URL.createObjectURL(blob.type.startsWith("video/") ? blob : new Blob([blob], { type: "video/mp4" }));
        video.src = bytes;
        if (want) play();
      },
      () => {
        if (gone || reading !== mine) return;
        reading = null;
        trouble();
      },
    ));
  };
  const watch = () => {
    clearTimeout(slow);
    slow = setTimeout(() => want && state === "wait" && !reading && video.readyState < 2 && trouble(), SLOW_MS);
  };
  /** Its bytes won't do: from its address, once; then it says so. */
  function trouble() {
    if (gone || state === "sorry") return;
    clearTimeout(slow);
    reading = null;
    if (!second && slide.item && slide.src) {
      second = true;
      video.src = slide.src;
      if (want) play();
      return;
    }
    want = false;
    quiet();
    say("sorry");
  }
  function play() {
    if (gone) return;
    want = true;
    load();
    if (state !== "play") say("wait");
    watch();
    window.dispatchEvent(new CustomEvent(PLAYING, { detail: video }));
    playAloud(video, !quietly);
    if (reading) return; // (it goes on by itself when it's here)
    video.play()?.catch?.((error) => {
      if (gone || !want || error?.name === "AbortError") return;
      // (The phone wants a tap of its own for this one: its button is there.)
      if (error?.name === "NotAllowedError") {
        want = false;
        quiet();
        say(video.currentTime > 0 ? "pause" : "rest");
      }
      // (Anything else says "error" by itself, below.)
    });
  }
  function pause() {
    want = false;
    clearTimeout(slow);
    video.pause();
    quiet();
    if (state === "play" || state === "wait") say(video.currentTime > 0 ? "pause" : "rest");
  }
  function again() {
    second = false;
    reading = null;
    if (bytes) URL.revokeObjectURL(bytes);
    bytes = null;
    video.removeAttribute("src");
    video.load();
    play();
  }
  const toggle = () => (state === "sorry" ? null : want ? pause() : play());

  video.addEventListener("playing", () => (clearTimeout(slow), want ? say("play") : video.pause()));
  video.addEventListener("waiting", () => want && say("wait"));
  video.addEventListener("timeupdate", () => want && !video.paused && video.readyState > 2 && say("play"));
  // Stopped from outside (a call, another film, the headphones pulled out).
  video.addEventListener("pause", () => want && !video.ended && state === "play" && pause());
  video.addEventListener("ended", () => {
    want = false;
    quiet();
    video.currentTime = 0;
    say("rest");
  });
  video.addEventListener("error", () => video.getAttribute("src") && trouble());
  const others = (event) => event.detail !== video && want && pause();
  window.addEventListener(PLAYING, others);

  // Only its button plays it: a tap beside it is the viewer's (everything but the picture goes, or comes back).
  let down = null;
  button.addEventListener("pointerdown", (event) => (down = event.isPrimary ? { x: event.clientX, y: event.clientY } : null));
  button.addEventListener("click", (event) => {
    if (event.detail && (!down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10)) return; // (it was dragged)
    haptic("light");
    toggle();
  });

  const film = {
    node,
    /** Inside the tap that opens it: the film starts loading, and the phone has heard that a finger asked for it. */
    ready() {
      load();
      want = true;
      say("wait");
      const asked = video.play();
      asked?.catch?.(() => {});
      video.pause();
    },
    /** Its place is on the page now: it goes on if it was asked to. */
    begin: () => want && play(),
    play,
    pause,
    toggle,
    at: () => video.currentTime || 0,
    length,
    state: () => state,
    /** Whether it has shown more than its picture. */
    begun: () => "begun" in node.dataset,
    seek(seconds) {
      load();
      video.currentTime = Math.min(Math.max(0, seconds), Math.max(0, length() - 0.05));
      if (state === "rest" && seconds > 0) say("pause");
    },
    /** The sound, off or on: for the films after this one too. */
    mute(off) {
      quietly = off;
      video.muted = off;
      if (want) playAloud(video, !off);
      onChange(film);
    },
    muted: () => video.muted,
    /** A finger is on the line: nothing stands in front of the film. */
    hold: (on) => node.toggleAttribute("data-held", on),
    destroy() {
      if (gone) return;
      pause();
      gone = true;
      window.removeEventListener(PLAYING, others);
      video.removeAttribute("src");
      video.load();
      if (bytes) URL.revokeObjectURL(bytes);
    },
  };
  say("rest");
  return film;
}

/** A new viewer: its films have their sound. */
export const aloudAgain = () => (quietly = false);

/**
 * The line at the foot: play and pause, where in the film it is (a finger moves along it), the sound. `of()`: the film on
 * screen, or null. It's there once the film runs. Returns { node, draw() }: `draw` after the film changed or another came.
 */
export function makeLine(of) {
  const node = document.createElement("div");
  node.className = "mm-line";
  node.innerHTML = `<button type="button" class="mm-line__button" data-what="go">${icon("play", 24)}${icon("pause", 24)}</button><span class="mm-line__time">0:00</span><div class="mm-line__way" role="slider" tabindex="0" aria-label="where in the video"><i class="mm-line__rail"><i></i></i><i class="mm-line__run"><i class="mm-line__knob"></i></i></div><span class="mm-line__time">0:00</span><button type="button" class="mm-line__button" data-what="sound">${icon("sound", 24)}${icon("mute", 24)}</button>`;
  const [now, end] = node.querySelectorAll(".mm-line__time");
  const way = node.querySelector(".mm-line__way");
  const [go, sound] = node.querySelectorAll(".mm-line__button");
  go.addEventListener("click", () => (haptic("light"), of()?.toggle()));
  sound.addEventListener("click", () => (haptic("light"), of()?.mute(!of().muted())));
  let frame = 0, held = null, went = false, told = "";
  const put = () => {
    const film = of();
    if (!film) return;
    const length = film.length(), at = held ?? Math.min(film.at(), length || Infinity);
    node.style.setProperty("--p", length ? Math.min(1, at / length).toFixed(4) : 0);
    const words = `${clock(at)} ${clock(length)}`;
    if (words === told) return;
    told = words;
    now.textContent = clock(at);
    end.textContent = clock(length);
    way.setAttribute("aria-valuemin", 0);
    way.setAttribute("aria-valuemax", Math.round(length));
    way.setAttribute("aria-valuenow", Math.round(at));
    way.setAttribute("aria-valuetext", `${Math.round(at)} of ${Math.round(length)} seconds`);
  };
  const step = () => {
    put();
    frame = of()?.state() === "play" || held !== null ? requestAnimationFrame(step) : 0;
  };
  const draw = () => {
    const film = of();
    const runs = Boolean(film) && (film.state() === "play" || film.state() === "pause" || (film.state() === "wait" && film.begun()));
    node.toggleAttribute("data-on", runs || held !== null);
    if (film) {
      const goes = film.state() !== "pause" && held === null;
      go.dataset.shows = goes ? "pause" : "play";
      go.setAttribute("aria-label", goes ? "pause the video" : "play the video");
      sound.dataset.shows = film.muted() ? "mute" : "sound";
      sound.setAttribute("aria-label", film.muted() ? "sound on" : "sound off");
    }
    put();
    if (!frame) frame = requestAnimationFrame(step);
  };
  const move = (event) => {
    const box = way.getBoundingClientRect(), film = of();
    if (!film || !box.width) return;
    held = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * film.length();
    film.seek(held);
    put();
  };
  way.addEventListener("pointerdown", (event) => {
    const film = of();
    if (!film) return;
    event.stopPropagation();
    way.setPointerCapture?.(event.pointerId);
    went = film.state() === "play" || film.state() === "wait";
    if (went) film.pause();
    node.dataset.held = "";
    film.hold(true);
    move(event);
    draw();
  });
  way.addEventListener("pointermove", (event) => held !== null && move(event));
  const letGo = () => {
    if (held === null) return;
    held = null;
    delete node.dataset.held;
    of()?.hold(false);
    if (went) of()?.play();
    draw();
  };
  way.addEventListener("pointerup", letGo);
  way.addEventListener("pointercancel", letGo);
  way.addEventListener("keydown", (event) => {
    const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[event.key], film = of();
    if (!by || !film) return;
    event.preventDefault();
    event.stopPropagation();
    film.seek(film.at() + by);
    draw();
  });
  return { node, draw, stop: () => cancelAnimationFrame(frame) };
}
