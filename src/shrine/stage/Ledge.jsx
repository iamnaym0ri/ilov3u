// The candle and offering ledge under the caption (lists/72 "Candles" and "Offerings"; refs v7: a
// slim shelf, cream candles with a gold flame, a flower in a glass vase, a cup of tea, a "light a
// candle" pill and "1 lit today"). In the partner's shrine you light candles and leave offerings; in
// your own you see what they left and send a heart back (a thank-you, an offering accepted), or light
// one back in theirs. A candle burns for 24 hours. Each gesture tells the other at once.
import { useState } from "react";
import { CANDLES, OFFERINGS } from "../../../shared/shrine.js";
import { candleAllowed, LIMITS_ON, PLUS_ON, shrineFree } from "../../../shared/limits.js";
import { addToday, CANDLES as CANDLES_TODAY, countToday, dayOf } from "../../lib/dayCounts.js";
import { openPaywall } from "../../world/plus/open.js";
import { usePaid } from "../../world/plus/usePlus.js";
import { Candle, Flame, Offering, PlusSparkle, RubyHeart } from "./art.jsx";

/** The ledge holds this many things at once (the newest); the rest stay in the space. */
const SHOWN = 7;

/** What sits on the shelf, oldest to newest; with fewer than three, a resting candle at each end. */
export function ledgeRow(ledge) {
  const things = [
    ...(ledge?.candles ?? []).map((c) => ({ ...c, kind: "candle" })),
    ...(ledge?.offerings ?? []).map((o) => ({ ...o, kind: "offering" })),
  ].sort((a, b) => a.at - b.at);
  const recent = things.slice(-SHOWN);
  if (recent.length >= 3) return recent;
  return [{ id: "rest-1", kind: "candle", resting: true }, ...recent, { id: "rest-2", kind: "candle", resting: true, short: true }];
}

const offeringLabel = (key) => OFFERINGS.find((o) => o.key === key)?.label ?? "a little something";

function Thing({ thing, own, onThank }) {
  if (thing.kind === "candle") {
    const label = thing.resting ? null : `${thing.lit ? "a lit candle" : "a candle, burnt down"}${thing.thanked ? ", thanked" : ""}`;
    const candle = <Candle lit={Boolean(thing.lit)} candle={thing.candle ?? "cream"} tall={!thing.short} />;
    if (thing.resting) return <span className="shrine-ledge__thing" data-kind="candle">{candle}</span>;
    return own && !thing.thanked ? (
      <button type="button" className="shrine-ledge__thing" data-kind="candle" onClick={() => onThank(thing.id)} aria-label={`${label}. Say thank you`}>
        {candle}
      </button>
    ) : (
      <span className="shrine-ledge__thing" data-kind="candle" role="img" aria-label={label}>
        {candle}
        {thing.thanked && <RubyHeart className="shrine-ledge__heart" />}
      </span>
    );
  }
  const label = `${offeringLabel(thing.offering)}${thing.text ? `: ${thing.text}` : ""}${thing.accepted ? ", accepted" : ""}`;
  const art = <Offering offering={thing.offering} />;
  return own && !thing.accepted ? (
    <button type="button" className="shrine-ledge__thing" data-kind="offering" onClick={() => onThank(thing.id)} aria-label={`${label}. Accept it`}>
      {art}
    </button>
  ) : (
    <span className="shrine-ledge__thing" data-kind="offering" role="img" aria-label={label}>
      {art}
      {thing.accepted && <RubyHeart className="shrine-ledge__heart" />}
    </span>
  );
}

/** The few offerings to choose from, each drawn, plus ones marked with the gold sparkle. */
export function OfferingPicker({ onLeave, onClose }) {
  const [note, setNote] = useState(null);
  return (
    <div className="shrine-offer" role="dialog" aria-label="Leave an offering">
      {note === null ? (
        <div className="shrine-offer__grid">
          {OFFERINGS.filter((o) => !o.season || o.season === season()).map((o) => (
            <button key={o.key} type="button" onClick={() => (o.key === "note" ? setNote("") : onLeave({ offering: o.key }))} aria-label={`${o.label}${!PLUS_ON || shrineFree("offering", o.key) ? "" : ", with plus"}`}>
              <Offering offering={o.key} />
              <span>{o.label}</span>
              {PLUS_ON && !shrineFree("offering", o.key) && <PlusSparkle className="shrine-plus" />}
            </button>
          ))}
        </div>
      ) : (
        <form
          className="shrine-offer__note"
          onSubmit={(event) => {
            event.preventDefault();
            onLeave({ offering: "note", text: note });
          }}
        >
          <label>
            <span>a few words, folded</span>
            <input value={note} maxLength={140} onChange={(event) => setNote(event.target.value)} autoFocus />
          </label>
          <button type="submit" className="shrine-pill">
            leave it
          </button>
        </form>
      )}
      <button type="button" className="shrine-offer__close" onClick={onClose}>
        not now
      </button>
    </div>
  );
}

/** The season's offering (one at a time): from the phone's own month. */
export function season(now = new Date()) {
  const m = now.getMonth();
  return m === 11 || m <= 1 ? "winter" : m >= 8 && m <= 10 ? "autumn" : null;
}

/**
 * The ledge. `own`: this is your shrine (thank-yous, and "light one back" in theirs); otherwise
 * you're the one lighting candles and leaving offerings here.
 */
export function Ledge({ ledge, own, name, partner, actions }) {
  const paid = usePaid();
  const [offering, setOffering] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = (fn) => async (...args) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn(...args);
    } finally {
      setBusy(false);
    }
  };
  const lit = ledge?.litToday ?? 0;
  // lists/83: a candle a day without plus, the lock screen's "light one back" included (limits on only).
  const light = run(async () => {
    const today = dayOf();
    const candleDay = countToday(CANDLES_TODAY) > 0 || (!own && lit > 0) ? today : null;
    if (!candleAllowed({ candleDay, today, paid })) return void openPaywall("candle");
    await actions.lightCandle({ candle: CANDLES[0].key });
    if (LIMITS_ON && !paid) addToday(CANDLES_TODAY);
  });
  const leave = run(async (choice) => {
    setOffering(false);
    if (LIMITS_ON && !paid && choice?.offering && !shrineFree("offering", choice.offering)) return void openPaywall("offering");
    await actions.leaveOffering(choice);
  });
  const thank = run((id) => actions.thank(id, true));
  return (
    <section className="shrine-ledge" id="shrine-ledge" aria-label={own ? `What ${partner} left for you` : `Candles and offerings for ${name}`}>
      <div className="shrine-ledge__shelf">
        {ledgeRow(ledge).map((thing) => (
          <Thing key={thing.id} thing={thing} own={own} onThank={thank} />
        ))}
      </div>
      <div className="shrine-ledge__actions">
        <button type="button" className="shrine-pill" onClick={light} disabled={busy}>
          <Flame />
          {own ? "light one back" : "light a candle"}
        </button>
        {!own && (
          <button type="button" className="shrine-pill shrine-pill--quiet" onClick={() => setOffering(true)} disabled={busy}>
            leave something
          </button>
        )}
        {lit > 0 && <span className="shrine-ledge__count">{`${lit} lit today`}</span>}
      </div>
      {offering && <OfferingPicker onLeave={leave} onClose={() => setOffering(false)} />}
    </section>
  );
}
