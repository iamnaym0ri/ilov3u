// Settings > ilov3u plus (lists/83, PROPOSAL section 6): whether it's on and whose it is, when it renews or
// ends, the payer's own banners (a payment problem, the free week ending), and the ways in: join, manage
// in the Apple ID settings, restore purchases. Shown only with PLUS_ON (the settings row and the route).
import { useState } from "react";
import { useAccount, useNames } from "../../lib/account.js";
import { theStore } from "../../lib/purchases.js";
import { PLUS_ON } from "../../../shared/limits.js";
import { Group, Note, Row, Screen } from "../me/parts.jsx";
import { isWaiting, keepGrant } from "./kept.js";
import { MANAGE, openPaywall, openWelcome } from "./open.js";
import { NOTES } from "./words.js";
import { usePlus } from "./usePlus.js";

/* global __ILOV3U_PLUS_TEST__ */
const PLUS_TEST = typeof __ILOV3U_PLUS_TEST__ !== "undefined" && __ILOV3U_PLUS_TEST__ === true;
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }).toLowerCase() : "");
const weekday = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { weekday: "long" }).toLowerCase() : "");

/** The words for where plus stands, for this person. */
export function plusLines(plus, partner = "your person") {
  if (!plus?.on) return { status: "you’re on free. plus is for you both, whoever pays.", banners: isWaiting() ? [NOTES.waiting] : [] };
  const status = plus.by === "partner" ? `plus is on, thanks to ${partner} ♡` : "plus is on for you both ♡";
  const banners = [];
  if (plus.billingIssue) banners.push("there’s a problem with your payment. update it in your Apple ID settings so plus stays on.");
  // A free week that was cancelled ends without a charge: it never "renews as you chose".
  if (plus.trialEndsAt) banners.push(plus.willRenew ? `your free week ends ${weekday(plus.trialEndsAt)}. after that it renews as you chose.` : `your free week runs until ${weekday(plus.trialEndsAt)}. it’s cancelled, so nothing is charged.`);
  else if (plus.endsSoon) banners.push("everything you two made with plus stays yours after it ends.");
  if (plus.both) banners.push("you both pay for plus. one of you can cancel theirs in the Apple ID settings.");
  const when = plus.until ? (plus.willRenew ? `renews ${day(plus.until)}` : `ends ${day(plus.until)}`) : "";
  return { status, when, banners };
}

export default function PlusPage() {
  const plus = usePlus();
  const account = useAccount();
  const { partner } = useNames();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!PLUS_ON) return null;
  const lines = plusLines(plus.data, partner);
  const restore = async () => {
    if (busy) return;
    setBusy(true);
    setNote("");
    try {
      const store = await theStore({ key: plus.data.storeKey, userId: account.data?.id ?? null, plusTest: PLUS_TEST });
      if (await store.restore()) {
        keepGrant(store.granted?.() ?? null);
        await plus.refetch();
        openWelcome({ restore: true });
      } else setNote(NOTES.none);
    } catch {
      setNote(NOTES.offline); // (not asked is not the same as not found)
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen title="ilov3u plus" subtitle={lines.status}>
      {lines.banners.map((words) => (
        <Note key={words}>
          {words}
        </Note>
      ))}
      <Group title="your plan">
        {plus.data.on ? (
          <Row icon="sparkle" tone="butter" label={plus.data.by === "partner" ? `${partner}’s plus` : "your plus"} detail={lines.when} />
        ) : (
          <Row onClick={() => openPaywall("settings")} icon="sparkle" tone="butter" label="Join ilov3u plus" hint="one of you pays. you both get plus." />
        )}
        {plus.data.on && plus.data.by === "me" && <Row href={MANAGE} external icon="settings" tone="lilac" label="manage your subscription" hint="change or cancel it in your Apple ID settings" />}
        <Row onClick={restore} icon="heart" tone="pink" label={busy ? "looking…" : "restore purchases"} />
      </Group>
      <Note>{note}</Note>
    </Screen>
  );
}
