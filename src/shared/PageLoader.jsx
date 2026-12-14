import { loaderMarkup } from "./logo/loader.js";
import "./PageLoader.css";

// The same little pair as the app's opening (shared/opening), small. Our own drawing, no outside text.
const PAIR = { __html: loaderMarkup() };

export default function PageLoader({ label = "Loading" }) {
  return (
    <div className="page-loader" role="status">
      <span className="page-loader__pair" aria-hidden="true" dangerouslySetInnerHTML={PAIR} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
