// What the server may write to its logs about an error: its kind and code, nothing else.
// An error's message, stack, `params` or `cause` can carry what a person wrote (drizzle's "Failed
// query … params:" lists the bound values), a connection string or a signed URL, so none of them
// is ever logged (scripts/test-logs.mjs checks every console call in server/ and api/).

const CODE = /^[A-Za-z0-9_.-]{1,40}$/;

/**
 * The address a request asked for, with every number, id and code in it taken out ("/api/items/:id"): an
 * item, a space or an invite can't be told from the log.
 */
export function pathLabel(path) {
  return String(path ?? "")
    .split("/")
    .map((part) => (/^[a-z][a-z.-]{0,31}$/.test(part) || !part ? part : ":id"))
    .join("/");
}

/** "Name code" of an error (or of its cause's code), e.g. "Error 23505"; never its message. */
export function errorLabel(error) {
  const name = typeof error?.name === "string" && CODE.test(error.name) ? error.name : "Error";
  const code = [error?.code, error?.cause?.code].find((value) => (typeof value === "string" || typeof value === "number") && CODE.test(String(value)));
  return code === undefined ? name : `${name} ${code}`;
}
