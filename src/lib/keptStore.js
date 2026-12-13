// #354: a store this phone keeps for someone else. A session that simply ran out, or an account
// that's paused (#352), leaves that person's store on the phone for their next sign-in. If somebody
// else signs in there, none of it goes until they say so (AccountGate.jsx, SomeoneElsesPhone):
// "go back" ends their new session, its device row too (POST /auth/signout { undo: true }), keeps
// the store and shows the sign-in again; "erase it and carry on" erases it, as its owner's own erase
// would (their account keys stay in this phone's Keychain), and the sign-in goes on. The same person
// signing in again is never asked and loses nothing; a person who signed out left nothing to ask
// about. Nothing here says whose it was: no name, no picture.
//
// No imports: the tests read this file as it is (scripts/test-kept-store.mjs).

/** Whether the core's store (its `status()`) belongs to another account than `userId`. */
export const keptForSomeoneElse = (status, userId) => Boolean(userId && status?.accountId && status.accountId !== userId);

/** The sheet's words (the owner's, #354). */
export const SOMEONE_ELSE = Object.freeze({
  title: "this phone still keeps someone else’s ilov3u",
  line: "if you carry on, it’s erased from this phone. without their recovery code or another phone, they may not get it back.",
  back: "go back",
  erase: "erase it and carry on",
});
