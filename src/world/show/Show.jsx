// One show in its place (index.js): fetches it, lets it rest whenever nobody sees it, and if it can't come, the page stays as it is.
//   <Show of="signals" me={…} them={…} plus="off" live onTried={…} />    `rest`: whoever shows it knows that it's covered
import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import { SHOWS } from "./index.js";
import { Awake } from "./stage.jsx";
import "./show.css";

const parts = new Map();
const partOf = (key) => parts.get(key) ?? parts.set(key, lazy(SHOWS[key].load)).get(key);

class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError = () => ({ broken: true });
  componentDidCatch() {
    parts.delete(this.props.of); // (next time it's fetched again)
    this.props.onBroken?.();
  }
  render = () => (this.state.broken ? null : this.props.children);
}

export default function Show({ of, me, them, plus = "off", live = false, rest = false, onTried, onBroken, className = "" }) {
  const box = useRef(null);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    let inSight = true;
    const look = () => setSeen(inSight && !document.hidden);
    const watcher = globalThis.IntersectionObserver ? new IntersectionObserver(([entry]) => ((inSight = entry.isIntersecting), look()), { threshold: 0.05 }) : null;
    watcher?.observe(box.current);
    document.addEventListener("visibilitychange", look);
    return () => (watcher?.disconnect(), document.removeEventListener("visibilitychange", look));
  }, []);
  const awake = seen && !rest;
  const Part = partOf(of);
  return (
    <div ref={box} className={`tr-show ${className}`} data-of={of} data-live={live || undefined} data-asleep={awake ? undefined : ""} role="group" aria-label={SHOWS[of].title}>
      <Awake.Provider value={awake}>
        <Guard key={of} of={of} onBroken={onBroken}>
          <Suspense fallback={<span className="tr-show__wait" aria-hidden="true" />}>
            <Part me={me} them={them} plus={plus} live={live} onTried={onTried} />
          </Suspense>
        </Guard>
      </Awake.Provider>
    </div>
  );
}
