// What's behind the shrine (shrine v3): the whole page stands above as it looks on the phone, and the strip
// holds every backdrop as the real thing, small. Their own photo or video comes first.
import { useRef, useState } from "react";
import { BACKDROP_VIDEO_SECONDS, BACKGROUNDS } from "../../../shared/shrine.js";
import { haptic } from "../../lib/native.js";
import { CentreStrip, Icon } from "./parts.jsx";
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

export function BackdropTools({ shrine, draft, set }) {
  const picker = useRef(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const gate = useGate(shrine, "background");
  const own = BACKGROUNDS.find((b) => b.key === "custom");
  const list = [...(draft.src ? [own] : []), ...BACKGROUNDS.filter((b) => b.key !== "custom")];
  const small = window.innerHeight < 700;
  const width = small ? 50 : 62;
  return (
    <>
      <div className="tool-row">
        <button type="button" className="tool-button" onClick={() => gate.pick(own, () => picker.current?.click())} disabled={busy}>
          <Icon name="photo" />
          {busy ? "opening…" : draft.src ? "change your own" : "your own photo or video"}
        </button>
        <span className="tool-help">{`a video: ${BACKDROP_VIDEO_SECONDS} seconds at most`}</span>
      </div>
      {error && (
        <p className="tool-note" role="alert">
          {error}
        </p>
      )}
      <CentreStrip
        items={list}
        value={draft.key}
        width={width}
        gap={12}
        label="backdrop"
        className="backdrop-choices"
        onPick={(key) => gate.pick(BACKGROUNDS.find((b) => b.key === key), () => set({ key }))}
        render={(item) => (
          <span className="backdrop-sample" style={{ "--scale": width / window.innerWidth }}>
            {item.key === "custom" ? (
              draft.kind === "video" ? <video src={draft.src} muted playsInline preload="metadata" aria-hidden="true" /> : <img src={draft.src} alt="" decoding="sync" />
            ) : (
              <span className="shrine-editor__bg" data-bg={item.key} aria-hidden="true" />
            )}
          </span>
        )}
      />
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
