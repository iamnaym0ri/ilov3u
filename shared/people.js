// The two people in a space, seen from one of them. Shared by the server and the client.
//
// - People are user ids. The API answers relative to the caller: `me` and `partner`.
// - Seats (`a`/`b`) are only for where a stable order matters: who moves first in a game, and
//   colours. Nothing else should branch on a seat.
// - The inviter takes seat `a` and the person who accepts takes `b` (server/lib/invites.js).

export const SEATS = Object.freeze(["a", "b"]);

export const isSeat = (value) => value === "a" || value === "b";

/** The other seat of a space: `a` ↔ `b`. Anything else is not a seat, and gives null. */
export const otherSeat = (seat) => (seat === "a" ? "b" : seat === "b" ? "a" : null);

const person = (value) => {
  if (!value || typeof value.id !== "string" || !value.id || !isSeat(value.seat)) return null;
  return Object.freeze({ ...value });
};

/**
 * The people of a space as one of them sees it.
 *
 * `me` and `partner` are `{ id, seat, … }`; `partner` is null while nobody else has joined. Returns
 * null when `me` is missing (signed out), so callers can write `people?.isMe(id)`.
 */
export function makePeople({ me, partner = null } = {}) {
  const self = person(me);
  if (!self) return null;
  const other = person(partner);
  if (other && (other.id === self.id || other.seat === self.seat)) throw new Error("A space's two people need two ids and two seats");
  const byId = (id) => (id && id === self.id ? self : id && other && id === other.id ? other : null);
  return Object.freeze({
    me: self,
    partner: other,
    /** True when `userId` is the signed-in person. */
    isMe: (userId) => Boolean(userId) && userId === self.id,
    /** The seat of one of the two people, or null for anyone else. */
    seatOf: (userId) => byId(userId)?.seat ?? null,
    /** `"me"` or `"partner"` for one of the two people, or null for anyone else. */
    whose: (userId) => (byId(userId) === self ? "me" : byId(userId) ? "partner" : null),
    /** The user id sitting in a seat, or null. */
    idOfSeat: (seat) => (seat === self.seat ? self.id : other && seat === other.seat ? other.id : null),
    /** The user id that isn't `userId` (the partner's from mine, mine from the partner's). */
    otherOf: (userId) => (userId === self.id ? other?.id ?? null : other && userId === other.id ? self.id : null),
  });
}

/** Before sign-in (or while a session loads): nobody, with the same shape as makePeople's. */
export const NOBODY = Object.freeze({
  me: null,
  partner: null,
  isMe: () => false,
  seatOf: () => null,
  whose: () => null,
  idOfSeat: () => null,
  otherOf: () => null,
});

/** Re-keys a `{ [userId]: value }` map as `{ me, partner }` for the caller. */
export function relativeTo(people, byUser = {}) {
  return { me: byUser[people.me.id] ?? null, partner: people.partner ? byUser[people.partner.id] ?? null : null };
}
