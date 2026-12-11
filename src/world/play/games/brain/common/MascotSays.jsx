import MascotMascot from "../../../../mascot/MascotMascot.jsx";

// Mascot beside a speech bubble: the running commentary of the brain shelf's Mascot games (memory
// drawer, odd jar, herb sequence, lantern corridor). `talk` changes whenever the mascot says something
// new, so the bubble and the mascot's pose replay. Compact enough to sit above a board on a 375 pt phone.
export default function MascotSays({ children, expression = "thinking", talk = 0, size = 64 }) {
  return (
    <div className="brain-mao">
      <MascotMascot size={size} expression={expression} reactionKey={talk} />
      <p className="brain-mao__bubble" role="status" key={talk}>
        {children}
      </p>
    </div>
  );
}
