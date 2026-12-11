// The age question and the name after Sign in with Apple (phase 6b; ACCOUNTS.md section 8).
//
// Age: Apple's Declared Age Range where the phone has it (iOS 26; AuthPlugin.ageRange answers one
// word, "adult", "minor" or "askBirthYear", and keeps nothing of Apple's range), the birth year
// otherwise. Only the word goes to POST /account/age, and the server keeps only the date.
//
// Name: the given name Apple shares on a first sign-in prefills the name step. It stays in this
// page's memory, is never sent anywhere, and the step can be skipped.

/** The body for POST /account/age from the phone's word, or null to ask the birth year. */
export function declaredAnswer(decision) {
  return decision === "adult" || decision === "minor" ? { declared: decision } : null;
}

/** Asks the phone (`ask` answers { decision }); null where there's no app, on a decline or an error. */
export async function askDeclaredAge(ask) {
  if (!ask) return null;
  try {
    return declaredAnswer((await ask())?.decision);
  } catch {
    return null;
  }
}

/** The name Apple shared (the plugin's `appleName`), cleaned for the name field, or null. */
export function appleNameOf(answer) {
  const name = typeof answer?.appleName === "string" ? answer.appleName.replace(/\s+/g, " ").trim().slice(0, 40) : "";
  return name || null;
}
