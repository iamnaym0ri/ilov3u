// Request 559: one's own card comes back, and a poorer one never goes over a richer one.
//
// A phone that lost its card (erased, a new install) still has it sealed in the space, as this
// person's own `profile` item. Until this phone has read that one, it doesn't know what the card
// holds: what's changed here meanwhile is kept as changes only, and they go on top of the sealed card
// once it's read. Something taken away on purpose is a change too (null), so it stays gone.
//
// `store` is this person's own storage (lib/deviceUser.js localStore). No imports: the tests read this
// file as it is (scripts/test-own-card.mjs).

export const CARD = "card";
export const CARD_SENT = "card-sent";
const CARD_READ = "card-read"; // this phone's card is the whole one
const CARD_CHANGES = "card-changes"; // what changed here before it was

const parse = (text) => {
  try {
    const value = JSON.parse(text ?? "null");
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
};

/** The card as this phone keeps it, or null. */
export function cardIn(store) {
  const card = parse(store.getItem(CARD));
  return card?.name || card?.unnamed ? card : null;
}

/** Whether this phone's card is the whole one. A named card with no changes waiting is (every build before this kept it so). */
export const knowsCard = (store) => Boolean(store.getItem(CARD_READ)) || Boolean(cardIn(store)?.name && !store.getItem(CARD_CHANGES));

/** This phone's card is the whole one from here on. */
export function cardIsWhole(store) {
  store.setItem(CARD_READ, "1");
  store.removeItem(CARD_CHANGES);
}

/** What `after` changed from `before`; null for what it took away. The name only when there is one. */
export function changesOf(before, after) {
  const changes = {};
  for (const key of new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])) {
    if (key === "unnamed" || (key === "name" && !after?.name)) continue;
    const was = before?.[key] ?? null;
    const now = after?.[key] ?? null;
    if (JSON.stringify(was) !== JSON.stringify(now)) changes[key] = now;
  }
  return changes;
}

/** Keeps `card` here, not sent yet; before this phone knows the whole one, what it changed too. */
export function keepCard(store, card) {
  if (!knowsCard(store)) store.setItem(CARD_CHANGES, JSON.stringify({ ...waiting(store), ...changesOf(cardIn(store), card) }));
  store.setItem(CARD, JSON.stringify(card));
  store.removeItem(CARD_SENT);
}

/** The changes waiting; a nameless card from an earlier build is one whole change. */
const waiting = (store) => parse(store.getItem(CARD_CHANGES)) ?? changesOf(null, cardIn(store));

/** `sealed` (a card) with `changes` on top. */
export function laidOver(sealed, changes) {
  const { unnamed: _unnamed, ...card } = { ...sealed, ...changes };
  for (const key of Object.keys(card)) if (card[key] === null && key !== "picture") delete card[key];
  return { ...(card.name ? {} : { unnamed: true }), ...card, picture: card.picture ?? null };
}

/**
 * The sealed card (`sealed`, one's own newest, read just now) becomes this phone's, with what changed here
 * on top. Without changes it's already with the partner (sent); with some, it goes next.
 */
export function takeSealedCard(store, sealed) {
  const card = laidOver(sealed, waiting(store));
  const same = Object.keys(changesOf(laidOver(sealed, {}), card)).length === 0;
  store.setItem(CARD, JSON.stringify(card));
  if (same) store.setItem(CARD_SENT, "1");
  else store.removeItem(CARD_SENT);
  cardIsWhole(store);
  return card;
}

/**
 * Whether the safety code step is settled after a restore: the partner's account key is the one it was. The
 * core says so when the vault's checked pin still matches (`verified`, nothing changed); this phone's
 * Keychain does when the digits are the ones it showed before (`remembered`). Otherwise it's asked, as ever.
 */
export const safetySettled = ({ status, code, remembered }) => Boolean(status?.joined && !status.safetyChanged && !status.restoring && (status.verified || (code && remembered && code === remembered)));
