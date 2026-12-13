// The chat's album lab (#269; development and flow builds only, like the header lab): real chat
// messages holding 1, 2, 3, 4, 5 and 10 pictures, laid out by the chat's own Album (media.jsx), at
// 375 pt, so the flow can photograph the counts in light and dark (?scheme=dark). The pictures are
// drawn here: plain neutral tiles in five shapes, numbered, never real photos. ?count=<n> shows one
// album; ?viewer=<n> opens the viewer on that album's first picture.
import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { Album } from "./media.jsx";
import { closeViewer, openViewer } from "./viewer.js";
import "./theme/index.js";
import "./Chat.css";
import "./AlbumLab.css";

const SHAPES = [
  { name: "portrait", width: 1200, height: 1600 },
  { name: "landscape", width: 1600, height: 1200 },
  { name: "square", width: 1400, height: 1400 },
  { name: "tall", width: 600, height: 2400 },
  { name: "wide", width: 2400, height: 600 },
];
const TINTS = ["#f6d3e1", "#d9e6f5", "#e3efdf", "#f8e6c9", "#ebe4dc"];

/** A neutral picture: a soft tint, a frame line and its number, at its shape's size (scaled down). */
export function samplePicture(n, shape) {
  const w = shape.width / 8;
  const h = shape.height / 8;
  const tint = TINTS[(n - 1) % TINTS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${tint}"/><rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="10" fill="none" stroke="#ffffff" stroke-width="3"/><text x="50%" y="50%" dy="0.35em" text-anchor="middle" font-family="-apple-system, system-ui" font-size="${Math.min(w, h) / 3}" font-weight="600" fill="#ffffff">${n}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const LAB_COUNTS = [1, 2, 3, 4, 5, 10];

function items(count, first = 1) {
  return Array.from({ length: count }, (_, i) => {
    const shape = SHAPES[(first - 1 + i) % SHAPES.length];
    return { type: "image", url: samplePicture(i + 1, shape), width: shape.width, height: shape.height, alt: `picture ${i + 1} of ${count}` };
  });
}

export default function AlbumLab() {
  const [params] = useSearchParams();
  const only = Number(params.get("count")) || null;
  const viewer = Number(params.get("viewer")) || null;
  const counts = only ? [only] : LAB_COUNTS;
  const albums = useMemo(() => Object.fromEntries(counts.map((count, i) => [count, items(count, i + 1)])), [counts.join(",")]);
  const open = (list) => (slides, index) => openViewer(slides.map((slide, i) => ({ ...slide, src: list[i].url, thumb: list[i].url })), index);
  useEffect(() => {
    if (!viewer || !albums[viewer]) return undefined;
    const list = albums[viewer];
    const timer = setTimeout(() => openViewer(list.map((item) => ({ type: "image", src: item.url, thumb: item.url, width: item.width, height: item.height, alt: item.alt })), 0), 600);
    return () => clearTimeout(timer);
  }, [viewer, albums]);
  // Leaving the lab closes its viewer (it sits on the document, over the next page otherwise).
  useEffect(() => () => closeViewer(), []);
  return (
    <div className="album-lab">
      <div className="chat album-lab__chat" data-theme="lilac" data-bubble="lilac" data-background="plain">
        {counts.map((count, row) => (
          <figure key={count} className="album-lab__case">
            <figcaption>{count === 1 ? "one picture" : `${count} pictures`}</figcaption>
            <div className="msg" data-first data-last data-design="lilac" data-mine={row % 2 ? "" : undefined}>
              <div className="msg__swipe">
                <div className="msg__media">
                  <Album items={albums[count]} onOpen={open(albums[count])} mine={Boolean(row % 2)} />
                </div>
                {count === 3 && <div className="bubble bubble--caption">a caption sits under the album</div>}
              </div>
            </div>
          </figure>
        ))}
      </div>
    </div>
  );
}
