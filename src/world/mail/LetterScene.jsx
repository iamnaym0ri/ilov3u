import { useRef } from "react";
import EnvelopeScene, { SoftFoot } from "./EnvelopeScene.jsx";

// Opening a letter: its envelope comes up from where it lay, the wax gives, the flap lifts, the letter rises out of the pocket and
// grows to its full size while the envelope falls away, and its words settle on the page. Closing is the way back: the letter slides
// into its pocket and the envelope goes home, open now; or closed, under its wax again, as long as it hasn't been read (it's the
// writer's own). All of that is EnvelopeScene.jsx; the envelope is the one of its paper (envelopes/letters.jsx).

/**
 * `look`: Envelope.jsx lookOf(letter). `sealed`: this is the first time it's opened, so the wax and the flap come first. `paper()`
 * draws the letter; its parts to settle one by one carry `data-settle`. `send`: it's written and goes off instead; `onSent` says when
 * it's gone. `reaction`: what the reader stuck on it.
 */
export default function LetterScene({ look, sealed = false, origin = null, paper, onShown, onOpen, send = false, onSent, reaction = null }) {
  const sheet = useRef(null);
  return (
    <EnvelopeScene kind="letter" paper={look.stock} look={look} shut={sealed} origin={origin} sheet={sheet} onShown={onShown} onOpen={onOpen} send={send} onSent={onSent} reaction={reaction}>
      <div ref={sheet} className="reveal-card">
        {paper()}
        <SoftFoot />
      </div>
    </EnvelopeScene>
  );
}
