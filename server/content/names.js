// Display defaults. The server never learns anyone's name (ACCOUNTS.md decision 1: names and
// pictures live in the encrypted profile, from phase 4), so where it still words something itself
// it says what the other phone would: "your partner". How each person signs is in their sealed
// profile item, and a letter may carry its own in its sealed body (phase 4c).
export const DISPLAY = Object.freeze({
  partner: "your partner",
});
