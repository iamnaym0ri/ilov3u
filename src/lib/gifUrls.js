// Where a GIF may be loaded from (phase 6c): KLIPY's own media hosts (static, static1 and static2, as their
// docs list them: docs.klipy.com/network-requirements; shared/contentPolicy.js lets the same three through), or the development fixture's
// drawn images (data: URLs, nothing fetched). Pure, so src/lib/chatItems.js can use it as it is.
const KLIPY_URL = /^https:\/\/static[12]?\.klipy\.com\/[A-Za-z0-9._~/%-]+$/;
const FIXTURE_URL = /^data:image\/(gif|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;

/** An address of KLIPY's own media hosts: the only place a GIF is ever loaded from. */
export const isKlipyUrl = (url) => typeof url === "string" && url.length <= 600 && KLIPY_URL.test(url);
/** One of the development fixture's drawn GIFs (a data: image, nothing fetched). */
export const isFixtureUrl = (url) => typeof url === "string" && url.length <= 4096 && FIXTURE_URL.test(url);
/** What a GIF message may show: KLIPY's media, or the fixture's own drawn images. */
export const isGifSource = (url) => isKlipyUrl(url) || isFixtureUrl(url);
/** A KLIPY item's slug as a message keeps it. */
export const isGifSlug = (slug) => typeof slug === "string" && slug.length > 0 && slug.length <= 200 && /^[A-Za-z0-9._~-]+$/.test(slug);
