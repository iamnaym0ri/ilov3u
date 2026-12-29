// The two of them dance on the thread the strings hang from; the thread turns red as the song goes on.
import { Little } from "../../_solo/Solo.jsx";

export default function Scene({ phase, said, refs }) {
  const put = (name) => (node) => {
    refs.current[name] = node;
  };
  const mood = said.mood ?? "awake";
  return (
    <div className="rhythm-top" aria-hidden="true">
      <div className="rhythm-two">
        <span ref={put("me")}>
          <Little who="me" size={70} mood={mood} />
        </span>
        <span ref={put("them")}>
          <Little who="them" size={70} mood={mood} flip />
        </span>
      </div>
      {phase !== "ready" && said.title && <b className="rhythm-title">{said.title}</b>}
      <span className="rhythm-thread">
        <i ref={put("progress")} />
      </span>
    </div>
  );
}
