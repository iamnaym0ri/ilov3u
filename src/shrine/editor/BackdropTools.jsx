// What's behind the shrine (shrine v3, round 2): the whole page stands above as it looks on the phone, and under
// it every backdrop is the real thing, small. Their own photo or video lies first in the row, as a choice like
// the others once there is one.
import { useCallback, useMemo, useRef, useState } from "react";
import { ANIMATIONS, BACKDROP_VIDEO_SECONDS, BACKGROUNDS } from "../../../shared/shrine.js";
import { useFilmBytes } from "../../lib/filmBytes.js";
import { haptic } from "../../lib/native.js";
import { BackdropThumb } from "../stage/Scene.jsx";
import { Chips, Icon } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { grouped } from "./groups.js";
import { useGate } from "./gate.jsx";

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
  const film = useFilmBytes(src);
  return film && <video src={film} muted playsInline preload="metadata" aria-hidden="true" />;
}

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
function AirTools({ draft, set, groups, onKind }) {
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
      <Picker groups={AIRS} value={draft.air} onPick={(air) => set({ air })} render={render} width={WIDE} height={TALL} label="what drifts in it" className="backdrop-choices" />
    </>
  );
}
const AIRS = [{ key: "air", label: "in the air", items: ANIMATIONS }];

const OURS = grouped("backdrop", BACKGROUNDS.filter((b) => b.key !== "custom"));

export function BackdropTools({ shrine, draft, set }) {
  const picker = useRef(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const [air, setAir] = useState(false); // what drifts in it, instead of the backdrops
  const [begin, setBegin] = useState(null); // back from there: at the kind that was asked for
  const gate = useGate(shrine, "background");
  const own = BACKGROUNDS.find((b) => b.key === "custom");
  const { src, kind } = draft;
  // Theirs: with nothing in it yet it asks for something; with something in it it's a backdrop like any other.
  const groups = useMemo(() => [{ ...OURS[0], items: [{ key: "custom", label: src ? "your own" : "add yours", say: src ? "your own" : `your own photo, or a video of ${BACKDROP_VIDEO_SECONDS} seconds at most`, empty: !src }, ...OURS[0].items] }, ...OURS.slice(1)], [src]);
  const render = useCallback(
    (item) =>
      item.key !== "custom" ? (
        <BackdropThumb bg={item.key} size={WIDE} ratio={TALL / WIDE} />
      ) : !src ? (
        <span className="backdrop-own">
          <Icon name="photo" />
        </span>
      ) : kind === "video" ? (
        <OwnFilm src={src} />
      ) : (
        <img src={src} alt="" decoding="async" />
      ),
    [src, kind],
  );
  const choose = () => picker.current?.click();
  const drifts = ANIMATIONS.some((one) => one.key === "still"); // (before the new scenes there was nothing to choose)
  const more = { key: "air", label: "in the air", onPick: () => (haptic("selection"), setAir(true), setAll(false)) };
  if (air)
    return (
      <AirTools
        draft={draft}
        set={set}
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
          if (key === "custom" && !src) return gate.pick(own, choose), false;
          return gate.pick(BACKGROUNDS.find((b) => b.key === key), () => set({ key }));
        }}
        render={render}
        width={WIDE}
        height={TALL}
        label="backdrop"
        open={all}
        setOpen={setAll}
        className="backdrop-choices"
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
      {gate.note}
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
