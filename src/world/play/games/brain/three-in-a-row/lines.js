// What Buddy (the placeholder companion) says across the board: friendly, a little cheeky.
// Placeholder lines until the companion work. Each is { text, expression } for its face.
const l = (expression, ...texts) => texts.map((text) => ({ text, expression }));

export const LINES = {
  "start-you": [
    ...l("deadpan", "You first. I’ll watch.", "Blossoms go first. Sprigs can wait."),
    ...l("curious", "Go on, then. Show me how you think."),
  ],
  "start-buddy": [
    ...l("focused", "My turn first. Don’t take it personally.", "I’ll start. The middle square looks friendly."),
    ...l("smug", "I’m going first. It’s only fair; I set up the board."),
  ],
  "start-sleepy": [
    ...l("sleepy", "I stayed up far too late… go easy on me.", "Mm. One game. Then a nap."),
  ],
  "start-focused": [
    ...l("focused", "No distractions this time.", "I’m paying attention this time."),
  ],
  think: [...l("thinking", "…", "Hm…", "Let me see…")],
  "you-quiet": [
    ...l("thinking", "Hm. An interesting choice.", "Noted.", "I see where you’re going. Possibly."),
    ...l("writing", "Writing that down."),
  ],
  "you-threat": [
    ...l("skeptical", "Two in a row. I can see that.", "That line is very obvious, you know."),
    ...l("curious", "Oh? You want that corner."),
  ],
  "you-block": [
    ...l("unimpressed", "You noticed. Annoying, but fair.", "Blocked. I’ll remember that."),
    ...l("amused", "Hm. You’re sharper than you look."),
  ],
  "you-fork": [
    ...l("surprised", "…Two lines at once. Sneaky. I like it.", "A fork. Very clever. Very rude."),
    ...l("alarmed", "Wait. Both of those?"),
  ],
  "buddy-quiet": [
    ...l("deadpan", "There.", "That one’s mine.", "A sprig here. For now."),
    ...l("conspiratorial", "Don’t mind me. Just tidying up."),
  ],
  "buddy-threat": [
    ...l("smug", "Your move. Look carefully.", "I’d be careful about that row, if I were you."),
    ...l("conspiratorial", "Something is about to happen over here."),
  ],
  "buddy-block": [
    ...l("focused", "No. I saw that one coming.", "Not that square. I’m using it."),
    ...l("smug", "Blocked. Did you think I wasn’t looking?"),
  ],
  "buddy-fork": [...l("proud", "Two ways to finish. I only need one.")],
  "buddy-win": [
    ...l("proud", "Three sprigs. Very tidy.", "I win. Rematch?"),
    ...l("smug", "Mine. Don’t sulk; it’s only a game."),
  ],
  "you-win": [
    ...l("startled", "…I wasn’t paying attention. Honest.", "Fine. You win. I’ll write it down. In small letters."),
    ...l("fond", "Well played. Truly. Don’t tell anyone I said so."),
  ],
  "you-win-sleepy": [...l("sleepy", "Mm… you won? Good. Wake me for the rematch.")],
  draw: [
    ...l("deadpan", "A draw. Acceptable.", "Nobody wins. Like most arguments."),
    ...l("amused", "A full board and no winner. Very balanced. Very boring."),
  ],
  "draw-focused": [
    ...l("fond", "A draw against me at my best. That’s… actually impressive.", "Even when I’m concentrating. Hm. I’ll keep an eye on you."),
  ],
  poke: [
    ...l("ew", "Don’t poke me. Poke the board.", "I’m thinking. Go away. Or don’t; it’s your turn."),
    ...l("shy", "…What?"),
  ],
};

/** A line for an event, varied by a counter so the same game doesn't repeat itself. */
export function lineFor(event, turn = 0) {
  const choices = LINES[event] ?? LINES["you-quiet"];
  return choices[Math.abs(turn) % choices.length];
}
