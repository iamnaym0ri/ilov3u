import { useMemo } from "react";
import { wordSvg } from "./logo/art.js";
import "./LogoWord.css";

// The real ilov3u wordmark (brand/logo, via logo/art.js), one em tall, for the places that wrote the
// name in a script (request 417: Parisienne is nobody's default in ilov3u). Plum letters on a light page,
// white ones with their outline in dark. Each one draws its own copy, so its gradient ids are its own.
export default function LogoWord({ className = "" }) {
  const art = useMemo(() => ({ light: wordSvg(true), dark: wordSvg(false) }), []);
  return (
    <span className={`logo-word ${className}`} aria-hidden="true">
      <span className="logo-word__light" dangerouslySetInnerHTML={{ __html: art.light }} />
      <span className="logo-word__dark" dangerouslySetInnerHTML={{ __html: art.dark }} />
    </span>
  );
}
