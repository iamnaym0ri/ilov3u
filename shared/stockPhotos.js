// Stock photos for quiz cards come from Openverse (openverse.org). A picked photo is copied into
// our own storage and shown in a commercial app, and cards crop and shrink it, so only licences
// that allow both commercial use and changes are taken: CC0, the public domain mark, CC BY and
// CC BY-SA. No NC licences (they rule out commercial use) and no ND ones (they rule out changes),
// on the phone or the server. BY and BY-SA ask for a credit, which stays on the card: the title,
// the creator, the licence (linked) and where the photo came from.

export const STOCK_LICENSES = ["cc0", "pdm", "by", "by-sa"];

/** Openverse's own filter for "commercial use and modification allowed": the same four licences. */
export const OPENVERSE_LICENSE_TYPE = "commercial,modification";

export const isStockLicense = (license) => STOCK_LICENSES.includes(license);

/** The search parameters for one page of Openverse photos. */
export function openverseParams(q, { source, page, pageSize }) {
  return new URLSearchParams({
    q,
    page: String(page),
    page_size: String(pageSize),
    source,
    license_type: OPENVERSE_LICENSE_TYPE,
    category: "photograph",
    mature: "false",
  });
}

const DEED = {
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  pdm: "https://creativecommons.org/publicdomain/mark/1.0/",
};

/** The licence's deed, for the credit's link: the one Openverse gave, else the standard one. */
export function licenseLink(credit) {
  if (!credit || !isStockLicense(credit.license)) return null;
  if (typeof credit.licenseUrl === "string" && credit.licenseUrl.startsWith("https://creativecommons.org/")) return credit.licenseUrl;
  if (DEED[credit.license]) return DEED[credit.license];
  const version = /^\d\.\d$/.test(credit.licenseVersion ?? "") ? credit.licenseVersion : "4.0";
  return `https://creativecommons.org/licenses/${credit.license}/${version}/`;
}
