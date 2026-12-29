// The page behind the review notes' link: what mochi is, in plain words, and a fresh invite as a button and as the text to
// type under "i have an invite". And what it says when there's no place, or something went wrong: never an empty page.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function page(picture, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>meet mochi</title>
<style>body{margin:0;font-family:-apple-system,system-ui,sans-serif;background:#fbf6fb;color:#3d2a44;display:flex;justify-content:center}main{max-width:420px;padding:40px 24px;text-align:center}
img{width:120px;height:120px;border-radius:50%;box-shadow:0 8px 24px rgba(156,92,160,.18)}h1{font-size:26px;margin:16px 0 6px}p{line-height:1.5;margin:10px 0}
.go{display:block;margin:24px 0 10px;padding:16px;border-radius:999px;background:#9c5ca0;color:#fff;font-size:18px;font-weight:600;text-decoration:none;box-shadow:0 8px 20px rgba(156,92,160,.3)}
.code{margin:8px 0;padding:14px;border-radius:16px;background:#fff;font:15px ui-monospace,Menlo,monospace;word-break:break-all;user-select:all;-webkit-user-select:all;box-shadow:0 4px 14px rgba(156,92,160,.12)}small{color:#6d5873}a.alt{color:#8a4b8f}</style></head><body><main><img src="${picture}" alt="mochi, a round little drawing">${body}</main></body></html>`;
}

/** `link`: the invite the core made, its secret after the #. */
export function invitePage(picture, link) {
  const secret = link.split("#")[1];
  return page(
    picture,
    `<h1>meet mochi</h1><p>mochi is a little script made for app review, not a person. it pairs with you like a partner would and answers by itself, with ready-made lines.</p>
<a class="go" href="${esc(link)}">pair with mochi</a>
<p><small>signed up in ilov3u already? the button opens the app and asks you to join. no app yet? install it, sign up, then tap the button again.</small></p>
<p>or type this under “i have an invite”:</p><div class="code">${esc(link)}</div>
<p><small>it works once, for one day. this page makes a new one each time you open it. <a class="alt" href="ilov3u://pair#${esc(secret)}">open in the app</a></small></p>`,
  );
}
export const busyPage = (picture) =>
  page(picture, `<h1>all places are taken</h1><p>mochi, our review script, is paired with as many people as it can be right now. a place comes free after half an hour of quiet: please open this page again a little later ♡</p>`);
export const closedPage = (picture) =>
  page(picture, `<h1>mochi is switched off</h1><p>mochi was a little script for ilov3u’s app review. this link isn’t in use any more ♡</p>`);
export const sorryPage = (picture) =>
  page(picture, `<h1>that didn’t work</h1><p>mochi, our review script, couldn’t make an invite just now. please open this page again in a minute ♡</p>`);
