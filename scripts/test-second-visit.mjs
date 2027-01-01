// Round 12: a page that was open before asks for nothing when it's opened again. The pages' own hooks run here, with the real
// queries and the real memory of what the core said; the core and the server are counted. News of one thing asks for that thing.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { after } from "node:test";

// The phone: the app's core, which counts, and a page without a screen (nothing is drawn).
const asked = [];
let brought = 0; // items that crossed the bridge
const ears = new Map();
let store = [];
const said = (item) => structuredClone(item);
const answers = {
  configure: () => ({ joined: true }),
  status: () => ({ joined: true, unread: 0 }),
  sync: () => ({ joined: true }),
  items: ({ kinds, ids, limit, before } = {}) => {
    let found = store.filter((item) => (!kinds || kinds.includes(item.kind)) && (!ids || ids.includes(item.id)) && (!before || item.place < before));
    if (limit) found = found.slice(-limit);
    brought += found.length;
    return { items: found.map(said) };
  },
  open: ({ id }) => ((brought += 1), { item: said(store.find((item) => item.id === id) ?? { id, state: "deleted" }) }),
  sending: () => ({ items: [] }),
  badge: () => ({ count: 0 }),
  unread: () => ({ count: 0, newest: null }),
  knows: () => ({ knows: ["ask"] }),
};
const core = {
  addListener: async (name, fn) => {
    ears.set(name, [...(ears.get(name) ?? []), fn]);
    return { remove: () => ears.set(name, ears.get(name).filter((one) => one !== fn)) };
  },
};
const plugins = {
  AppCore: new Proxy(core, { get: (own, key) => own[key] ?? (key === "then" ? undefined : async (args) => (asked.push(`${key} ${args?.kinds ?? args?.id ?? ""}`.trim()), answers[key]?.(args) ?? {})) }),
  AppAuth: { sessionRead: async () => ({ session: { accessToken: "a", refreshToken: "r", deviceId: "d-1", userId: "u-1" } }), sessionWrite: async () => ({}), addListener: async () => ({ remove() {} }) },
};
const quiet = new Proxy({}, { get: (_, key) => (key === "then" ? undefined : async () => ({})) });
globalThis.testPhone = { plugin: (name) => plugins[name] ?? quiet };
const PHONE = `data:text/javascript,${encodeURIComponent('export const Capacitor = { isNativePlatform: () => true, isPluginAvailable: (name) => name === "AppCore" || name === "AppAuth", getPlatform: () => "ios", convertFileSrc: (u) => u }; export const registerPlugin = (name) => globalThis.testPhone.plugin(name); export const CapacitorHttp = {}; export const SystemBars = {}; export const WebPlugin = class {};')}`;
registerHooks({
  resolve: (name, context, next) => (name === "@capacitor/core" ? { url: PHONE, shortCircuit: true } : next(name, context)),
  load: (url, context, next) => {
    const made = next(url, context);
    return /\/src\/[^?]*\.jsx?$/.test(url) ? { ...made, source: `import.meta.env ??= {};${made.source}` } : made;
  },
});

const room = () => { const kept = new Map(); return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key), key: (n) => [...kept.keys()][n] ?? null, get length() { return kept.size; } }; };
const node = (more) => Object.assign(new EventTarget(), { nodeType: 1, nodeName: "DIV", tagName: "DIV", namespaceURI: "http://www.w3.org/1999/xhtml", style: {}, dataset: {}, childNodes: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, removeAttribute() {}, appendChild() {}, removeChild() {}, contains: () => false }, more);
const page = Object.assign(new EventTarget(), { nodeType: 9, nodeName: "#document", visibilityState: "visible", hidden: false, activeElement: null, documentElement: node(), head: node(), createElement: () => node({ ownerDocument: page }), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null });
page.body = node({ ownerDocument: page });
page.defaultView = globalThis;
const events = new EventTarget();
for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"]) globalThis[name] ??= events[name].bind(events);
Object.assign(globalThis, { window: globalThis, document: page, HTMLIFrameElement: class {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), requestAnimationFrame: (fn) => setTimeout(fn, 0), cancelAnimationFrame: clearTimeout });
for (const [name, value] of Object.entries({ localStorage: room(), sessionStorage: room(), location: new URL("capacitor://localhost/world") })) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

// The server.
const SERVER = {
  "/me/duo": { me: "a", live: true, games: {}, names: {} },
  "/me/games": { games: {} },
  "/push/status": { devices: 1, prefs: {} },
  "/session": { me: { id: "u-1", role: "a" }, partner: { id: "u-2" }, space: { id: "s-1" } },
  "/me/account": { id: "u-1", spaceId: "s-1" },
};
globalThis.fetch = async (url, { method = "GET" } = {}) => {
  const path = new URL(url, "https://x").pathname.replace(/^\/api/, "");
  asked.push(`${method} ${path}`);
  return new Response(JSON.stringify(SERVER[path] ?? {}), { status: 200, headers: { "content-type": "application/json" } });
};

const at = Date.now() - 3_600_000;
let place = 0;
const item = (kind, body = {}, more = {}) => ({ id: `${kind}-${(place += 1)}`, place, kind, state: "open", mine: false, senderId: "u-2", createdAt: at + place * 1000, sentAt: at + place * 1000, body, reactions: [], ...more });
store = [
  ...Array.from({ length: 180 }, (_, n) => item("chat", { text: `message ${n}` })),
  ...Array.from({ length: 60 }, (_, n) => item("memory", { parent: `chat-${n + 1}` })),
  ...["note", "letter", "jar", "signal", "mood", "day_answer", "milestone", "keep", "profile", "together", "meeting", "streak_fix"].flatMap((kind) => [item(kind, { text: kind, title: kind, day: "2026-12-01" }), item(kind, { text: kind, title: kind, day: "2026-12-02" })]),
  // The question game: one of theirs that waits, one that's open.
  item("ask", { question: "dp-0001", text: "their secret words", setAt: 5 }), item("ask", { question: "dp-0002", text: "their open words", setAt: 5 }), item("ask", { question: "dp-0002", text: "mine", setAt: 6 }, { mine: true }),
];

const src = (path) => import(new URL(`../src/${path}`, import.meta.url));
const react = await import("react");
const { keepCurrent } = await src("lib/firstFrame.js");
keepCurrent(); // (as in the app: the catch-up and the live connection bring what changes, lib/appLive.js)
const createElement = react.createElement ?? react.default.createElement;
const { createRoot } = await import("react-dom/client");
const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
const [chat, mail, days, account, memories, duo, play, drawn, surprises, weather, title, question, pieces, streak, live, asks] = await Promise.all(
  ["lib/chat.js", "world/mail/useMail.js", "lib/days.js", "lib/account.js", "world/chat/memories/useMemories.js", "world/play/together/useDuo.js", "world/play/playState.js", "lib/drawnScreens.js", "lib/surprises.js", "lib/weather.js", "lib/pageTitle.js", "lib/dayQuestion.js", "world/sketchbook/pieces.js", "world/streak/useStreak.js", "lib/appLive.js", "lib/useAsk.js"].map(src),
);

// What each page shows (the hooks its screens use).
const PAGES = {
  shrine: () => [chat.useChatSummary(), mail.useJarSummary(), days.useCheckin("theirs"), account.useCard(), account.usePartnerCard(), days.useSpaceValues()],
  "notes & letters": () => [mail.useMail(), mail.useJarNotes(), mail.useMyLetters(), mail.useJarSummary()],
  chat: () => [chat.useChatMessages(), chat.useSavedMessages(), chat.useNamedSignals(), account.useNames()],
  us: () => [days.useStats(), days.useCheckin("mine"), days.useCheckin("theirs"), days.useSpaceValues(), days.useDistance(), title.usePageTitle(), question.useAnswers(), question.useToday(), streak.useStreak(), weather.useWeather(), account.useCard(), account.usePartnerCard()],
  memories: () => [memories.useMemories()],
  sketchbook: () => [pieces.usePieces()],
  settings: () => [surprises.useSurprises(), days.usePrefs(), account.useAccount(), drawn.useDrawnPrefs(), drawn.useScreens()],
  play: () => [play.usePlayState()],
  questions: () => (asks.useAskReady(), [(seen.ask = asks.useAsk()), (seen.all = asks.useAnswered("all"))]),
};
const seen = {};

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
queryClient.setQueryDefaults(["session"], { queryFn: async () => SERVER["/session"], staleTime: Infinity }); // (its own is lib/session.js; who's signed in isn't what's counted here)
const root = createRoot(node({ ownerDocument: page }));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const settled = async () => {
  for (let was = -1, calm = 0; calm < 4; ) {
    await wait(25);
    calm = was === asked.length && !queryClient.isFetching() ? calm + 1 : 0;
    was = asked.length;
  }
};
const Page = ({ use }) => (use(), null);
const show = (name) => root.render(createElement(QueryClientProvider, { client: queryClient }, name && createElement(Page, { key: name, use: PAGES[name] })));
/** Most of a minute goes by. */
let later = 0;
const clock = Date.now;
Date.now = () => clock() + later;

/** Opens a page and says what it asked for (`core configure/sync/status` of the start aside). */
async function visit(name) {
  const from = asked.length;
  show(name);
  await settled();
  show(null);
  await wait(10);
  return asked.slice(from);
}
const ofItems = (list) => list.filter((one) => /^(items|open|GET|POST)\b/.test(one));

test("the first visits read the store once: what one page read, the next has", async () => {
  const first = {};
  for (const name of Object.keys(PAGES)) first[name] = await visit(name);
  for (const name of Object.keys(PAGES)) assert.ok(ofItems(first[name]).length > 0, `${name}: the counters count`);
  assert.equal(first.memories.filter((one) => one.startsWith("open ")).length, 36, "a page of memories, not all of them");
  const kinds = Object.values(first).flat().filter((one) => one.startsWith("items ")).flatMap((one) => one.slice(6).split(",")).filter((kind) => !["chat", "signal"].includes(kind));
  assert.deepEqual(kinds.filter((kind, n) => kinds.indexOf(kind) !== n), [], "no kind crossed the bridge twice");
});

for (const name of Object.keys(PAGES))
  test(`${name}, opened again: nothing is asked for`, async () => {
    later = 50_000;
    assert.deepEqual(ofItems(await visit(name)), []);
  });

test("news of one note asks for that note, and the pages have it", async () => {
  store.push(item("note", { text: "new", title: "new" }));
  const { id } = store.at(-1);
  brought = 0;
  const news = { all: false, ids: [id], kinds: ["note"] };
  for (const fn of ears.get("changed") ?? []) fn(news);
  live.reread(queryClient, news);
  await settled();
  for (const name of Object.keys(PAGES)) assert.deepEqual(ofItems(await visit(name)).filter((one) => /GET|POST/.test(one)), [], name);
  assert.ok(brought >= 1 && brought <= 2, `one note, not all of them again: ${brought}`);
  const mails = queryClient.getQueriesData({}).map(([, data]) => JSON.stringify(data ?? null));
  assert.ok(mails.some((text) => text.includes(id)), "the new note is on the page");
});

test("the question game: a covered answer never reaches a page; theirs turning up live opens the card", async () => {
  // (A sitting also joins the live connection, which the app has open anyway.)
  PAGES.sitting = () => [PAGES.questions(), (seen.sit = asks.useSitting({ set: "waiting" }))];
  await visit("sitting");
  assert.deepEqual([seen.ask.ready, seen.ask.waiting, seen.ask.both, seen.sit.cards.map((card) => card.key), seen.all.cards.map((card) => card.theirs.text)], [true, 1, 1, ["dp-0001"], ["their open words"]]);
  const pages = JSON.stringify(queryClient.getQueriesData({}).map(([key, data]) => [key, data instanceof Object && "cards" in data ? [...data.cards] : data]));
  assert.ok(pages.includes("their open words") && !pages.includes("their secret words"));
  show("sitting");
  await settled();
  const before = seen.sit.cards[0];
  assert.deepEqual([before.open, before.theirs], [false, { covered: true }]);
  store.push(item("ask", { question: "dp-0001", text: "my words", setAt: 9 }, { mine: true })); // (from this person's other phone)
  const news = { all: false, ids: [store.at(-1).id], kinds: ["ask"] };
  for (const fn of ears.get("changed") ?? []) fn(news);
  brought = 0;
  live.reread(queryClient, news);
  await settled();
  assert.deepEqual([seen.sit.cards[0].open, seen.sit.cards[0].theirs.text, seen.ask.waiting, seen.ask.both], [true, "their secret words", 0, 2]);
  assert.ok(brought <= 1, `one answer, not all of them: ${brought}`);
  show(null);
  await wait(10);
});

test("signed out: nothing of theirs is at hand any more, the next person's pages read for themselves", async () => {
  events.dispatchEvent(new Event("ilov3u:locked"));
  globalThis.dispatchEvent?.(new Event("ilov3u:locked"));
  queryClient.clear();
  store = [];
  await visit("notes & letters");
  assert.ok(!queryClient.getQueriesData({}).some(([, data]) => JSON.stringify(data ?? null).includes("note-")), "nothing left");
  await visit("questions");
  assert.deepEqual([seen.ask.ready, seen.ask.both, seen.ask.theirTurn], [true, 0, 0]);
});

after(() => {
  root.unmount();
  queryClient.clear();
  setTimeout(() => process.exit(process.exitCode ?? 0), 50).unref?.();
});
