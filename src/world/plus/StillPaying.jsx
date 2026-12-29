// Delete account, first thing, only for the one who pays: Apple goes on charging for a subscription whatever happens to
// the account, so it's said before, with the way there. PLUS_ON off: nothing.
import { PLUS_ON } from "../../../shared/limits.js";
import { Group, Row } from "../me/parts.jsx";
import { MANAGE } from "./open.js";
import { usePlus } from "./usePlus.js";

/** Does Apple still mean to charge this person? (Already cancelled, it ends by itself. A payment that failed is tried again.) */
export const stillPaying = (plus) => Boolean(plus?.on && plus.by === "me" && (plus.willRenew || plus.billingIssue));

export default function StillPaying() {
  const { data: plus } = usePlus();
  if (!PLUS_ON || !stillPaying(plus)) return null;
  return (
    <Group note="Deleting your account doesn’t cancel ilov3u plus: Apple goes on charging for it until you cancel it with Apple.">
      <Row href={MANAGE} external icon="sparkle" tone="butter" label="Cancel plus with Apple" hint="in your Apple ID settings" />
    </Group>
  );
}
