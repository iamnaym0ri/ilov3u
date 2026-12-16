// Intl's formatters are slow to make (about 0.1 to 0.7 ms each on a phone) and quick to use: one is made
// for each way of writing a date and kept. A list that writes a date on every row reads them here.
const made = new Map();

/** The Intl.DateTimeFormat for `locale` and `options`, made once. Throws as Intl does for an unknown zone. */
export function dateFormat(locale, options = {}) {
  const key = `${locale ?? ""}${JSON.stringify(options)}`;
  let format = made.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options);
    if (made.size >= 200) made.clear();
    made.set(key, format);
  }
  return format;
}
