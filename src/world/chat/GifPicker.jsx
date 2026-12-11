// The GIF picker: its own button and sheet. Trending GIFs straight away, a search that answers as
// partner A types, three columns of lightweight previews that keep their shape, more as partner A
// scrolls. GIFs come from KLIPY in direct mode (phase 6c, src/lib/gifs.js): this phone searches KLIPY
// itself with the app's key (the words never reach our server, and no customer_id goes with them),
// and the sheet says that KLIPY sees the device's network address. KLIPY's terms ask for its name in
// the search box ("Search KLIPY") and the credit under the grid.
import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, API_ORIGIN } from "../../lib/api.js";
import { gifMedia, searchGifs, talksToProduction } from "../../lib/gifs.js";
import { BRAND } from "../../../shared/brand.js";
import { ChatIcon } from "./parts.jsx";

/** What this phone says about where GIFs come from, word for word (FlowUITests and test-gifs.mjs read it). */
export const KLIPY_NOTICE = "GIFs come from KLIPY, which sees your device’s network address";
export const KLIPY_PLACEHOLDER = "Search KLIPY";

const production = () => talksToProduction(API_ORIGIN || (typeof location !== "undefined" ? location.origin : ""), BRAND.siteUrl);

const IDEAS = ["hug", "love", "cute", "miss you", "sleepy", "happy", "kiss", "cat"];

/** Three columns, each GIF going to the shortest one, so the grid stays even. */
function columns(gifs, count = 3) {
  const cols = Array.from({ length: count }, () => ({ height: 0, items: [] }));
  for (const gif of gifs) {
    const ratio = gif.preview?.width && gif.preview?.height ? gif.preview.height / gif.preview.width : 0.75;
    const col = cols.reduce((low, c) => (c.height < low.height ? c : low), cols[0]);
    col.items.push({ gif, ratio });
    col.height += ratio;
  }
  return cols;
}

export default function GifPicker({ onPick, onClose }) {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const scroller = useRef(null);
  // How to search: the app's KLIPY key (or, on a development server, its fixture). Asked each time
  // the sheet opens, kept only in memory.
  const config = useQuery({ queryKey: ["me", "chat", "klipy"], queryFn: () => api("/me/klipy"), staleTime: 10 * 60_000, retry: false, meta: { persist: false } });
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const gifs = useInfiniteQuery({
    queryKey: ["me", "chat", "gifs", term],
    queryFn: ({ pageParam = 1 }) => searchGifs({ q: term, page: pageParam }, { config: config.data, api, production: production() }),
    enabled: Boolean(config.data),
    initialPageParam: 1,
    getNextPageParam: (page) => page.next ?? undefined,
    staleTime: 10 * 60_000,
    retry: false,
    meta: { persist: false },
  });
  useEffect(() => scroller.current?.scrollTo?.({ top: 0 }), [term]);
  const list = gifs.data?.pages.flatMap((page) => page.gifs) ?? [];
  const seen = new Set();
  const unique = list.filter((gif) => !seen.has(gif.id) && seen.add(gif.id));
  const onScroll = (event) => {
    const node = event.currentTarget;
    if (gifs.hasNextPage && !gifs.isFetchingNextPage && node.scrollHeight - node.scrollTop - node.clientHeight < 400) gifs.fetchNextPage();
  };
  return (
    <div className="sheet sheet--gif" role="dialog" aria-label="GIFs">
      <div className="sheet__bar">
        <label className="gif-search">
          <ChatIcon name="search" size={18} />
          <input type="search" placeholder={KLIPY_PLACEHOLDER} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={KLIPY_PLACEHOLDER} enterKeyHint="search" autoComplete="off" />
          {query && (
            <button type="button" className="gif-search__clear" aria-label="Clear the search" onClick={() => setQuery("")}>
              <ChatIcon name="close" size={14} stroke={2.2} />
            </button>
          )}
        </label>
        <button type="button" className="sheet__close" aria-label="Close GIFs" onClick={onClose}>
          <ChatIcon name="close" size={18} />
        </button>
      </div>
      <p className="gif-notice">{KLIPY_NOTICE}</p>
      {!query && (
        <div className="gif-ideas" role="group" aria-label="Ideas">
          {IDEAS.map((idea) => (
            <button key={idea} type="button" onClick={() => setQuery(idea)}>
              {idea}
            </button>
          ))}
        </div>
      )}
      <div ref={scroller} className="gif-grid" onScroll={onScroll} aria-busy={gifs.isFetching || undefined}>
        {config.isError || gifs.isError ? (
          <p className="sheet__note">{(config.error ?? gifs.error)?.status === 503 ? "GIFs aren’t switched on yet ♡" : "GIFs couldn’t load just now. try again in a moment?"}</p>
        ) : config.isPending || gifs.isPending ? (
          <div className="gif-grid__cols" aria-hidden="true">
            {[0, 1, 2].map((c) => (
              <div key={c} className="gif-grid__col">
                {[0.8, 1.1, 0.7, 0.95].map((r, i) => (
                  <span key={i} className="gif-grid__ghost" style={{ "--r": c % 2 ? 1.6 - r : r }} />
                ))}
              </div>
            ))}
          </div>
        ) : unique.length === 0 ? (
          <p className="sheet__note">nothing for “{term}” — try another word?</p>
        ) : (
          <div className="gif-grid__cols">
            {columns(unique).map((col, c) => (
              <div key={c} className="gif-grid__col">
                {col.items.map(({ gif, ratio }) => (
                  <button key={gif.id} type="button" className="gif-grid__item" style={{ "--r": ratio }} onClick={() => onPick(gifMedia(gif, { privateMode: Boolean(config.data?.privateMode) }))} aria-label={gif.title || "a GIF"}>
                    <img src={gif.preview?.url ?? gif.still ?? gif.url} alt="" loading="lazy" decoding="async" draggable="false" referrerPolicy="no-referrer" />
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
        <p className="sheet__credit">Powered by KLIPY</p>
      </div>
    </div>
  );
}
