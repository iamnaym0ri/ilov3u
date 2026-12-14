// The plus paywall's and welcome's markup (lists/83): the intro design prototype's own builders
// (prototype/js/intro.js: kinetic, paywallHTML, welcomeOpenHTML, welcomeSlideHTML), fed by the store's
// words (shared/plus.js planCards) instead of typed prices, and by the couple's own names. Loaded only
// behind PLUS_ON (PlusHost.jsx). Every
// string is our own drawing; the only outside text, the store's prices and the names, is escaped.
import { GLYPH, SCENES } from "./art.js";
import { PAYWALL, WELCOME } from "./words.js";
import { smallPrint, timeline } from "../../../shared/plus.js";

const { ic, avatar, mark } = GLYPH;
export const escape = (text) => String(text ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

/** "one tap, and they [feel it]": words (and letters for ink/type) as spans with stagger indices. */
export function kinetic(text, style, markKind) {
  const m = text.match(/^(.*?)\[(.+?)\](\S*)(.*)$/);
  const pre = m ? m[1] : text;
  const mk = m ? m[2] : "";
  const tail = m ? m[3] : "";
  const post = m ? m[4] : "";
  const chars = style === "ink" || style === "type";
  let wi = 0;
  let ci = 0;
  const word = (w) => {
    if (w === "&lt;3") return `<span class="w lt3" style="--wi:${wi++}">&lt;3</span>`;
    const inner = chars ? [...w].map((ch) => `<span class="c" style="--ci:${ci++}">${ch}</span>`).join("") : w;
    const h = `<span class="w" style="--wi:${wi++}">${inner}</span>`;
    return style === "mask" ? `<span class="wm">${h}</span>` : h;
  };
  const space = () => {
    if (chars) ci++;
    return " ";
  };
  const split = (s) => (s.trim() ? s.trim().split(/\s+/) : []);
  const out = [];
  const push = (w) => {
    if (out.length) out.push(space());
    out.push(w);
  };
  split(pre).forEach((w) => push(word(w)));
  if (mk) {
    let inner = "";
    split(mk).forEach((w, n) => {
      if (n) inner += space();
      inner += word(w);
    });
    const deco =
      markKind === "line"
        ? '<span class="ul"><svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8.6C17 3.8 30 10.4 48 6.6S82 3.2 98 7.4"/></svg></span>'
        : markKind === "swash"
          ? '<span class="mk-sw"><svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M6 27C9 19 30 15 62 14.5S138 11 170 10.5c15-.3 24 1.6 25 7.5 1 6.4-6 10.8-16 11.6-28 2.2-74 2.4-108 3.9S16 37.5 9 35C4.5 33.4 4.6 30 6 27z"/></svg></span>'
          : '<span class="hl"></span>';
    const g = `<span class="mark ${markKind}">${inner}${deco}</span>`;
    push(tail ? `<span class="nw">${g}${word(tail)}</span>` : g);
  }
  split(post).forEach((w) => push(word(w)));
  return out.join("");
}

/** The prototype's renumber: stagger indices in DOM order, the last letter of each word marked. */
export function renumber(root) {
  root.querySelectorAll(".kw").forEach((h) => {
    h.querySelectorAll(".w").forEach((w, n) => {
      w.style.setProperty("--wi", n);
      w.style.setProperty("--par", n % 2 ? 1 : -1);
    });
    const cs = [...h.querySelectorAll(".c")];
    let ci = 0;
    cs.forEach((c, n) => {
      if (n && c.parentElement !== cs[n - 1].parentElement) ci++;
      c.style.setProperty("--ci", ci++);
    });
    h.querySelectorAll(".w").forEach((w) => {
      const last = [...w.querySelectorAll(".c")].pop();
      if (last) last.classList.add("eow");
    });
    if (cs.length) cs[cs.length - 1].classList.add("last");
  });
}

/** What VoiceOver reads: no brackets, no typed <3. */
export const plain = (t) => t.replace(/[[\]]/g, "").replace(/\s*&lt;3/g, "");

/** The prototype's sample couple, in its pictures and their descriptions, as this couple. */
export const cast = (html, { me = "you", partner = "your person" } = {}) =>
  html.replace(/(?<![-#\w])mochi(?![-\w])/g, escape(partner)).replace(/(?<![-#\w])bun(?![-\w])/g, escape(me));

/** The paywall (PROPOSAL section 5), with the store's two plans; `chosen` is the picked period. */
export function paywallHTML(cards, chosen) {
  const P = PAYWALL;
  const card = cards.find((c) => c.period === chosen) ?? cards[0];
  const trial = Boolean(card?.trialDays);
  const plans = cards
    .map(
      (c) => `
      <button type="button" class="plan" role="radio" data-plan="${c.period}" aria-checked="${c.period === chosen}">
        ${c.save ? `<span class="badge">${escape(c.save)}</span>` : ""}
        <span class="pn"><span class="radio"></span>${c.period === "year" ? "yearly" : "monthly"}</span>
        <span class="price num">${escape(c.price)} <small>a ${c.period}</small></span>
        <span class="eq">${c.perMonth ? escape(c.perMonth) : "billed every month"}</span>
      </button>`,
    )
    .join("");
  const steps = timeline(card).map((s, n) => `<div class="tl ${n === 0 ? "now" : ""}"><span class="nd">${ic(["spark", "bell", "heart"][n])}</span><b>${escape(s.when)}</b><small>${escape(s.what)}</small></div>`).join("");
  return `
  <section class="page page-plan" data-id="paywall" aria-label="ilov3u plus: choose a plan or continue with free">
    <div class="pw">
      ${SCENES.paywallHero()}
      <div class="pw-head">
        <h2 class="keyword k-${P.text}"><span class="vh">${plain(P.headline)}</span><span class="kw" aria-hidden="true">${kinetic(P.headline, P.text, P.mark)}</span></h2>
        <span class="pw-both"><span class="pair">${avatar("bun")}${avatar("mochi")}</span>${P.both}</span>
      </div>
      <div class="pw-and" aria-hidden="true"><span class="rule"></span><span class="and">${P.listLabel}</span><span class="rule"></span></div>
      <div class="pw-list" aria-label="what plus adds">${P.rows.map((r, n) => `<div class="pw-row" style="--n:${n}"><span class="gt">${GLYPH.ROW_ART[r.art]}</span><span>${r.text.replace(/\[(.+?)\]/g, '<b class="unl">$1</b>')}</span></div>`).join("")}</div>
      <div class="plans" role="radiogroup" aria-label="choose a plan">${plans}</div>
      <div class="timeline" aria-label="how the free trial works" ${trial ? "" : "hidden"}>${steps}</div>
      <div class="pw-cta"><button type="button" class="btn btn-plus js-buy"><span class="bsh" aria-hidden="true"></span><span>${P.cta}</span>${mark("bm")}</button></div>
      <div class="pw-free"><button type="button" class="link-free js-free">${P.free}</button></div>
      <p class="fine">${escape(smallPrint(card))}</p>
      <div class="links">${P.links.map((l) => `<button type="button" class="js-link" data-link="${l}">${l}</button>`).join("")}</div>
    </div>
  </section>`;
}

/** The welcome's opening (PROPOSAL section 7); `restore`: the "welcome back" variant. */
export function welcomeOpenHTML({ restore = false, paired = false } = {}) {
  const words = { ...WELCOME, open: { ...WELCOME.open, sub: paired ? WELCOME.open.subPaired : WELCOME.open.sub } };
  return `
  <section class="page page-wopen${restore ? " restore" : ""}" data-id="w-open" aria-label="welcome to ilov3u plus">
    ${SCENES.welcomeOpen(words, kinetic)}
  </section>`;
}

export const SLIDES = WELCOME.slides;

/** One of the six "yours now" slides, or the summary card. */
export function welcomeSlideHTML(n) {
  const p = SLIDES[n];
  return `
  <section class="page page-w" data-id="${p.id}" aria-roledescription="welcome slide" aria-label="${n + 1} of ${SLIDES.length}: ${p.eyebrow.text}">
    <div class="stage">
      <div class="scene s-${p.scene}">${SCENES[p.scene](n + 1, PAYWALL.rows)}</div>
      <p class="vh">${p.a11y}</p>
    </div>
    <div class="copy">
      <span class="eyebrow">${ic(p.eyebrow.glyph)}${p.eyebrow.text}</span>
      <h1 class="keyword k-${p.text}"><span class="vh">${plain(p.keyword)}</span><span class="kw" aria-hidden="true">${kinetic(p.keyword, p.text, p.mark)}</span></h1>
      <div class="chips">${p.chips.map((c, i) => `<span class="chip" style="--chi:${i};--ct:${[-5, 4, -3][i]}deg">${ic(c.glyph)}${c.text}</span>`).join("")}</div>
    </div>
  </section>`;
}

export { WELCOME, PAYWALL };
