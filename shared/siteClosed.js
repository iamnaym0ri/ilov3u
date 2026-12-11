// The website can be closed (a quiet page) while the app stays open: browsers get the quiet page
// (src/lib/siteClosed.js, src/public/ClosedPage.jsx), the app keeps everything. Notifications aren't
// affected. Set to true (and deploy) to close the website.
export const WEBSITE_CLOSED = false;
