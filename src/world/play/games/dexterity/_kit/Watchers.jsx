// The two of them, sitting at the bottom of a quick game and watching it.
import { Little } from "../../_solo/Solo.jsx";

export default function Watchers({ said, size = 56 }) {
  const glad = said.mood === "happy";
  return (
    <div className="dex-watchers" aria-hidden="true">
      <Little who="me" size={size} mood={said.mood ?? "awake"} sit={!glad} />
      <Little who="them" size={size} mood={said.mood ?? "awake"} sit={!glad} flip />
    </div>
  );
}
