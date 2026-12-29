import { useState } from "react";
import "./cover.css";

// A game's cover: a little scene from the game itself (public/covers/<id>.svg, 320 x 240). The main thing stands in the
// middle square, so the same picture is a wide card and a small tile. A game without one shows its icon.
export default function Cover({ game }) {
  const [none, setNone] = useState(false);
  const Icon = game.Icon;
  if (none) return Icon ? <Icon /> : null;
  return <img className="gc-cover" src={`/covers/${game.id}.svg`} width="320" height="240" alt="" loading="lazy" decoding="async" draggable="false" onError={() => setNone(true)} />;
}
