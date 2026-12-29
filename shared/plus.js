// Plus (lists/83, the intro design's PROPOSAL sections 4-6): what we sell, how a store's offer turns into
// the paywall's words, and who has plus. Shared by the app (the paywall, settings) and the server (the
// RevenueCat webhook, GET /me/plus). Prices, periods and trials always come from the store, already in
// the buyer's currency: nothing here types a price in.
import { dateFormat } from "./dateFormat.js";

export const ENTITLEMENT = "plus";
export const OFFERING = "default";
export const PRODUCTS = /* @__PURE__ */ Object.freeze({ yearly: "ilov3u_plus_yearly", monthly: "ilov3u_plus_monthly" });
/** One mended streak (round 7): a consumable, bought once each. It belongs to no entitlement: it never turns plus on. */
export const MEND = "love.ilov3u.streak.mend";
/** The trial reminder goes this long before a trial ends (day 5 of 7). */
export const REMIND_BEFORE_MS = 2 * 24 * 60 * 60 * 1000;
/** "plus ends on 12 jan" shows to both of them this long before plus ends without renewing. */
export const ENDS_SOON_MS = 3 * 24 * 60 * 60 * 1000;

// ---------- the paywall's words, from the store ----------

const money = (amount, currency, locale) => {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
};

/** `amount` written the way the store wrote `like` ("29,99 €" → "2,50 €"), or null when that isn't clear. */
function written(like, amount) {
  const number = /\d[\d.,\u00a0\u202f ]*\d|\d/.exec(like ?? "")?.[0];
  if (!number) return null;
  const cents = /([.,])(\d{2})$/.exec(number);
  const [whole, part] = amount.toFixed(cents ? 2 : 0).split(".");
  if (whole.length > 3) return null; // (thousands have a sign of their own: left to the phone)
  return like.replace(number, cents ? `${whole}${cents[1]}${part}` : whole);
}

/** A package's period: "year" or "month" (from the package type, else the product's ISO period). */
export function periodOf(pack) {
  const type = String(pack?.packageType ?? "").toUpperCase();
  if (type === "ANNUAL") return "year";
  if (type === "MONTHLY") return "month";
  const iso = String(pack?.product?.subscriptionPeriod ?? "");
  if (/^P1Y$|^P12M$/.test(iso)) return "year";
  if (/^P1M$/.test(iso)) return "month";
  const id = pack?.product?.identifier;
  return id === PRODUCTS.yearly ? "year" : id === PRODUCTS.monthly ? "month" : null;
}

/**
 * The trial a product offers, in days, or 0. Only a free introductory offer counts (price 0), and only
 * when the store says this person is eligible: unknown means not eligible (Apple's rule, PROPOSAL 5.6).
 */
export function trialDays(product, eligibility) {
  const status = eligibility?.status ?? eligibility;
  const eligible = status === 2 || status === "INTRO_ELIGIBILITY_STATUS_ELIGIBLE";
  const intro = product?.introPrice;
  if (!eligible || !intro || Number(intro.price) !== 0) return 0;
  const n = Number(intro.periodNumberOfUnits ?? 1) * Math.max(1, Number(intro.cycles ?? 1));
  const unit = String(intro.periodUnit ?? "").toUpperCase();
  const days = unit === "DAY" ? n : unit === "WEEK" ? n * 7 : unit === "MONTH" ? n * 30 : 0;
  return Number.isFinite(days) && days > 0 ? days : 0;
}

/**
 * The two plan cards, yearly first and chosen: the billed price (the biggest number), and for the year
 * "$2.50 a month" (to the nearest cent, as approved) and "save 58%" (rounded down, never more than it
 * is) worked out from the store's own prices. `eligibility`: { [productId]: { status } } from the store.
 */
export function planCards(packages = [], eligibility = {}, locale = undefined) {
  const byPeriod = {};
  for (const pack of packages) {
    const period = periodOf(pack);
    if (period && !byPeriod[period]) byPeriod[period] = pack;
  }
  const cards = [];
  const monthly = byPeriod.month?.product;
  for (const period of ["year", "month"]) {
    const pack = byPeriod[period];
    if (!pack?.product) continue;
    const { product } = pack;
    const price = Number(product.price);
    const currency = product.currencyCode ?? "USD";
    const card = {
      period,
      pack,
      productId: product.identifier,
      price: product.priceString ?? money(price, currency, locale),
      trialDays: trialDays(product, eligibility[product.identifier]),
      perMonth: null,
      save: null,
    };
    if (period === "year" && Number.isFinite(price)) {
      const month = Math.round((price / 12) * 100) / 100;
      card.perMonth = `${written(product.priceString, month) ?? money(month, currency, locale)} a month`;
      const full = Number(monthly?.price) * 12;
      if (Number.isFinite(full) && full > price && monthly?.currencyCode === product.currencyCode) card.save = `save ${Math.floor((1 - price / full) * 100)}%`;
    }
    cards.push(card);
  }
  return cards;
}

/** The small print under the button, for the chosen card (Apple's 3.1.2: length, price, renewal, cancel). */
export function smallPrint(card) {
  if (!card) return "";
  const both = "one subscription covers you both.";
  if (card.trialDays > 0) {
    return `${card.trialDays} days free, then ${card.price} a ${card.period}, renewing automatically. cancel at least 24 hours before the trial ends to avoid being charged, in your Apple ID settings. ${both}`;
  }
  return `${card.price} a ${card.period}, renewing automatically until you cancel in your Apple ID settings, at least 24 hours before it renews. ${both}`;
}

/** The three-step timeline for a card with a trial: today, the reminder, the first charge. */
export function timeline(card) {
  if (!card?.trialDays) return [];
  const remind = Math.max(1, card.trialDays - 2);
  return [
    { when: "today", what: "plus for you both" },
    { when: `day ${remind}`, what: "we remind you" },
    { when: `day ${card.trialDays}`, what: `${card.price} a ${card.period}` },
  ];
}

// ---------- who has plus (the server's view) ----------

const iso = (value) => {
  const t = Date.parse(value ?? "");
  return Number.isFinite(t) ? new Date(t) : null;
};

/**
 * Someone's "plus" entitlement from RevenueCat's subscriber record (GET /v1/subscribers/{id}), as the
 * `entitlements` row keeps it. No plus entitlement: a row with nothing active.
 */
export function entitlementFrom(subscriber) {
  const ent = subscriber?.entitlements?.[ENTITLEMENT];
  if (!ent) return { product: null, store: null, sandbox: false, periodType: null, expiresAt: null, graceUntil: null, willRenew: false, billingIssueAt: null, originalTransactionId: null };
  const sub = subscriber?.subscriptions?.[ent.product_identifier] ?? {};
  const billingIssueAt = iso(sub.billing_issues_detected_at);
  return {
    product: ent.product_identifier ?? null,
    store: sub.store ?? null,
    sandbox: Boolean(sub.is_sandbox),
    periodType: sub.period_type ?? null,
    expiresAt: iso(ent.expires_date ?? sub.expires_date),
    graceUntil: iso(ent.grace_period_expires_date ?? sub.grace_period_expires_date),
    willRenew: !sub.unsubscribe_detected_at && !billingIssueAt && !sub.refunded_at,
    billingIssueAt,
    originalTransactionId: sub.original_transaction_id ?? sub.store_transaction_id ?? null,
  };
}

/**
 * Whether a kept entitlement unlocks plus now: until it expires, or through Apple's billing grace
 * period. A sandbox purchase (TestFlight, review, the simulator) unlocks a production account only if
 * that account is one we listed (`sandboxOk`).
 */
export function isActive(row, now = new Date(), { sandboxOk = false } = {}) {
  if (!row?.product) return false;
  if (row.sandbox && !sandboxOk) return false;
  const until = [row.expiresAt, row.graceUntil].map((d) => (d ? new Date(d).getTime() : NaN)).filter(Number.isFinite);
  if (!until.length) return !row.expiresAt; // a purchase with no end (none sold today) stays on
  return Math.max(...until) > now.getTime();
}

/**
 * Plus as one person sees it: theirs, or their partner's (while they share a space, and through its
 * 7 read-only days after leaving). `mine`/`theirs`: the two entitlement rows, or null.
 * -> { on, by: "me" | "partner" | null, until, willRenew, billingIssue, trialEndsAt, endsSoon, both }
 */
export function plusFor({ mine = null, theirs = null, now = new Date(), sandboxOk = () => false } = {}) {
  const me = isActive(mine, now, { sandboxOk: sandboxOk("me") }) ? mine : null;
  const them = isActive(theirs, now, { sandboxOk: sandboxOk("partner") }) ? theirs : null;
  const row = me ?? them;
  if (!row) return { on: false, by: null, until: null, willRenew: false, billingIssue: false, trialEndsAt: null, endsSoon: false, both: false };
  const until = row.expiresAt ? new Date(row.expiresAt) : null;
  const willRenew = Boolean(row.willRenew);
  return {
    on: true,
    by: me ? "me" : "partner",
    until: until?.toISOString() ?? null,
    willRenew,
    // Payment trouble is only the payer's to see (PROPOSAL 6.11).
    billingIssue: Boolean(me && row.billingIssueAt),
    trialEndsAt: me && row.periodType === "trial" && until ? until.toISOString() : null,
    endsSoon: Boolean(until && !willRenew && until.getTime() - now.getTime() <= ENDS_SOON_MS),
    // Both pay (each had subscribed before pairing): the app tells this one they can cancel theirs.
    both: Boolean(me && them),
  };
}

/** Is a trial reminder due for this row now (2 days before a trial ends, once)? */
export const trialReminderDue = (row, now = new Date()) =>
  Boolean(row?.periodType === "trial" && row.expiresAt && !row.trialRemindedAt && row.willRenew && new Date(row.expiresAt).getTime() - now.getTime() <= REMIND_BEFORE_MS && new Date(row.expiresAt).getTime() > now.getTime());

/**
 * The reminder's words (the payer only), on their own phone's day names. `quiet`: for a phone whose notifications are
 * locked, where somebody else may be looking: what it's about and what happens, and nothing of the app or the two of them.
 */
export function trialReminderWords(row, tz = "UTC", { quiet = false } = {}) {
  const day = dateFormat("en-GB", { weekday: "long", timeZone: tz }).format(new Date(row.expiresAt)).toLowerCase();
  if (quiet) return { title: "ilov3u", body: `your free week ends ${day}, then it renews. tap to change that.` };
  return { title: "your free week of plus", body: `your free week of plus ends ${day}. after that it renews as you chose. manage it any time in settings ♡` };
}
