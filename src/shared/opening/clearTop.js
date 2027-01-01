// While a sign-in page (or the pink that stands in for one) is up, no paper strip lies over it under the clock (styles/in-app.css).
// It says so on <html>. (A rule asked `body:has(.app-signin)` until round 13: with that the browser went through the whole page
// for every little thing that came or went, anywhere in the app.)
import { useLayoutEffect } from "react";

let up = 0;
export function useClearTop() {
  useLayoutEffect(() => {
    up += 1;
    document.documentElement.dataset.clearTop = "";
    return () => {
      up -= 1;
      if (!up) delete document.documentElement.dataset.clearTop;
    };
  }, []);
}
