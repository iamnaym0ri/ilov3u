import { createContext, useContext } from "react";

// The two of them, as notes & letters shows them: whose face is on a stamp, whose letters are in a monogram.
// { me: { name, initial, picture }, partner: { … } }
const nobody = { name: "", initial: "", picture: null };
export const MailPeople = createContext({ me: nobody, partner: nobody });
export const useMailPeople = () => useContext(MailPeople);

export const initialOf = (name) => String(name ?? "").trim().slice(0, 1).toLowerCase();
/** Who wrote it. */
export const writerOf = (thing, people) => (thing?.from === "me" ? people.me : people.partner);
/** Both first letters, the writer's first (the monogram, the seal for two). */
export function pairOf(letter, people) {
  const [writer, reader] = letter?.from === "me" ? [people.me, people.partner] : [people.partner, people.me];
  return [initialOf(letter?.signature) || writer.initial, reader.initial];
}
