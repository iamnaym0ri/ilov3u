// The daily surprise pushes' lines (phase 6d): short, neutral nudges into the app's own screens,
// the same for everyone on a given day (engine/day.js picks three a day, seeded by the day). English
// only; at most 60 characters (a notification's title is cut there); no wellness advice and nothing
// suggestive (scripts/test-push-lines.mjs checks). Each goes to /world, or its letters, play or art
// screen (push/approved.js), with the category the planner allows there.
export const PUSH_TITLE = "ilov3u";

const note = (body) => ({ category: "note", navigate: "/world/letters", body });
const home = (body) => ({ category: "note", navigate: "/world", body });
const play = (body) => ({ category: "play", navigate: "/world/play", body });
const art = (body) => ({ category: "art", navigate: "/world/art", body });

export const PUSH_LINES = Object.freeze([
  note("Write your partner a few words today."),
  note("A small note can make a whole day."),
  note("Write two lines. That’s plenty."),
  note("Tell them one thing you noticed today."),
  note("Say it in a letter, even a tiny one."),
  note("What made you smile today? Pass it on."),
  note("A note for later: write it now, they open it then."),
  note("Send a hello. It takes a second."),
  home("Stop by your space and say hi."),
  home("Your little world for two is open."),
  home("Drop by your space for a minute."),
  home("There’s room for one more memory."),
  home("Pin something to your shrine today."),
  home("Pick a song for your partner."),
  home("Look back at a favourite moment together."),
  home("A good day to start a small tradition."),
  home("Say thank you for something small."),
  home("Check in, then carry on with your day."),
  play("A quick game together? Pick one."),
  play("Two minutes, one game, both of you."),
  play("Challenge your partner to a round."),
  play("Play something silly together today."),
  play("Who wins today? Only one way to find out."),
  play("A little game is a good excuse to say hi."),
  play("Take turns. It’s more fun than it sounds."),
  art("Doodle something and send it over."),
  art("Draw the first thing you see. Share it."),
  art("A tiny drawing says a lot."),
  art("Sketch your day in five lines."),
  art("Make something small for your partner."),
]);
