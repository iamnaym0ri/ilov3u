// Which of the website's pages are published (phase 6c; server/pages.js on ilov3u.love). Since
// lists/100 B the app never opens the website for them: the privacy policy, the terms and help are
// read in the app (src/world/legal/LegalSheet.jsx), from the same text. Only where a link is
// optional (the encryption sheet, the GIF notice, Settings) does a page that isn't published yet
// have no link at all (#276).
import { useQuery } from "@tanstack/react-query";
import { api } from "./api.js";

/**
 * Which pages are published (GET /api/pages, server/pages.js pagesPublished): in production a page
 * answers 503 until the owner's legal details are set, so the app links only to published ones and
 * never opens a dead page (#281 A6). Until the answer comes, or if it can't, nothing counts as published.
 */
export function usePagesPublished() {
  const pages = useQuery({
    queryKey: ["site", "pages"],
    queryFn: () => api("/pages"),
    // They're published once and stay: kept on the phone, asked again twice a day.
    staleTime: 12 * 3600_000,
    retry: false,
  });
  const published = pages.data?.published ?? {};
  return { privacy: published.privacy === true, terms: published.terms === true, support: published.support === true };
}
