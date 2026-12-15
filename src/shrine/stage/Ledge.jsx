// The candle and offering ledge under the caption (lists/72 "Candles" and "Offerings"; refs v7: a
// slim shelf, cream candles with a gold flame, a flower in a glass vase, a cup of tea, a "light a
// candle" pill and "1 lit today"). In the partner's shrine you light candles and leave offerings; in
// your own you see what they left and send a heart back (a thank-you, an offering accepted), or light
// one back in theirs. A candle burns for 24 hours. Each gesture tells the other at once.
import { useState } from "react";
import { CANDLES, FRAME_SPOTS, OFFERINGS } from "../../../shared/shrine.js";
import { candleAllowed, LIMITS_ON, PLUS_ON, shrineFree } from "../../../shared/limits.js";
import { addToday, CANDLES as CANDLES_TODAY, countToday, dayOf } from "../../lib/dayCounts.js";
import { openPaywall } from "../../world/plus/open.js";
import { usePaid } from "../../world/plus/usePlus.js";
import { Candle, Flame, Offering, PlusSparkle, RubyHeart } from "./art.jsx";

/** The ledge holds this many things at once (the newest); the rest stay in the space. */
const SHOWN = 7;

/**
 * The gifts hung by the frame (request 445 B2): the newest few left "by the frame"; older ones go back
 * to the ledge, so nothing left is ever hidden.
 */
export function frameGifts(ledge) {
  return (ledge?.offerings ?? []).filter((o) => o.spot === "frame").sort((a, b) => a.at - b.at).slice(-FRAME_SPOTS);
}

/** What sits on the shelf, oldest to newest; with fewer than three, a resting candle at each end. */
export function ledgeRow(ledge) {
  const hung = new Set(frameGifts(ledge).map((o) => o.id));
  const things = [
    ...(ledge?.candles ?? []).map((c) => ({ ...c, kind: "candle" })),
    ...(ledge?.offerings ?? []).filter((o) => !hung.has(o.id)).map((o) => ({ ...o, kind: "offering" })),
  ].sort((a, b) => a.at - b.at);
  const recent = things.slice(-SHOWN);
  if (recent.length >= 3) return recent;
  return [{ id: "rest-1", kind: "candle", resting: true }, ...recent, { id: "rest-2", kind: "candle", resting: true, short: true }];
}

const offeringLabel = (key) => OFFERINGS.find((o) => o.key === key)?.label ?? "a little something";

function Thing({ thing, own, onThank }) {
  const [flare, setFlare] = useState(0);
  if (thing.kind === "candle") {
    const label = thing.resting ? null : `${thing.lit ? "a lit candle" : "a candle, burnt down"}${thing.thanked ? ", thanked" : ""}`;
    const candle = <Candle lit={Boolean(thing.lit)} candle={thing.candle ?? "cream"} tall={!thing.short} />;
    if (thing.resting) return <span className="shrine-ledge__thing" data-kind="candle">{candle}</span>;
    // Every candle answers a tap (request 445 B2): its flame flares; on one's own shrine it says thank you.
    return (
      <button
        key={flare}
        type="button"
        className="shrine-ledge__thing"
        data-kind="candle"
        data-flare={flare > 0 || undefined}
        onClick={() => {
          setFlare((n) => n + 1);
          if (own && !thing.thanked) onThank(thing.id);
        }}
        aria-label={own && !thing.thanked ? `${label}. Say thank you` : label}
      >
        {candle}
        {thing.thanked && <RubyHeart className="shrine-ledge__heart" />}
      </button>
    );
  }
  const label = `${offeringLabel(thing.offering)}${thing.text ? `: ${thing.text}` : ""}${thing.accepted ? ", accepted" : ""}`;
  const art = <Offering offering={thing.offering} />;
  // A gift answers a tap too: a little wiggle (and on one's own shrine, accepting it).
  return (
    <button
      key={flare}
      type="button"
      className="shrine-ledge__thing"
      data-kind="offering"
      data-wiggle={flare > 0 || undefined}
      onClick={() => {
        setFlare((n) => n + 1);
        if (own && !thing.accepted) onThank(thing.id);
      }}
      aria-label={own && !thing.accepted ? `${label}. Accept it` : label}
    >
      {art}
      {thing.accepted && <RubyHeart className="shrine-ledge__heart" />}
    </button>
  );
}

/**
 * What to leave (request 445 B2: more to give): a candle of three kinds, or a gift (flowers, a note,
 * stickers, small charms), on the ledge or hung by the frame. Plus ones carry the gold sparkle.
 */
export function OfferingPicker({ onLeave, onLight, onClose }) {
  const [note, setNote] = useState(null);
  const [spot, setSpot] = useState("ledge");
  const plusMark = (what, key) => PLUS_ON && !shrineFree(what, key);
  return (
    <div className="shrine-offer" role="dialog" aria-label="Leave something">
      {note === null ? (
        <>
          <p className="shrine-offer__head">light a candle</p>
          <div className="shrine-offer__row">
            {CANDLES.map((c) => (
              <button key={c.key} type="button" onClick={() => onLight({ candle: c.key })} aria-label={`${c.label}${plusMark("candle", c.key) ? ", with plus" : ""}`}>
                <Candle lit candle={c.key} tall />
                <span>{c.key === "cream" ? "cream" : c.label}</span>
                {plusMark("candle", c.key) && <PlusSparkle className="shrine-plus" />}
              </button>
            ))}
          </div>
          <div className="shrine-offer__where" role="radiogroup" aria-label="Where it goes">
            <p className="shrine-offer__head">leave a little gift</p>
            {[
              ["ledge", "on the ledge"],
              ["frame", "by the frame"],
            ].map(([key, words]) => (
              <button key={key} type="button" role="radio" aria-checked={spot === key} onClick={() => setSpot(key)}>
                {words}
              </button>
            ))}
          </div>
          <div className="shrine-offer__grid">
            {OFFERINGS.filter((o) => !o.season || o.season === season()).map((o) => (
              <button key={o.key} type="button" onClick={() => (o.key === "note" ? setNote("") : onLeave({ offering: o.key, spot }))} aria-label={`${o.label}${plusMark("offering", o.key) ? ", with plus" : ""}`}>
                <Offering offering={o.key} />
                <span>{o.label}</span>
                {plusMark("offering", o.key) && <PlusSparkle className="shrine-plus" />}
              </button>
            ))}
          </div>
        </>
      ) : (
        <form
          className="shrine-offer__note"
          onSubmit={(event) => {
            event.preventDefault();
            onLeave({ offering: "note", text: note, spot });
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
  const light = run(async (choice) => {
    setOffering(false);
    const today = dayOf();
    const candleDay = countToday(CANDLES_TODAY) > 0 || (!own && lit > 0) ? today : null;
    if (!candleAllowed({ candleDay, today, paid })) return void openPaywall("candle");
    await actions.lightCandle({ candle: choice?.candle ?? CANDLES[0].key });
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
        <button type="button" className="shrine-pill" onClick={() => light()} disabled={busy}>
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
      {offering && <OfferingPicker onLeave={leave} onLight={light} onClose={() => setOffering(false)} />}
    </section>
  );
}
