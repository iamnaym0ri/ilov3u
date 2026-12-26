// What each kind of note and letter is called, everywhere in the section.
export const NOTE_KIND = {
  note: { label: "a little note" },
  update: { label: "something new" },
  surprise: { label: "a little surprise" },
};
export const letterKind = (letter) =>
  letter.author === "mascot" ? "a note from your mascot" : letter.kind === "birthday" ? "a birthday letter" : letter.kind === "open_when" ? "an open-when letter" : "a letter";
export const letterDate = (letter) => letter.unlockAt ?? letter.createdAt;
