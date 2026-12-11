import { useEffect, useState } from "react";
import { defaultCore } from "../../lib/core.js";
import { qrImage, scanQr, toolsAvailable } from "../../lib/tools.js";
import { haptic } from "../../lib/native.js";
import { Screen } from "./AccountGate.jsx";

/** 60 digits as 12 groups of 5, the way both phones show them. */
export const groupDigits = (code) => String(code ?? "").replace(/\D/g, "").match(/.{1,5}/g) ?? [];

/**
 * The safety code (ENCRYPTION.md section 2): 60 digits made from both account keys, the same on both
 * phones. Side by side, one scans the other's code, or they read the digits to each other. A match
 * marks the partner verified. `first`: shown once after pairing, with "Compare later".
 */
export default function SafetyCode({ first = false, onDone }) {
  const [code, setCode] = useState(null);
  const [qr, setQr] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    const core = defaultCore();
    Promise.all([core.safetyCode(), core.safetyQr(), core.status()])
      .then(async ([digits, bytes, status]) => {
        if (!live) return;
        setCode(digits);
        if (status?.verified) setResult("match");
        const image = await qrImage({ bytes, size: 480 }).catch(() => null);
        if (live) setQr(image);
      })
      .catch((problem) => live && setError(problem?.message || "The safety code isn’t ready yet."));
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
      setResult(answer?.result === "match" ? "match" : "mismatch");
      haptic(answer?.result === "match" ? "success" : "warning");
    } catch (problem) {
      setError(problem?.code === "bad_input" || problem?.code === "crypto" ? "That isn’t an ilov3u safety code." : problem?.message || "That didn’t work. Try again?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      title="Your safety code"
      line="Your partner’s phone shows the same 60 digits. If they match, nobody is in between you. Compare them together, or scan your partner’s code."
    >
      {code && (
        <ol className="onboard__digits" aria-label="The safety code" data-testid="safety-code">
          {groupDigits(code).map((group, index) => (
            <li key={index}>{group}</li>
          ))}
        </ol>
      )}
      {qr && <img className="onboard__qr onboard__qr--small" src={qr} alt="The safety code as a QR code" width="180" height="180" />}
      {result === "match" && (
        <p className="onboard__verdict onboard__verdict--ok" role="status">
          Verified. The codes match.
        </p>
      )}
      {result === "mismatch" && (
        <p className="onboard__verdict onboard__verdict--bad" role="alert">
          These codes don’t match. Don’t share anything private until you’ve compared them in person. If they still differ, leave the space and pair again.
        </p>
      )}
      <div className="app-signin__form">
        {toolsAvailable() && (
          <button type="button" className="app-signin__go" onClick={scan} disabled={busy || !code}>
            {busy ? "Scanning…" : "Scan your partner’s code"}
          </button>
        )}
        {onDone && (
          <button type="button" className={first && result !== "match" ? "app-signin__link" : "app-signin__passkey"} onClick={onDone}>
            {first ? (result === "match" ? "Continue" : "Compare later") : "Done"}
          </button>
        )}
      </div>
      {first && result !== "match" && <p className="app-signin__fine">It’s always in Settings → Space.</p>}
      <p className="app-signin__error" role="alert">
        {error}
      </p>
    </Screen>
  );
}
