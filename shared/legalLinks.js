// The addresses in the legal texts that open with a tap, in the app and on the website. A fixed list on
// purpose: nothing else in a text the server sends can become a link (src/lib/legalText.js).
export const LEGAL_LINKS = Object.freeze({
  "www.youtube.com/t/terms": "https://www.youtube.com/t/terms",
  "www.google.com/policies/privacy": "https://www.google.com/policies/privacy",
  "klipy.com/support/privacy-policy": "https://klipy.com/support/privacy-policy",
});
