// Buying plus (lists/83, the intro design's PROPOSAL section 6): RevenueCat's Capacitor library in the
// app, with our own paywall and Apple's own purchase sheet. It starts with the public key GET /plus
// hands out (typed in by the owner, so it needs no new build), then logIn attaches purchases to our
// user id. Only in the simulator's plus run (`plusTest`) a stand-in plays the store: the same two plans and
// 7-day trial, and the server's development route keeps the result. Anywhere else without a key there is no
// store (NoStore): the paywall says the plans didn't load, and nobody ever sees a made-up price.
// Loaded only behind PLUS_ON (src/world/plus/PlusHost.jsx).
import { api } from "./api.js";
import { isAppShell } from "./native.js";
import { ENTITLEMENT, MEND, OFFERING, PRODUCTS } from "../../shared/plus.js";

export const BUY = /* @__PURE__ */ Object.freeze({ done: "done", cancelled: "cancelled", pending: "pending", offline: "offline", failed: "failed", already: "already", blocked: "blocked", late: "late" });
/** No store to ask yet: no key (the server wasn't reached, or has none), or not in the iPhone app. */
export class NoStore extends Error {}

/** What a store error means for the person (RevenueCat's error codes). */
export function buyOutcome(error) {
  const code = String(error?.code ?? "");
  if (error?.userCancelled || code === "1") return BUY.cancelled;
  if (code === "3") return BUY.blocked; // Screen Time doesn't allow purchases here
  if (code === "20") return BUY.pending; // Ask to Buy: a parent approves later
  if (code === "10" || code === "35") return BUY.offline;
  if (code === "6" || code === "7") return BUY.already;
  return BUY.failed;
}

/** Every mended streak this person ever bought, by the store's own numbers. */
const mendsIn = (customerInfo) => (customerInfo?.nonSubscriptionTransactions ?? []).filter((one) => one.productIdentifier === MEND).map((one) => String(one.transactionIdentifier));
const hasPlus = (customerInfo) => Boolean(customerInfo?.entitlements?.active?.[ENTITLEMENT]);
/** What the store itself says of someone's plus, in GET /plus's words (usePlus.js keeps it until the server has heard too). */
export function grantOf(customerInfo) {
  const plus = customerInfo?.entitlements?.active?.[ENTITLEMENT];
  if (!plus) return null;
  const until = plus.expirationDate ?? null;
  return { until, willRenew: plus.willRenew !== false, trialEndsAt: String(plus.periodType ?? "").toUpperCase() === "TRIAL" ? until : null };
}

// ---------- the stand-in (no key, a browser, the plus run) ----------

const pack = (type, id, price) => ({
  identifier: type === "ANNUAL" ? "$rc_annual" : "$rc_monthly",
  packageType: type,
  product: { identifier: id, price, priceString: `$${price.toFixed(2)}`, currencyCode: "USD", introPrice: { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 }, subscriptionPeriod: type === "ANNUAL" ? "P1Y" : "P1M" },
});
const postToServer = (path, body) => api(path, { method: "POST", body });
export function standIn({ post = postToServer } = {}) {
  const mends = [];
  return {
    kind: "stand-in",
    mendOffer: async () => ({ identifier: MEND, price: 0.99, priceString: "$0.99", currencyCode: "USD" }),
    mendsBought: async () => [...mends],
    async buyMend(product, ask = (words) => globalThis.confirm?.(words) ?? true) {
      if (!ask(`the test store: mend a streak for ${product.priceString}?`)) return BUY.cancelled;
      mends.push(String(mends.length + 1));
      return BUY.done;
    },
    async offering() {
      return { packages: [pack("ANNUAL", PRODUCTS.yearly, 29.99), pack("MONTHLY", PRODUCTS.monthly, 5.99)] };
    },
    async eligibility() {
      return { [PRODUCTS.yearly]: { status: 2 }, [PRODUCTS.monthly]: { status: 2 } };
    },
    // Apple's sheet, played by the web view's own confirm (OK buys, Cancel is "cancelled").
    async buy(chosen, ask = (words) => globalThis.confirm?.(words) ?? true) {
      const period = chosen.packageType === "MONTHLY" ? "month" : "year";
      if (!ask(`the test store: start ilov3u plus ${period === "year" ? "yearly" : "monthly"}, ${chosen.product?.priceString ?? ""}, with a free week?`)) return BUY.cancelled;
      await post("/plus/dev", { action: "buy", period });
      return BUY.done;
    },
    async restore() {
      const kept = await post("/plus/dev", { action: "restore" });
      return Boolean(kept?.restored);
    },
    async logIn() {},
    granted: () => null, // (the server knew before we did)
    manageUrl: () => null,
  };
}

// ---------- RevenueCat (the app, with the owner's key) ----------

async function revenueCat(key, userId) {
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  await Purchases.configure({ apiKey: key, appUserID: userId ?? undefined });
  let manage = null;
  let grant = null;
  const remember = (info) => {
    manage = info?.managementURL ?? manage;
    grant = grantOf(info);
    return info;
  };
  return {
    kind: "revenuecat",
    async offering() {
      const offerings = await Purchases.getOfferings();
      const offering = offerings?.all?.[OFFERING] ?? offerings?.current;
      return { packages: offering?.availablePackages ?? offering?.packages ?? [] }; // (the library's own word is availablePackages)
    },
    async eligibility(ids = Object.values(PRODUCTS)) {
      try {
        return await Purchases.checkTrialOrIntroductoryPriceEligibility({ productIdentifiers: ids });
      } catch {
        return {}; // unknown: no trial words (Apple's rule)
      }
    },
    async buy(chosen) {
      try {
        const { customerInfo } = await Purchases.purchasePackage({ aPackage: chosen });
        remember(customerInfo);
        return hasPlus(customerInfo) ? BUY.done : BUY.late; // (Apple took it: never "nothing was charged")
      } catch (error) {
        return buyOutcome(error);
      }
    },
    // One mended streak (round 7): bought outside any offering, straight by its product.
    async mendOffer() {
      const { products } = await Purchases.getProducts({ productIdentifiers: [MEND], type: "NON_SUBSCRIPTION" });
      return products?.find((product) => product.identifier === MEND) ?? null;
    },
    async mendsBought() {
      await Purchases.invalidateCustomerInfoCache();
      return mendsIn((await Purchases.getCustomerInfo()).customerInfo);
    },
    async buyMend(product) {
      try {
        remember((await Purchases.purchaseStoreProduct({ product })).customerInfo);
        return BUY.done;
      } catch (error) {
        return buyOutcome(error);
      }
    },
    async restore() {
      const { customerInfo } = await Purchases.restorePurchases();
      return hasPlus(remember(customerInfo));
    },
    async logIn(id) {
      if (id) remember((await Purchases.logIn({ appUserID: id }))?.customerInfo);
    },
    granted: () => grant,
    manageUrl: () => manage ?? "https://apps.apple.com/account/subscriptions",
  };
}

let store = null;
let whose = null;
/**
 * The store for this phone and this person: RevenueCat with a key in the app, the stand-in in the plus run, else
 * NoStore. A start that failed isn't kept: the next try starts again.
 */
export async function theStore({ key = null, userId = null, plusTest = false } = {}) {
  if (plusTest) return (store ??= standIn());
  if (!store) {
    if (!key || !isAppShell()) throw new NoStore("no store on this phone yet");
    store = await revenueCat(key, userId);
    whose = userId;
  }
  // Somebody else has signed in on this phone since: their purchases are theirs.
  if (userId && whose !== userId) {
    await store.logIn(userId);
    whose = userId;
  }
  return store;
}
/* global __ILOV3U_PLUS_TEST__ */
const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;
/** The same store for mending a streak (src/world/streak): its key asked of the server just then. */
export const mendStore = async (userId) => theStore({ key: (await api("/plus")).storeKey ?? null, userId, plusTest: PLUS_TEST });
export const forgetStore = () => {
  store = null;
  whose = null;
};
