import { useEffect, useRef, useState } from "react";
import { defaultCore } from "../../lib/core.js";
import { qrImage, scanQr, toolsAvailable } from "../../lib/tools.js";
import { haptic } from "../../lib/native.js";
import { Screen } from "./AccountGate.jsx";
import { tellStage } from "./journey/journey.js";
import { Go, Soft, Wrong } from "./journey/ui.jsx";

/** 60 digits as 12 groups of 5, the way both phones show them. */
export const groupDigits = (code) => String(code ?? "").replace(/\D/g, "").match(/.{1,5}/g) ?? [];

/**
 * The safety code (ENCRYPTION.md section 2): 60 digits made from both account keys, the same on both
 * phones. Side by side, one scans the other's code, or they read the digits to each other. A match
 * marks the partner verified, and the other phone hears it (request 445 A3: both move on). `first`: shown once after pairing, with "compare later". `title`,
 * `line` and `note`: after starting over, when it has to be checked again (AccountGate RestoringStep).
 */
export default function SafetyCode({ first = false, onDone, title = "your [safety code]", line, note }) {
  const [code, setCode] = useState(null);
  const [qr, setQr] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // request 445 A3: one scan is enough. The phone that scanned tells the other through the space (the
  // core's own "verified" message on a match); this one hears it and shows it too.
  const [theyChecked, setTheyChecked] = useState(false);
  const matched = result === "match" || theyChecked;
  useEffect(() => {
    if (matched || !code) return undefined;
    let live = true;
    const look = () =>
      defaultCore()
        .sync()
        .then((status) => {
          if (!live || !status?.verifiedByPartner) return;
          setTheyChecked(true);
          haptic("success");
          tellStage("match");
        })
        .catch(() => {});
    look();
    const timer = setInterval(look, 2500);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [matched, code]);
  // After pairing, both phones move on by themselves once it matched.
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!first || !matched || !done.current) return undefined;
    const on = setTimeout(() => done.current?.(), 1800);
    return () => clearTimeout(on);
  }, [first, matched]);

  useEffect(() => {
    let live = true;
    const core = defaultCore();
    Promise.all([core.safetyCode(), core.safetyQr(), core.status()])
      .then(async ([digits, bytes, status]) => {
        if (!live) return;
        setCode(digits);
        if (status?.verified) {
          setResult("match");
          tellStage("matched");
        } else if (status?.verifiedByPartner) setTheyChecked(true);
        const image = await qrImage({ bytes, size: 480 }).catch(() => null);
        if (live) setQr(image);
      })
      .catch((problem) => live && setError(problem?.message || "the safety code isn’t ready yet."));
    return () => {
      live = false;
    };
  }, []);

  async function scan() {
    setBusy(true);
    setError(null);
    try {
      const seen = await scanQr("Scan your partner’s safety code");
      if (!seen?.bytes) return;
      const answer = await defaultCore().verifyScan(seen.bytes);
      const match = answer?.result === "match";
      setResult(match ? "match" : "mismatch");
      haptic(match ? "success" : "warning");
      tellStage(match ? "match" : "mismatch");
    } catch (problem) {
      setError(["bad_input", "crypto", "format"].includes(problem?.code) ? "that isn’t an ilov3u safety code." : problem?.message || "that didn’t work. try again?");
    } finally {
      setBusy(false);
    }
  }

  const match = matched;
  const groups = code ? groupDigits(code) : Array(12).fill(null);
  return (
    <Screen
      act="line"
      at={first ? 5 : undefined}
      title={title}
      how="pop"
      line={line ?? "make sure it’s really them: scan side by side, or read the numbers to each other on a call. if they match, nobody is in between you."}
      busy={busy}
      foot={
        <>
          {match && onDone && <Go onClick={onDone}>{first ? "continue" : "done"}</Go>}
          {toolsAvailable() &&
            (match && onDone ? (
              !first && (
                <Soft onClick={scan} busy={busy} said="scanning…" disabled={busy || !code}>
                  scan your partner’s code
                </Soft>
              )
            ) : (
              <Go onClick={scan} busy={busy} said="scanning…" disabled={busy || !code}>
                scan your partner’s code
              </Go>
            ))}
          {!match && onDone && (
            <button type="button" className="app-signin__link" onClick={onDone} disabled={busy}>
              {first ? "compare later" : "done"}
            </button>
          )}
          {first && !match && result !== "mismatch" && <p className="app-signin__fine">it’s always in settings → space.</p>}
          {note && (
            <p className="app-signin__fine" role="status">
              {note}
            </p>
          )}
        </>
      }
    >
      {/* The code's place is kept while it's made, so nothing moves when it arrives. */}
      <div className={`jy-safety${match ? " is-match" : result ? " is-off" : ""}`}>
        {qr ? <img className="onboard__qr" src={qr} alt="The safety code as a QR code" width="156" height="156" /> : <span className="onboard__qr" aria-hidden="true" />}
        <ol className="onboard__digits" aria-label="The safety code" aria-hidden={!code || undefined} data-testid="safety-code">
          {groups.map((group, index) => (
            <li key={`${index}-${group ? "in" : "wait"}`} className={group ? "is-in" : undefined} style={{ "--i": index }}>
              {group ?? "·····"}
            </li>
          ))}
        </ol>
      </div>
      {match && (
        <p className="onboard__verdict onboard__verdict--ok" role="status">
          {result === "match" ? "it matches. it’s really them." : "your person scanned it: it matches. it’s really them."}
        </p>
      )}
      {result === "mismatch" && (
        <p className="onboard__verdict onboard__verdict--bad" role="alert">
          <b>these codes don’t match.</b> don’t share anything private until you’ve compared them in person. if they still differ, leave the space and pair again.
        </p>
      )}
      <Wrong>{error}</Wrong>
    </Screen>
  );
}
