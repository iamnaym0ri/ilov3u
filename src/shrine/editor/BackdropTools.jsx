// What's behind the shrine (shrine v3, round 2): the whole page stands above as it looks on the phone, and under
// it every backdrop is the real thing, small. Their own photo or video lies first in the row, as a choice like
// the others once there is one.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ANIMATIONS, BACKDROP_VIDEO_SECONDS, BACKGROUNDS, SHRINE_DEFAULTS } from "../../../shared/shrine.js";
import { haptic } from "../../lib/native.js";
import { filmPicked, filmSeen, filmTrouble, useOwnFilm } from "../../lib/ownFilm.js";
import { dropPick, onPick as onPicked, pickPhotos, sendsByItself } from "../../lib/sendJobs.js";
import { Ring } from "../../world/chat/Going.jsx";
import { BackdropThumb } from "../stage/Scene.jsx";
import { Chips, Icon } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { grouped } from "./groups.js";

/** A video's length, read on the phone (null when it can't be read). */
const videoSeconds = (url) =>
  new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => resolve(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => resolve(null);
    video.src = url;
  });

/** Their own film, small and still. */
function OwnFilm({ src }) {
  const { film, still } = useOwnFilm(src);
  return still ? <img src={still} alt="" decoding="async" /> : film && <video src={film} muted playsInline preload="metadata" aria-hidden="true" />;
}

/** A picked photo as a file of the page's, once the phone has made it ready. */
const photoOf = (pick) =>
  new Promise((resolve, reject) => {
    const look = (news) => {
      if (news.id !== pick.id || !(news.failed || news.full)) return;
      stop();
      if (news.failed) return reject(new Error(news.failed));
      fetch(news.full)
        .then((answer) => answer.blob())
        .then((blob) => resolve(new File([blob], "photo", { type: news.mime ?? blob.type })), reject);
    };
    const stop = onPicked(look);
    look(pick);
  });

const [WIDE, TALL] = [68, 116];
// What drifts, on a sheet of the tile's own size: where, how large, how turned.
const HEART = "M0 7C-6 2.4-8-.6-8-3.6A4.2 4.2 0 0 1 0-5.4 4.2 4.2 0 0 1 8-3.6C8-.6 6 2.4 0 7Z";
const STAR = "M0-8Q.9-.9 8 0 .9.9 0 8-.9.9-8 0-.9-.9 0-8Z";
const PETAL = "M0 8C-6.5 4-7-3.5-2.5-8L0-5.8 2.5-8C7-3.5 6.5 4 0 8Z";
const LEAF = "M-7 7C-9-3-2.5-8 8-8 8 2 3 9-7 7Z";
const DRIFT = [[18, 26, 1, -14], [48, 16, 0.7, 20], [52, 58, 1.1, 10], [22, 78, 0.8, 34], [44, 98, 0.9, -24]];
const AIR = {
  hearts: ([x, y, s, r], i) => <path key={i} d={HEART} fill={["#d8475f", "#eda9ae", "#b596dc"][i % 3]} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} />,
  sparkles: ([x, y, s], i) => <path key={i} d={STAR} fill={["#e2a63c", "#d98a8f", "#b596dc"][i % 3]} transform={`translate(${x} ${y}) scale(${s})`} />,
  petals: ([x, y, s, r], i) => <path key={i} d={PETAL} fill={["#f3b3b4", "#e58f98", "#fbd9d3"][i % 3]} transform={`translate(${x} ${y}) rotate(${r * 2}) scale(${s})`} />,
  bubbles: ([x, y, s], i) => (
    <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="7" fill="#7fa9bd" fillOpacity=".18" stroke="#7fa9bd" strokeWidth="1.4" />
      <path d="M-4-1.6A4.2 4.2 0 0 1-1.2-4.2" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  ),
  snow: ([x, y, s], i) => <circle key={i} cx={x} cy={y} r={4.6 * s} fill="#fff" stroke="#c9d6e6" strokeWidth=".8" />,
  leaves: ([x, y, s, r], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d={LEAF} fill={["#d99a52", "#c06a3e", "#a9ad62"][i % 3]} />
      <path d="M-8 8 3-3" stroke="#8a5a2b" strokeOpacity=".5" strokeLinecap="round" />
    </g>
  ),
  fireflies: ([x, y, s], i) => (
    <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="8" fill="#e0a42e" opacity=".2" />
      <circle r="4.6" fill="#e0a42e" opacity=".4" />
      <circle r="2" fill="#fff3c4" />
    </g>
  ),
};
/** In the air: the backdrop there is now, with that drifting in it. */
function AirTools({ draft, set, marks, groups, onKind }) {
  const { key, src, kind } = draft;
  const render = useCallback(
    (item) => (
      <>
        {key !== "custom" ? <BackdropThumb bg={key} size={WIDE} ratio={TALL / WIDE} /> : kind === "video" ? <OwnFilm src={src} /> : <img src={src} alt="" decoding="async" />}
        <svg className="air-sample" viewBox={`0 0 ${WIDE} ${TALL}`} aria-hidden="true" focusable="false">
          {AIR[item.key] && DRIFT.map(AIR[item.key])}
        </svg>
      </>
    ),
    [key, src, kind],
  );
  return (
    <>
      <div className="picker__bar">
        <Chips items={groups} value="air" onPick={onKind} label="kinds of backdrop" />
      </div>
      <Picker groups={AIRS} value={draft.air} onPick={(air) => set({ air })} render={render} width={WIDE} height={TALL} label="what drifts in it" className="backdrop-choices" marks={marks} />
    </>
  );
}
const AIRS = [{ key: "air", label: "in the air", items: ANIMATIONS }];

const OURS = grouped("backdrop", BACKGROUNDS.filter((b) => b.key !== "custom"));

export function BackdropTools({ draft, set, marks }) {
  const picker = useRef(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [air, setAir] = useState(false); // what drifts in it, instead of the backdrops
  const [begin, setBegin] = useState(null); // back from there: at the kind that was asked for
  const { src, kind } = draft;
  const own = useOwnFilm(src, kind === "video");
  const coming = busy || own.progress < 100;
  // It turned out to be too long, or can't be read: back to what was there, and said why.
  useEffect(() => {
    if (!own.failed) return;
    setError(filmTrouble(own.failed));
    const was = own.was ?? { key: SHRINE_DEFAULTS.background, file: null, kind: null, src: null };
    set(draft.key === "custom" ? was : { ...was, key: draft.key });
  }, [own.failed]); // eslint-disable-line react-hooks/exhaustive-deps
  // Theirs: with nothing in it yet it asks for something; with something in it it's a backdrop like any other.
  const groups = useMemo(() => [{ ...OURS[0], items: [{ key: "custom", label: src ? "your own" : "add yours", say: src ? "your own" : `your own photo, or a video of ${BACKDROP_VIDEO_SECONDS} seconds at most`, empty: !src }, ...OURS[0].items] }, ...OURS.slice(1)], [src]);
  const render = useCallback(
    (item) =>
      item.key !== "custom" ? (
        <BackdropThumb bg={item.key} size={WIDE} ratio={TALL / WIDE} />
      ) : (
        <>
          {!src ? (
            <span className="backdrop-own">{!coming && <Icon name="photo" />}</span>
          ) : kind === "video" ? (
            <OwnFilm src={src} />
          ) : (
            <img src={src} alt="" decoding="async" />
          )}
          {(coming || own.id) && (
            <span className="snd-ready snd-ready--tile" data-bare={!src || undefined} data-done={!coming || undefined} role={coming ? "img" : undefined} aria-label={coming ? "getting it ready" : undefined}>
              <Ring value={busy ? 0 : own.progress} size={30} width={2} />
            </span>
          )}
        </>
      ),
    [src, kind, coming, busy, own.id, own.progress],
  );
  /** In the app iOS's own picker: a film is the phone's from here on (lib/ownFilm.js), a photo comes to the page as always. */
  const pickHere = async () => {
    let early = null; // (known to be no good before the picker's answer is here)
    const stop = onPicked((news) => news.failed && (early = news.failed));
    const [pick] = await pickPhotos(1, "backdrop").catch(() => []);
    stop();
    if (!pick) return early && setError(filmTrouble(early));
    setError(null);
    setBusy(true);
    if (pick.type === "video") {
      const film = filmPicked(pick, { key: draft.key, file: draft.file, kind: draft.kind, src: draft.src });
      // (Its picture is there in a moment; one that iCloud still has to send may take longer than that.)
      const failed = await filmSeen(pick.id, 700);
      setBusy(false);
      if (failed) return setError(filmTrouble(failed));
      haptic("light");
      return set({ key: "custom", file: { pick: pick.id, type: "video/mp4" }, kind: "video", src: film });
    }
    try {
      const file = await photoOf(pick);
      const photo = URL.createObjectURL(file);
      const pic = new Image();
      pic.src = photo;
      await pic.decode?.().catch(() => {});
      haptic("light");
      set({ key: "custom", file, kind: "photo", src: photo });
    } catch {
      setError("that photo didn’t open. try another one?");
    }
    setBusy(false);
    dropPick(pick.id);
  };
  const choose = () => (sendsByItself() ? pickHere() : picker.current?.click());
  const drifts = ANIMATIONS.some((one) => one.key === "still"); // (before the new scenes there was nothing to choose)
  const more = { key: "air", label: "in the air", onPick: () => (haptic("selection"), setAir(true), setAll(false)) };
  if (air)
    return (
      <AirTools
        draft={draft}
        set={set}
        marks={marks?.("animation")}
        groups={[...groups, more]}
        onKind={(kind) => {
          if (kind === "air") return;
          haptic("selection");
          setBegin(kind);
          setAir(false);
        }}
      />
    );
  return (
    <>
      <Picker
        more={drifts ? more : null}
        begin={begin}
        groups={groups}
        value={draft.key}
        onPick={(key) => {
          if (key === "custom" && !src) return choose(), false;
          return set({ key });
        }}
        render={render}
        width={WIDE}
        height={TALL}
        label="backdrop"
        open={all}
        setOpen={setAll}
        className="backdrop-choices"
        marks={marks?.("background")}
      />
      {draft.key === "custom" && src && (
        <div className="tool-row">
          <button type="button" className="tool-button" onClick={choose} disabled={busy}>
            <Icon name="photo" />
            {busy ? "opening…" : "choose another"}
          </button>
          <span className="tool-help">{`a photo, or ${BACKDROP_VIDEO_SECONDS} seconds of video`}</span>
        </div>
      )}
      {error && (
        <p className="tool-note" role="alert">
          {error}
        </p>
      )}
      <input
        ref={picker}
        type="file"
        accept="image/*,video/*"
        hidden
        aria-label="Choose a photo or a video for the backdrop"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setError(null);
          setBusy(true);
          const kind = file.type.startsWith("video/") ? "video" : "photo";
          const src = URL.createObjectURL(file);
          if (kind === "video") {
            const seconds = await videoSeconds(src);
            setBusy(false);
            if (seconds === null) return setError("that video didn’t open. try another one?");
            if (seconds > BACKDROP_VIDEO_SECONDS + 0.5) return setError(`that one is ${Math.round(seconds)} seconds long. trim it to ${BACKDROP_VIDEO_SECONDS} in Photos, then choose it again`);
          } else {
            const pic = new Image();
            pic.src = src;
            await pic.decode?.().catch(() => {});
            setBusy(false);
          }
          haptic("light");
          set({ key: "custom", file, kind, src });
        }}
      />
    </>
  );
}
