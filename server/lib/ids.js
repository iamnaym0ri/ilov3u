// Path parameters with their shape in the route itself (Hono's `:name{pattern}`), for every route
// that takes one (QC F8). A request whose parameter isn't the right shape matches no route and gets
// the plain 404 "Nothing lives at this address" before any query runs, instead of a database error
// (an id that isn't a UUID made Postgres answer 500). scripts/test-route-ids.mjs checks that every
// parameterised route uses one of these, and probes each with malformed values.

const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
// Invites and link offers: 16 random bytes, lower-case hex (lib/invites.js INVITE_ID, routes/devices.js).
const HEX32 = "[0-9a-f]{32}";

/** A row's UUID (items, messages, notes, letters, devices, people…). */
export const ID = `:id{${UUID}}`;
/** Another UUID parameter by name (`:userId`, `:noteId`). */
export const uuidParam = (name) => `:${name}{${UUID}}`;
/** An invite's id. */
export const INVITE = `:id{${HEX32}}`;
/** A device link offer's id. */
export const OFFER = `:offer{${HEX32}}`;
/** A duo game's name (lib/duo.js). */
export const GAME = ":game{[a-z0-9-]{1,40}}";
/** A setting's or a wallpaper's key. */
export const KEY = ":key{[a-z0-9:_-]{1,64}}";
