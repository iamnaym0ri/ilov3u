// Buying plus (lists/83, the intro design's PROPOSAL section 6): RevenueCat's Capacitor library in the
// app, with our own paywall and Apple's own purchase sheet. It starts with the public key GET /plus
// hands out (typed in by the owner, so it needs no new build), then logIn attaches purchases to our
// user id. Without a key (today), in a browser, or in the simulator's plus run, a stand-in plays the
// store: the same two plans and 7-day trial, and the server's development route keeps the result.
// Loaded only behind PLUS_ON (src/world/plus/PlusHost.jsx).
import { api } from "./api.js";
import { isAppShell } from "./native.js";
import { ENTITLEMENT, OFFERING, PRODUCTS } from "../../shared/plus.js";

export const BUY = /* @__PURE__ */ Object.freeze({ done: "done", cancelled: "cancelled", pending: "pending", offline: "offline", failed: "failed", already: "already" });

/** What a store error means for the person (RevenueCat's error codes). */
export function buyOutcome(error) {
  const code = String(error?.code ?? "");
  if (error?.userCancelled || code === "1") return BUY.cancelled;
  if (code === "20") return BUY.pending; // Ask to Buy: a parent approves later
  if (code === "10" || code === "35") return BUY.offline;
  if (code === "6" || code === "7") return BUY.already;
  return BUY.failed;
}

const hasPlus = (customerInfo) => Boolean(customerInfo?.entitlements?.active?.[ENTITLEMENT]);

// ---------- the stand-in (no key, a browser, the plus run) ----------

const pack = (type, id, price) => ({
  identifier: type === "ANNUAL" ? "$rc_annual" : "$rc_monthly",
  packageType: type,
  product: { identifier: id, price, priceString: `$${price.toFixed(2)}`, currencyCode: "USD", introPrice: { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 }, subscriptionPeriod: type === "ANNUAL" ? "P1Y" : "P1M" },
});
const postToServer = (path, body) => api(path, { method: "POST", body });
export function standIn({ post = postToServer } = {}) {
  return {
    kind: "stand-in",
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
    manageUrl: () => null,
  };
}

// ---------- RevenueCat (the app, with the owner's key) ----------

async function revenueCat(key, userId) {
  const { Purchases } = await import("@revenuecat/purchases-capacitor");
  await Purchases.configure({ apiKey: key, appUserID: userId ?? undefined });
  let manage = null;
  const remember = (info) => {
    manage = info?.managementURL ?? manage;
    return info;
  };
  return {
    kind: "revenuecat",
    async offering() {
      const offerings = await Purchases.getOfferings();
      return offerings?.all?.[OFFERING] ?? offerings?.current ?? { packages: [] };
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
        return hasPlus(customerInfo) ? BUY.done : BUY.failed;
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
    manageUrl: () => manage ?? "https://apps.apple.com/account/subscriptions",
  };
}

let store = null;
/** The store for this phone: RevenueCat with a key in the app, else the stand-in. */
export async function theStore({ key = null, userId = null, plusTest = false } = {}) {
  if (store) return store;
  store = key && isAppShell() && !plusTest ? await revenueCat(key, userId).catch(() => standIn()) : standIn();
  return store;
}
export const forgetStore = () => {
  store = null;
};
