// What's still missing, in one warm line: "just your note, and it can go ♡". Pure (scripts/test-missing.mjs).
/** What of `needs` is really missing: each is { at, say } or anything empty. */
export const left = (needs) => (needs ?? []).filter(Boolean);

/** `so`: what happens then ("it can go"). One, two, or many things; a need may bring its own whole line (`tell`). */
export function sentence(needs, so = "it can go") {
  const list = left(needs);
  if (!list.length) return "";
  if (list[0].tell) return list[0].tell;
  const say = list.map((need) => need.say);
  const things = say.length === 1 ? `just ${say[0]}` : `${say.slice(0, -1).join(", ")} and ${say.at(-1)}`;
  return `${things}, and ${so} ♡`;
}
