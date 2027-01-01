/** What a thing in the room has to know of the two of them: the feeling the cushion wears, the day on the calendar. */
export const aboutOf = (key, facts) => {
  if (key === "feel") return { feeling: facts?.felt ?? undefined };
  if (key === "began" && facts?.began) {
    const [date, month] = facts.began.words.split(" ");
    return { date, month };
  }
  return undefined;
};
