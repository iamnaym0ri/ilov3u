// What the server may write to its logs about an error: its kind and code, nothing else.
// An error's message, stack, `params` or `cause` can carry what a person wrote (drizzle's "Failed
// query … params:" lists the bound values), a connection string or a signed URL, so none of them
// is ever logged (scripts/test-logs.mjs checks every console call in server/ and api/).

const CODE = /^[A-Za-z0-9_.-]{1,40}$/;

/** "Name code" of an error (or of its cause's code), e.g. "Error 23505"; never its message. */
export function errorLabel(error) {
  const name = typeof error?.name === "string" && CODE.test(error.name) ? error.name : "Error";
  const code = [error?.code, error?.cause?.code].find((value) => (typeof value === "string" || typeof value === "number") && CODE.test(String(value)));
  return code === undefined ? name : `${name} ${code}`;
}
