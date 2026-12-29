// Beside the canvas in mochi tower: the two of them sit at the table and watch, and higher up each
// one's best is a line in the sky with their little one waiting on it.
import { Little, useBests, useUs } from "../../_solo/Solo.jsx";
import { bestScore } from "../_kit/storage.js";
import "./mochi.css";

export default function Scene({ said, refs }) {
  const { mine, theirs } = useBests("mochi-tower", bestScore("mochi-tower"));
  const put = (name) => (node) => {
    refs.current[name] = node;
  };
  return (
    <div className="mochi-scene" aria-hidden="true">
      <div className="mochi-table" ref={put("table")}>
        <Little who="me" size={66} mood={said.mood ?? "awake"} sit={said.mood !== "happy"} />
        <Little who="them" size={66} mood={said.mood ?? "awake"} sit={said.mood !== "happy"} flip />
      </div>
      {mine >= 3 && (
        <span className="mochi-mark" data-side="left" ref={put("mine")}>
          <Little who="me" size={36} sit />
          <b>{mine}</b>
        </span>
      )}
      {theirs >= 3 && (
        <span className="mochi-mark" data-side="right" ref={put("theirs")}>
          <b>{theirs}</b>
          <Little who="them" size={36} sit flip />
        </span>
      )}
    </div>
  );
}

/** Both bests and their name, for the engine to read while it plays. */
export function useMarks(ref) {
  const { mine, theirs } = useBests("mochi-tower", bestScore("mochi-tower"));
  const us = useUs();
  ref.current = { mine, theirs, name: us.them.name };
  return ref;
}
