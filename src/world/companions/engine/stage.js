// The stage: the band of screen the characters live in, its invisible levels, who is on it, the
// visits, and the one frame loop that runs them all (README.md documents every option).
import { Actor, SCORE_BUDGET_MS } from "./actor.js";
import { BusyMap } from "./busymap.js";
import { BODY_PAD, CLEAR, HARD, buildLevels, busyPoint, hardElements, hardRects, measureBand } from "./levels.js";

/** How far beyond a bubble's edges the busy map is consulted (px: half a cell). */
export const BUBBLE_PAD = 8;
import { placeSpot, readStay } from "./stay.js";
import { createTicker } from "./ticker.js";
import { localStore } from "../../../lib/deviceUser.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const between = ([lo, hi]) => lo + Math.random() * (hi - lo);

export const STAGE_DEFAULTS = {
  levels: null, // number of levels (2..6), or [{ at, from, to }], or null for as many as fit
  scale: null, // body scale; null: 0.9 on a 414 pt phone, a little less on narrower ones
  speed: 1, // time multiplier for everything the engine animates (the lab's slow motion)
  avoidText: true, // prefer spots that don't cover text, pictures or buttons
  insets: null, // { top, bottom } in px to override the measured band
  visits: {
    enabled: true,
    chance: 0.35, // chance a visit happens during a stay on home, once the cooldown has passed
    delay: [25, 80], // seconds on home before the visitor turns up
    cooldown: 20, // minutes between visits
  },
  chatGap: 14, // seconds between unprompted remarks (longer in quiet mode)
  blend: true, // cross-fade the body between poses, expressions and props (false: the lab's before/after)
  debug: false, // draws the levels
};

const VISIT_KEY = "ilov3u:companion:last-visit";
const readLastVisit = () => {
  try {
    return Number(localStore.getItem(VISIT_KEY)) || 0;
  } catch {
    return 0;
  }
};
const writeLastVisit = () => {
  try {
    localStore.setItem(VISIT_KEY, String(Date.now()));
  } catch {
    // Private mode: visits just aren't rationed across launches.
  }
};

// Where the host was, so coming back to home (or a remount) finds it where it was left.
const memory = { host: null };

export class StageSim {
  constructor({ onActors, onLayout, loadCharacter, haptic } = {}) {
    this.onActors = onActors ?? (() => {});
    this.onLayout = onLayout ?? (() => {});
    this.loadCharacter = loadCharacter ?? (async () => null);
    this.haptic = haptic;
    this.options = { ...STAGE_DEFAULTS, visits: { ...STAGE_DEFAULTS.visits } };
    this.time = 0;
    this.lively = true;
    this.name = "";
    this.birthday = false;
    this.lastAside = -Infinity;
    this.host = null;
    this.visitor = null;
    this.visit = null;
    this.actors = [];
    this.band = { top: 0, bottom: 600, left: 0, right: 375, width: 375, height: 700 };
    this.levels = [];
    this.scale = 0.9;
    this.layer = null;
    this.ticker = createTicker((dt) => this.tick(dt));
    this.ticker.block("empty");
    this.ticker.block("unmounted");
    this.scrollAt = null;
    this.relayoutAt = 0;
    this.lastAvoid = -Infinity;
    this.lastComfort = 0;
    // What is under the band (busymap.js), surveyed a little after each painted frame.
    this.map = new BusyMap();
    this.mapAt = -Infinity;
    // Everything on screen it must never stand on, as exact boxes (levels.js, hardRects).
    this.hard = { rects: [], at: -Infinity, dirty: true, els: null };
  }

  get chatGap() {
    return this.options.chatGap * (this.lively ? 1 : 1.5);
  }

  // --- Lifecycle -----------------------------------------------------------------------------------

  mount(layer) {
    this.layer = layer;
    if (this.aside) layer.dataset.aside = "now";
    this.onVisibility = () => this.ticker.block("hidden", document.hidden);
    this.onResize = () => {
      this.relayoutAt = this.time + 0.15;
      if (!this.ticker.running) this.layout();
    };
    const tops = new WeakMap();
    this.onScroll = (event) => {
      if (layer.contains?.(event.target)) return;
      this.scrolledAt = performance.now();
      this.hard.dirty = true;
      // Hidden under a sheet or a game: the page shifting about underneath doesn't matter yet.
      if (!this.ticker.running && !this.aside) return;
      // Only scrolls that move content up or down under the band count: a carousel sliding sideways
      // (home's photos) changes nothing about where things are.
      const scroller = event.target === document || event.target === document.documentElement ? document.scrollingElement : event.target;
      if (scroller && typeof scroller.scrollTop === "number") {
        const top = scroller.scrollTop;
        const was = tops.get(scroller);
        tops.set(scroller, top);
        if (was === top || (was === undefined && scroller !== document.scrollingElement && scroller.scrollLeft !== 0 && top === 0)) return;
      }
      if (this.aside) {
        clearTimeout(this.asideTimer);
        this.asideTimer = setTimeout(() => {
          this.layout();
          this.recheckAside();
        }, 700);
      }
      this.scrollAt = this.time;
      // What was under the band has moved: the map is surveyed again once the scroll settles.
      if (this.map.values) this.map.invalidate();
      // Scrolling the page (or any list on it, like the chat's) closes the tap menu.
      for (const actor of this.actors) actor.closeMenu("scroll");
    };
    // The keyboard and anything else that moves the bars (the chat's composer rides the keyboard):
    // look again at once, and again once it has settled.
    this.onViewport = () => this.relayoutSoon();
    this.bodyWatch = typeof MutationObserver === "function" ? new MutationObserver(this.onViewport) : null;
    this.bodyWatch?.observe(document.body, { attributes: true, attributeFilter: ["class", "data-page", "data-tab"] });
    // The page's content changed (data arrived, a message came in): survey it again, after a pause.
    this.contentWatch =
      typeof MutationObserver === "function"
        ? new MutationObserver((records) => {
            // Its own comings and goings (clouds, bubbles; the lab's stage lives inside the page) don't count.
            if (records.some((r) => !layer.contains(r.target))) {
              this.hard.dirty = true;
              // Added or removed elements (not just text changing): find them again.
              if (records.some((r) => r.type === "childList" && !layer.contains(r.target))) this.hard.els = null;
              this.mutatedAt = performance.now();
              this.remapSoon();
            }
          })
        : null;
    const main = document.getElementById("world-main");
    if (main) this.contentWatch?.observe(main, { childList: true, subtree: true, characterData: true });
    document.addEventListener("visibilitychange", this.onVisibility);
    addEventListener("resize", this.onResize);
    addEventListener("orientationchange", this.onResize);
    // Capture: scrolls inside any scroller (the chat's list) as well as the page's own.
    document.addEventListener("scroll", this.onScroll, { capture: true, passive: true });
    window.visualViewport?.addEventListener("resize", this.onViewport);
    document.addEventListener("focusin", this.onViewport);
    document.addEventListener("focusout", this.onViewport);
    this.onVisibility();
    this.layout();
    this.ticker.block("unmounted", false);
  }

  destroy() {
    // Not final: React's strict mode unmounts and mounts again, so this only pauses.
    this.ticker.block("unmounted", true);
    document.removeEventListener("visibilitychange", this.onVisibility);
    removeEventListener("resize", this.onResize);
    removeEventListener("orientationchange", this.onResize);
    document.removeEventListener("scroll", this.onScroll, { capture: true });
    window.visualViewport?.removeEventListener("resize", this.onViewport);
    document.removeEventListener("focusin", this.onViewport);
    document.removeEventListener("focusout", this.onViewport);
    this.bodyWatch?.disconnect();
    this.contentWatch?.disconnect();
    clearTimeout(this.remapTimer);
    for (const timer of this.timers ?? []) clearTimeout(timer);
    this.timers = [];
    this.remember();
  }

  /** Lays the band and levels out again now (if running) and once a moving bar has settled. */
  relayoutSoon() {
    if (this.ticker.running) this.relayoutAt = this.time;
    this.later([340]);
  }

  /** Real-time re-layouts (they run even while the clock is paused, so a hidden stage is ready). */
  later(delays) {
    this.timers = (this.timers ?? []).filter(Boolean);
    for (const ms of delays) {
      const timer = setTimeout(() => {
        this.timers = this.timers.filter((t) => t !== timer);
        this.layout();
      }, ms);
      this.timers.push(timer);
    }
  }

  /**
   * Partner A went to another page (README.md, "Every page"): the same stage carries on there. Its band and
   * levels come from the new page's bars (they arrive over a moment, with the page's chunk and data),
   * and once they have, the host checks it isn't standing on anything partner A might read or tap.
   */
  pageChanged() {
    for (const actor of this.actors) actor.closeMenu("away");
    this.map.invalidate();
    this.hard.dirty = true;
    this.hard.els = null;
    this.settleAfterPage();
    this.layout();
    this.later([90, 450, 1200]);
    // Once the page has arrived, a prompt look at what it is standing on (and again a beat later).
    this.pageMoveAt = this.time + 0.6;
    this.scrollAt = this.time;
    this.lastAvoid = -Infinity;
    this.lastComfort = 0;
  }

  setOptions(options = {}) {
    const prev = this.options;
    this.options = {
      ...STAGE_DEFAULTS,
      ...options,
      visits: { ...STAGE_DEFAULTS.visits, ...(options.visits ?? {}) },
    };
    if (prev.levels !== this.options.levels || prev.scale !== this.options.scale || JSON.stringify(prev.insets) !== JSON.stringify(this.options.insets)) this.layout();
  }

  setActive(active) {
    this.ticker.block("inactive", !active);
    if (active) {
      this.layout();
      this.rollVisit();
    } else {
      for (const actor of this.actors) actor.closeMenu("away");
      this.remember();
    }
  }

  setLively(lively) {
    if (this.lively === lively) return;
    this.lively = lively;
    for (const actor of this.actors) actor.settle?.();
  }

  remember() {
    const h = this.host;
    if (h && h.level != null) memory.host = { id: h.c.id, level: h.level, fx: (h.x - this.band.left) / Math.max(1, this.band.width), facing: h.facing };
  }

  // --- Layout --------------------------------------------------------------------------------------

  layout() {
    if (!this.layer) return;
    const band = measureBand(this.options.insets ?? {});
    const scale = this.options.scale ?? clamp(0.9 * (band.width / 414), 0.74, 1);
    const sizeChanged = scale !== this.scale;
    this.scale = scale;
    this.band = band;
    const tallest = Math.max(96, ...this.actors.map((a) => a.c.size.height * scale * (a.c.scale ?? 1)));
    const widest = Math.max(80, ...this.actors.map((a) => a.c.size.width * scale * (a.c.scale ?? 1)));
    // The deepest cloud on stage (measured, or estimated until it is) stays clear of the bottom bar.
    const cloud = Math.max(18, ...this.actors.map((a) => a.cloudDepth ?? a.estimatedCloud?.() ?? 18));
    let levels = buildLevels(band, {
      count: typeof this.options.levels === "number" ? this.options.levels : undefined,
      custom: Array.isArray(this.options.levels) ? this.options.levels : undefined,
      bodyWidth: widest,
      bodyHeight: tallest,
      platformDepth: cloud,
    });
    // Once the page has been surveyed, each level settles at the nearby height with the clearest
    // room on it (the gaps between cards, the margins): levels built from the page's own layout.
    levels = this.snapLevels(levels, band, { bodyWidth: widest, bodyHeight: tallest, cloud });
    const changed = levels.length !== this.levels.length || levels.some((l, i) => Math.abs(l.y - this.levels[i].y) > 1 || Math.abs(l.x0 - this.levels[i].x0) > 1 || Math.abs(l.x1 - this.levels[i].x1) > 1);
    this.levels = levels;
    // Too little room between the bars (a short screen with the keyboard up): nobody, until there is.
    const cramped = band.bottom - band.top < tallest + 40;
    if (cramped !== Boolean(this.cramped)) {
      this.cramped = cramped;
      this.ticker.block("cramped", cramped);
      if (cramped) this.layer.dataset.cramped = "";
      else delete this.layer.dataset.cramped;
    }
    if (sizeChanged) for (const actor of this.actors) actor.resize();
    // A new band (another page, the keyboard): a fresh survey of what is under it.
    const mb = this.map.band;
    if (!this.map.values || !mb || mb.top !== band.top || mb.bottom !== band.bottom || mb.left !== band.left || mb.right !== band.right) this.remap();
    if (this.aside) queueMicrotask(() => this.recheckAside());
    if (changed) {
      for (const actor of this.actors) {
        if (actor.level == null) continue;
        // Told to stay: back to its spot on the new levels (same level from the bottom, same share
        // of the width), however the screen changed.
        let spot = actor.staying && actor.spot ? placeSpot(actor.spot, levels, band) : null;
        // Staying, but its spot on this page is over what partner A is reading right now (the chat's
        // newest messages, a page's centrepiece): here it sits somewhere clear instead. Its own
        // spot is kept, so the next page puts it back there.
        if (spot && this.options.avoidText && this.spotScore(actor, spot.level, spot.x) >= 1.5) {
          const clear = this.findSpot(actor);
          if (clear) spot = { level: clear.level, x: clear.x };
        }
        const index = spot ? spot.level : Math.min(actor.level, levels.length - 1);
        const fromY = actor.y;
        actor.level = index;
        actor.y = levels[index].y;
        // A new page, or the bars moving (the keyboard): it glides to where its level is now.
        actor.glideFrom(fromY - actor.y);
        actor.x = spot ? spot.x : clamp(actor.x, levels[index].x0, levels[index].x1);
        actor.tilesDirty = true;
        actor.fadeTiles(0, true);
        actor.groundTile(true);
        actor.write(true);
      }
      this.onLayout(levels, band);
      // The bars moved or the page changed under it: a prompt look at what it now stands on.
      if (this.actors.length) this.pageMoveAt = Math.min(this.pageMoveAt ?? Infinity, this.time + 0.5);
    }
  }

  /** How busy (0..1) the spot is where this actor would stand at x on a level. */
  /**
   * How busy the spot at x on a level is, 0..4. A spot with a title, a heading, a name, a button, a
   * link, an avatar or the page's centrepiece anywhere under its body or cloud is not a spot at all:
   * 4 (README.md, "Every page": partner A never stands on those, any more than a bubble covers them).
   */
  spotScore(actor, levelIndex, x) {
    if (!this.options.avoidText) return 0;
    const level = this.levels[levelIndex];
    if (!level) return 0;
    return this.placeScore(actor, x, level.y, true);
  }

  /** The body's box (and the cloud under its feet) standing at x with its feet at y. */
  bodyRect(actor, x, y, cloud = true) {
    const depth = cloud ? Math.max(10, (actor.cloudDepth ?? actor.estimatedCloud?.() ?? 18) * 0.8) : 0;
    return { left: x - actor.w / 2, right: x + actor.w / 2, top: y - actor.h, bottom: y + depth };
  }

  /**
   * How busy a place is, 0..4 (4: something it must never stand on). `rect` may be given instead of
   * x and y (a perch's visible part). From the map where it has seen the screen; else a close look.
   */
  placeScore(actor, x, y, cloud = true, rect = null) {
    if (!this.options.avoidText) return 0;
    const r = rect ?? this.bodyRect(actor, x, y, cloud);
    if (this.hitsHard(r, BODY_PAD)) return 4;
    if (this.mapUsable()) {
      // Hard things anywhere under it, or within a few px of its edges, rule it out (the chat's
      // newest messages too: the map weighs those 3).
      const s = this.map.score(r, BODY_PAD);
      if (s.hard >= HARD) return 4;
      // Over any real share of text (more than a corner of a line: what partner A reads) it is not clear
      // room, however light the rest.
      return s.text > 0.06 ? Math.max(s.busy, CLEAR) : Math.min(s.busy, CLEAR - 0.01);
    }
    const check = this.bubbleCheck(r, { close: true });
    return check.hard >= HARD ? 4 : check.busy;
  }

  /** Can it get from one place to another without passing over anything it must never cover? */
  pathClear(actor, x0, y0, x1, y1) {
    if (!this.options.avoidText) return true;
    const a = this.bodyRect(actor, x0, y0);
    const b = this.bodyRect(actor, x1, y1);
    // A hop to another level rises above the higher of the two on its way (its jump height, and a
    // little for the stretch on take-off).
    const arc = Math.abs(y1 - y0) > 1 ? ((actor.m?.jumpHeight ?? 34) + 12) * (actor.scale ?? 1) : 0;
    const span = { left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top) - arc, bottom: Math.max(a.bottom, b.bottom) };
    // Against the exact boxes only (cheap; the map's hard cells are the same things, sampled).
    return !this.hitsHard(span, BODY_PAD);
  }

  /**
   * A new page (or the first appearance): off at once, back as soon as the page has arrived and
   * its spot is seen to be clear (or somewhere else that is; README.md, "Every page"). Nobody is
   * ever seen standing on a page that hasn't been looked at. A visit in progress ends quietly.
   */
  settleAfterPage() {
    if (typeof requestAnimationFrame !== "function" || !this.options.avoidText) return;
    if (this.visit) this.endVisit(true);
    this.pageAt = performance.now();
    this.stillLook = null;
    this.setAside(true, { now: true, why: "page" });
  }

  /**
   * Has the page stopped moving into place? Cards sliding in (CSS, or a script) move their titles
   * without any change to the page for the stage to see: no entrance animation still running on
   * it, and everything it must never stand on where it was a tenth of a second ago.
   */
  pageStill(t = performance.now()) {
    if (typeof document === "undefined") return true;
    const main = document.getElementById("world-main");
    for (const a of document.getAnimations?.() ?? []) {
      if (a.playState !== "running") continue;
      const target = a.effect?.target;
      if (!target || !main?.contains(target) || this.layer?.contains(target)) continue;
      // Endless ones are decoration (a floating heart), not a page arriving.
      const timing = a.effect.getComputedTiming?.();
      if (!timing || !Number.isFinite(timing.endTime)) continue;
      return false;
    }
    const last = this.stillLook;
    if (last && t - last.at < 100) return false;
    const rects = hardRects(this.band, 0, this.hardEls());
    this.stillLook = { at: t, rects };
    if (!last || last.rects.length !== rects.length) return false;
    return rects.every((r, i) => {
      const o = last.rects[i];
      return Math.abs(r.left - o.left) < 1 && Math.abs(r.top - o.top) < 1 && Math.abs(r.right - o.right) < 1 && Math.abs(r.bottom - o.bottom) < 1;
    });
  }

  /** The exact boxes of everything it must never stand on, read again when stale (cheap). */
  hardList() {
    // Changed since (a mutation, a scroll, a new page): read again now, before it is painted.
    if (this.hard.dirty) this.readHard();
    return this.hard.rects;
  }

  readHard() {
    if (!this.band) return;
    this.hard.rects = hardRects(this.band, 60, this.hardEls());
    this.hard.at = performance.now();
    this.hard.dirty = false;
  }

  /**
   * Things can also move with nothing changing in the page (an animation, a picture arriving): the
   * boxes are read again every second (every tenth of one just after a new page), just after a
   * frame is painted, when that costs least (like the busy map's survey).
   */
  refreshHardSoon() {
    const now = performance.now();
    const every = now < (this.hard.closeUntil ?? 0) ? 100 : 1000;
    if (this.hardQueued || now - this.hard.at < every) return;
    this.hardQueued = true;
    setTimeout(() => {
      this.hardQueued = false;
      this.readHard();
    }, 0);
  }

  /** The page's elements to measure (found again only when elements come or go). */
  hardEls() {
    this.hard.els ??= hardElements();
    return this.hard.els;
  }

  /** Does a rect touch anything it must never stand on (within `pad` px)? */
  hitsHard(r, pad = 0) {
    for (const h of this.hardList()) {
      if (r.right + pad > h.left && r.left - pad < h.right && r.bottom + pad > h.top && r.top - pad < h.bottom) return true;
    }
    return false;
  }

  /**
   * The rule that must never break (README.md, "Every page"): a character seen on stage is never on
   * a title, a heading, a name, a button, a link, an avatar or a `-never` area. Every frame, against
   * their exact boxes; whatever put it there (the page arriving or shifting under it, a drop, a
   * visit), it goes at once: faded over to clear room, or a perch, or the stage steps aside.
   */
  guard() {
    if (!this.options.avoidText || this.aside || !this.band) return;
    // Not while the page is still moving under it (a scroll): once it settles.
    if (this.scrolledAt != null && performance.now() - this.scrolledAt < 250) return;
    for (const actor of this.actors) {
      if (actor.opacity < 0.05 || actor.opacityTarget === 0 || actor.gone || actor.leavingAt != null || actor.leaving) continue;
      // Being carried, or partner A has its menu open: partner A's to decide; it looks again when partner A is done.
      if (actor.mode === "held" || actor.pointer?.picked || actor.menu) continue;
      // Where it is drawn (a glide or a little hop on the way included).
      const drawnY = actor.y + (actor.glideY ?? 0) - (actor.hopY ?? 0);
      const r = actor.perched ? this.perchShown(actor) : this.bodyRect(actor, actor.x, drawnY, actor.level != null);
      if (!this.hitsHard(r)) continue;
      if (actor === this.visitor) {
        // A visitor just goes (fading where it is: walking off would cross it).
        if (this.visit) this.endVisit(false, { quick: true });
        else actor.interrupt([{ type: "leave", fade: true }]);
        continue;
      }
      if (this.visit) this.endVisit(false, { quick: true });
      this.escape(actor);
    }
  }

  /** Off something it must never cover, now: clear room, else a perch, else aside. */
  escape(actor) {
    const spot = this.clearSpot(actor);
    const perch = spot ? null : this.findPerch(actor);
    if (!spot && !perch) {
      // Nowhere yet (or the screen not looked at yet): aside (at once) until there is room.
      this.setAside(true, { now: true });
      return;
    }
    this.lastAvoid = this.time;
    const to = spot ? { level: spot.level, x: spot.x } : { perch };
    actor.interrupt([{ type: "fade", fast: true, ...to }, { type: "rest" }]);
  }

  /**
   * Somewhere clear on a level: no hard thing under it and mostly paper (busy below CLEAR), the
   * clearest and nearest first. `{ level, x, busy }`, or null.
   */
  clearSpot(actor) {
    if (!this.mapUsable()) return null;
    let best = null;
    for (let i = 0; i < this.levels.length; i++) {
      const level = this.levels[i];
      for (let x = level.x0; x <= level.x1 + 0.1; x += 8) {
        const busy = this.placeScore(actor, x, level.y);
        if (busy >= CLEAR) continue;
        const cost = busy * 2 + (actor.level != null ? Math.abs(x - actor.x) / this.band.width * 0.4 + (i === actor.level ? 0 : 0.15) : i * 0.05);
        if (!best || cost < best.cost) best = { level: i, x, busy, cost };
      }
    }
    return best;
  }

  /**
   * A perch for a page with no clear room (README.md, "Every page"): peeking in from the left or
   * right edge of the screen, partly tucked past it, at any level's height; or, where the band ends
   * at the tab bar (drawn above the stage), its top half showing over the tab bar at a corner. Only
   * what shows counts, and that must be clear too. `{ x, y, busy, kind }` or null.
   */
  findPerch(actor) {
    if (!this.mapUsable()) return null;
    const band = this.band;
    const { w, h } = actor;
    const tuck = w * 0.32; // how much of it hides past the edge
    const options = [];
    for (const level of this.levels) {
      options.push({ x: band.left - tuck + w / 2, y: level.y, kind: "edge-left" });
      options.push({ x: band.right + tuck - w / 2, y: level.y, kind: "edge-right" });
    }
    if (band.bottomEdge === "tabs" || band.bottomEdge === "screen") {
      const y = band.bottom + h * 0.45;
      options.push({ x: band.left + w * 0.55, y, kind: "tabs-left", below: true });
      options.push({ x: band.right - w * 0.55, y, kind: "tabs-right", below: true });
      options.push({ x: band.left - tuck + w / 2, y, kind: "tabs-left-edge", below: true });
      options.push({ x: band.right + tuck - w / 2, y, kind: "tabs-right-edge", below: true });
    }
    let best = null;
    for (const o of options) {
      const r = this.bodyRect(actor, o.x, o.y, !o.below);
      // What shows: inside the band.
      const shown = { left: Math.max(r.left, band.left), right: Math.min(r.right, band.right), top: Math.max(r.top, band.top), bottom: Math.min(r.bottom, band.bottom) };
      if (shown.right - shown.left < 8 || shown.bottom - shown.top < 20) continue;
      const busy = this.placeScore(actor, 0, 0, false, shown);
      if (busy >= CLEAR) continue;
      if (!best || busy < best.busy) best = { ...o, busy };
    }
    return best;
  }

  // --- The busy map (busymap.js) ---------------------------------------------------------------------

  /**
   * Moves each level up to 48 px to the height where the clearest place on it is clearer by a good
   * margin, keeping levels at least 60 px apart and inside the band. Only with a whole, current map
   * (and never with the lab's own levels); the same map always gives the same levels, so laying out
   * again doesn't shuffle anyone.
   */
  snapLevels(levels, band, { bodyWidth, bodyHeight, cloud }) {
    const map = this.map;
    const mb = map.band;
    if (!map.complete || !mb || mb.top !== band.top || mb.bottom !== band.bottom || this.options.levels != null || this.options.avoidText === false) return levels;
    const w = bodyWidth * 0.8;
    const h = bodyHeight * 0.92;
    const yMin = band.top + bodyHeight + 14;
    const yMax = band.bottom - cloud - 6;
    const clearest = (level, y) => {
      let least = Infinity;
      for (let x = level.x0; x <= level.x1 + 0.1; x += 16) {
        const s = map.score({ left: x - w / 2, right: x + w / 2, top: y - h, bottom: y + Math.max(10, cloud * 0.8) });
        least = Math.min(least, s.hard >= 4 ? 4 : s.busy);
      }
      return least;
    };
    const out = [];
    let above = Infinity; // the next level up must be at least 60 px above this one
    for (const level of [...levels].sort((a, c) => c.y - a.y)) {
      const top = Math.min(yMax, above - 60);
      let pick = null;
      for (let dy = 0; dy <= 48; dy = dy > 0 ? -dy : 8 - dy) {
        const y = level.y + dy;
        if (y < yMin || y > top) {
          if (dy < -48) break;
          continue;
        }
        const v = clearest(level, y);
        if (!pick || v < pick.v - (pick.y === level.y ? 0.15 : 0.02)) pick = { y, v };
        if (dy < -48) break;
      }
      if (!pick) continue;
      out.push({ ...level, y: pick.y });
      above = pick.y;
    }
    return out.map((level, i) => ({ ...level, id: i }));
  }

  /** Enough of the band surveyed to judge where to stand (every 2nd cell both ways). */
  mapUsable() {
    return Boolean(this.map.values) && this.map.coverage >= 0.24;
  }

  /** Starts surveying the band afresh (a new page or band, the end of a scroll, new content). */
  remap() {
    if (!this.layer || this.options.avoidText === false) return;
    this.map.reset(this.band);
    this.mapAt = this.time;
    this.mapReadyFired = false;
    this.mapRefreshed = false;
  }

  /**
   * Content changed in place: survey it again once it has been still a moment, keeping what is
   * known meanwhile (at most every 15 s: home's carousel and the like change all the time).
   */
  remapSoon() {
    clearTimeout(this.remapTimer);
    this.remapTimer = setTimeout(() => {
      if (!this.map.values) return;
      // A page still arriving (its data, its pictures) is looked at again promptly; after that,
      // content that keeps changing is looked at again at most every 10 s.
      const fresh = this.time - this.mapAt < 8 && !this.mapRefreshed;
      if (!fresh && this.time - (this.lastRefresh ?? -Infinity) < 15) return this.remapSoon();
      if (!this.map.done) return this.remapSoon();
      this.lastRefresh = this.time;
      if (fresh) this.mapRefreshed = true;
      this.map.refresh();
    }, 700);
  }

  /**
   * Surveys a slice of the map right after this frame is painted (style and layout are fresh then,
   * so the hit tests force nothing), about 2 ms at a time. Never while partner A scrolls.
   */
  surveyMap() {
    if (this.surveyQueued || !this.map.values || this.map.done) return;
    // Not while partner A scrolls (real time: the stage's own clock is paused while it is aside).
    if (this.scrolledAt != null && performance.now() - this.scrolledAt < 700) return;
    this.surveyQueued = true;
    setTimeout(() => {
      this.surveyQueued = false;
      if (!this.map.values || this.map.done || !this.layer) return;
      const finished = this.map.survey(performance.now() + 1.5, busyPoint);
      // The whole screen seen: lay the levels out again on it (snapLevels).
      if (finished) {
        if (this.ticker.running) this.relayoutAt = this.time;
        else this.layout();
        if (this.aside) this.recheckAside();
      }
      // The first complete map of this screen: a look at where it stands, now it can see properly.
      if (!this.mapReadyFired && this.map.complete) {
        this.mapReadyFired = true;
        this.lastComfort = 0;
      }
    }, 0);
  }

  /**
   * What a speech bubble at `rect` would cover: `{ busy, hard }` (hard >= HARD: a title, a heading,
   * a button or a link, which a bubble never covers). From the finished map, or else a close look.
   */
  bubbleCheck(rect, { close = false } = {}) {
    if (this.options.avoidText === false) return { busy: 0, hard: 0 };
    // The exact boxes of titles, buttons, links… (the same ones the body keeps off): nothing can
    // slip between samples, even a title row just under the bottom edge.
    const exact = this.hitsHard(rect, close ? 2 : BUBBLE_PAD) ? HARD : 0;
    if (this.map.done) {
      // Cells within half a cell of the edges count too (the chat's newest messages, text).
      const s = this.map.score(rect, close ? 0 : BUBBLE_PAD);
      return { busy: s.busy, hard: Math.max(exact, s.hard) };
    }
    // Before the map is done, a close look: 6 × 4 points, the outer ones 3 px inside the edges.
    let sum = 0;
    let hard = exact;
    const xs = 6;
    const ys = 4;
    for (let i = 0; i < xs; i++) {
      for (let j = 0; j < ys; j++) {
        const x = rect.left + 3 + (i / (xs - 1)) * (rect.right - rect.left - 6);
        const y = rect.top + 3 + (j / (ys - 1)) * (rect.bottom - rect.top - 6);
        const v = busyPoint(x, y);
        sum += v;
        if (v > hard) hard = v;
      }
    }
    return { busy: sum / (xs * ys), hard };
  }

  /** The best place to stand right now: clear of text, low-ish, a little random. */
  findSpot(actor, { prefer } = {}) {
    // Clear room where the screen has been looked at (README.md, "Every page").
    const clear = this.clearSpot(actor);
    if (clear) return clear;
    let best = null;
    // With the busy map: every place on every level (every 8 px), weighed.
    if (this.mapUsable()) {
      for (let i = 0; i < this.levels.length; i++) {
        const level = this.levels[i];
        for (let x = level.x0; x <= level.x1 + 0.1; x += 8) {
          const cost = this.spotScore(actor, i, x) * 2 + (i / this.levels.length) * 0.35 + Math.random() * 0.1 + (prefer != null && i !== prefer ? 0.3 : 0);
          if (!best || cost < best.cost) best = { level: i, x, cost };
        }
      }
      if (best) return best;
    }
    // Round the levels (lowest first) a spot at a time, within the same time budget as a move.
    const deadline = performance.now() + SCORE_BUDGET_MS * 1.5;
    let scored = 0;
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < this.levels.length; i++) {
        if (scored >= 4 && performance.now() > deadline) return best;
        const level = this.levels[i];
        const x = level.x0 + ((k + 0.25 + Math.random() * 0.5) / 4) * (level.x1 - level.x0);
        const cost = this.spotScore(actor, i, x) * 2 + (i / this.levels.length) * 0.35 + Math.random() * 0.3 + (prefer != null && i !== prefer ? 0.3 : 0);
        scored++;
        if (!best || cost < best.cost) best = { level: i, x, cost };
      }
    }
    return best ?? { level: 0, x: (this.band.left + this.band.right) / 2 };
  }

  // --- Who is on stage -----------------------------------------------------------------------------

  publish() {
    this.actors = [this.host, this.visitor].filter(Boolean);
    this.ticker.block("empty", this.actors.length === 0);
    this.onActors(this.actors);
  }

  /**
   * Sets who lives here (a normalised character, or null for nobody). The first one fades in where
   * it was last left (or somewhere clear); a new pick drops in from the top onto a cloud.
   */
  setHost(character, { entrance } = {}) {
    if (this.host?.c === character) return;
    const old = this.host;
    if (this.visit) this.endVisit(true);
    if (old) {
      old.opacityTarget = 0;
      old.opacityRate = 5;
      old.fadeTiles(0);
      old.leavingAt = this.time + 0.25;
    }
    if (!character) {
      this.host = null;
      setTimeout(() => this.publish(), 260);
      return;
    }
    const actor = new Actor(this, character, { role: "host" });
    this.host = actor;
    this.layout();
    actor.resize();
    const remembered = memory.host?.id === character.id ? memory.host : null;
    const how = entrance ?? (old ? "drop" : "appear");
    // Told to stay last time (kept on this phone): it is on its spot, and stays.
    const stay = readStay(character.id);
    const spot = stay && placeSpot(stay, this.levels, this.band);
    if (spot) {
      actor.staying = true;
      actor.spot = stay;
      actor.view.set({ staying: true });
      if (remembered) {
        actor.facing = remembered.facing ?? 1;
        actor.turn = actor.facing;
        actor.view.set({ facing: actor.facing });
      }
      const level = this.levels[spot.level];
      if (how === "drop" && !remembered && level && this.pathClear(actor, spot.x, this.band.top, spot.x, level.y)) actor.dropIn(spot.level, spot.x);
      else actor.placeAt(spot.level, spot.x);
      if (!remembered) actor.plan.push({ type: "wait", seconds: [1.1, 1.6] }, { type: "call", fn: (a) => a.greet() });
    } else if (remembered && this.levels[remembered.level]) {
      actor.facing = remembered.facing ?? 1;
      actor.turn = actor.facing;
      actor.view.set({ facing: actor.facing });
      actor.placeAt(remembered.level, this.band.left + remembered.fx * this.band.width);
    } else {
      const clear = this.findSpot(actor);
      // Dropping in from the top passes over the whole height of the screen: only where all of
      // that is clear; otherwise it fades in where it lands.
      const level = this.levels[clear.level];
      if (how === "drop" && level && this.pathClear(actor, clear.x, this.band.top, clear.x, level.y)) actor.dropIn(clear.level, clear.x);
      else actor.placeAt(clear.level, clear.x);
      actor.plan.push({ type: "wait", seconds: [1.1, 1.6] }, { type: "say", topics: null, line: null });
      // Says hello a beat after arriving.
      actor.plan[1] = { type: "call", fn: (a) => a.greet() };
    }
    // Start its day (a remembered or staying host too: until now it waited forever on arrival).
    if (actor.mode === "rest") actor.until = 0;
    // Its first appearance: only once the page has been seen to be clear where it stands.
    if (!old) this.settleAfterPage();
    if (old) setTimeout(() => this.publish(), 260);
    else this.publish();
    this.rollVisit();
  }

  // --- Visits --------------------------------------------------------------------------------------

  /** Once per stay on home: maybe someone drops by later. */
  rollVisit() {
    const v = this.options.visits;
    this.visitAt = null;
    if (!v.enabled || !this.host || this.visit) return;
    if (Date.now() - readLastVisit() < v.cooldown * 60_000) return;
    if (Math.random() >= v.chance) return;
    this.visitAt = this.time + between(v.delay);
  }

  /** Brings a visitor now (the lab, or when the roll says so). `id` picks who; otherwise random. */
  async startVisit(id) {
    if (!this.host || this.visit || this.pendingVisit) return false;
    this.pendingVisit = true;
    try {
      const pick = id ?? (await this.pickVisitorId?.(this.host.c.id));
      if (!pick || pick === this.host.c.id) return false;
      const character = await this.loadCharacter(pick);
      if (!character || !this.host || this.visit) return false;
      this.beginVisit(character);
      return true;
    } finally {
      this.pendingVisit = false;
    }
  }

  beginVisit(character) {
    const host = this.host;
    if (!host || host.level == null || host.mode === "held" || host.mode === "air" || host.menu) {
      // Try again shortly: partner A is busy carrying it about.
      this.visitAt = this.time + 4;
      this.queuedVisitor = character;
      return;
    }
    writeLastVisit();
    const visitor = new Actor(this, character, { role: "visitor" });
    this.visitor = visitor;
    visitor.resize();
    const level = this.levels[host.level];
    const gap = (host.w + visitor.w) / 2 + 6 * this.scale;
    const roomLeft = host.x - level.x0;
    const roomRight = level.x1 - host.x;
    let side = roomLeft >= roomRight ? -1 : 1;
    // Both sides have room: the visitor comes on whichever is clearer of what partner A reads.
    if (roomLeft >= gap && roomRight >= gap && this.options.avoidText) {
      const busyLeft = this.spotScore(host, host.level, host.x - gap);
      const busyRight = this.spotScore(host, host.level, host.x + gap);
      if (Math.abs(busyLeft - busyRight) > 0.1) side = busyLeft < busyRight ? -1 : 1;
    }
    // Make room if the host is too near the end it will be visited from (unless it was told to
    // stay: then the visitor comes as close as there is room for).
    let hostX = host.x;
    if (!host.staying) {
      if (side < 0 && roomLeft < gap) hostX = Math.min(level.x1, level.x0 + gap);
      if (side > 0 && roomRight < gap) hostX = Math.max(level.x0, level.x1 - gap);
    }
    const meetX = host.staying ? clamp(hostX + side * gap, level.x0, level.x1) : hostX + side * gap;
    // A visit is two of them side by side, by the same rule as one (README.md, "Every page"): both
    // on clear room (nothing they must never cover, not mostly text), the host's step aside by a
    // clear way; or not yet (the visitor tries again a little later).
    if (this.options.avoidText) {
      const clear =
        this.mapUsable() &&
        this.spotScore(host, host.level, hostX) < CLEAR &&
        this.pathClear(host, host.x, host.y, hostX, host.y) &&
        this.placeScore(visitor, meetX, level.y) < CLEAR;
      if (!clear) {
        this.visitor = null;
        this.visitAt = this.time + 8;
        this.queuedVisitor = character;
        return;
      }
    }
    host.interrupt([
      ...(Math.abs(hostX - host.x) > 2 ? [{ type: "walk", to: hostX }] : []),
      { type: "face", dir: side },
      { type: "rest", seconds: [600, 600] },
    ]);
    host.hush();
    visitor.enterFrom(side, host.level, meetX);
    visitor.plan.push({ type: "face", dir: -side }, { type: "call", fn: () => this.converse() }, { type: "rest", seconds: [600, 600] });
    this.visit = { host, visitor, side, phase: "arriving", lines: this.pickTalk(host, visitor), i: 0, nextAt: Infinity, startedAt: this.time };
    this.publish();
  }

  /** The conversation: a pair from either character's file, or each one's own visit lines. */
  pickTalk(host, visitor) {
    const options = [];
    for (const talk of host.c.visit.with[visitor.c.id] ?? []) options.push({ first: host, lines: talk });
    for (const talk of visitor.c.visit.with[host.c.id] ?? []) options.push({ first: visitor, lines: talk });
    if (!options.length) {
      for (const talk of visitor.c.visit.any ?? []) options.push({ first: visitor, lines: talk });
      for (const talk of host.c.visit.any ?? []) options.push({ first: host, lines: talk });
    }
    if (options.length) return options[Math.floor(Math.random() * options.length)];
    // Nobody wrote anything for this pair: the visitor says hello, the host answers.
    const hello = visitor.pick("visit") ?? visitor.pick("greet");
    const reply = host.pick("visit") ?? host.pick("greet");
    return { first: visitor, lines: [hello, reply].filter(Boolean) };
  }

  converse() {
    const v = this.visit;
    if (!v) return;
    v.phase = "talking";
    v.nextAt = this.time + 0.35;
  }

  updateVisit() {
    const v = this.visit;
    if (!v) {
      if (this.visitAt != null && this.time >= this.visitAt && this.host?.mode === "rest") {
        this.visitAt = null;
        if (this.queuedVisitor) {
          const c = this.queuedVisitor;
          this.queuedVisitor = null;
          this.beginVisit(c);
        } else this.startVisit();
      }
      return;
    }
    if (v.phase === "arriving" && this.time - v.startedAt > 30) {
      this.endVisit();
      return;
    }
    if (v.phase !== "talking" || this.time < v.nextAt) return;
    const { lines, first } = v.lines;
    if (v.i < lines.length) {
      const speaker = v.i % 2 === 0 ? first : first === v.host ? v.visitor : v.host;
      const other = speaker === v.host ? v.visitor : v.host;
      other.hush();
      const line = lines[v.i];
      speaker.say(line);
      // The first line of a visit comes with a wave.
      if (v.i === 0) {
        speaker.setPose("wave");
        speaker.interrupt([{ type: "wait", seconds: [1.4, 1.4], pose: "wave" }, { type: "rest", seconds: [600, 600] }]);
      }
      v.i += 1;
      v.nextAt = this.time + speaker.bubbleUntil - this.time + 0.25;
      return;
    }
    this.endVisit();
  }

  /** The visitor waves and leaves the way it came; the host goes back to its day. */
  endVisit(now = false, { quick = false } = {}) {
    const v = this.visit;
    if (!v) return;
    this.visit = null;
    const { host, visitor, side } = v;
    visitor.leaving = true;
    if (now) {
      this.visitor = null;
      this.publish();
    } else if (quick) {
      // Something it must never cover came under it: it fades away where it is, no goodbyes.
      visitor.interrupt([{ type: "leave", side, fade: true }]);
    } else {
      visitor.interrupt([
        { type: "wait", seconds: [0.5, 0.5] },
        { type: "say", topics: ["bye"] },
        { type: "wait", seconds: [1.1, 1.1], pose: "wave" },
        { type: "leave", side },
      ]);
    }
    if (host === this.host && host.mode !== "held") {
      host.interrupt([{ type: "wait", seconds: [1.6, 2.4] }]);
    }
  }

  onPicked(actor) {
    // Carrying either one away ends the visit; the visitor leaves once it is put down.
    if (this.visit) {
      const v = this.visit;
      this.visit = null;
      v.visitor.leaving = true;
      v.visitor.cutShort = true;
      if (v.host.mode !== "held") v.host.interrupt([{ type: "wait", seconds: [1.2, 1.8] }]);
      if (v.visitor.mode !== "held") v.visitor.interrupt([{ type: "wait", seconds: [0.4, 0.4] }, { type: "leave" }]);
    }
    void actor;
  }

  onLanded(actor) {
    if (actor.role === "visitor" && actor.leaving) actor.interrupt([{ type: "wait", seconds: [1.4, 1.4] }, { type: "leave" }]);
  }

  // --- The frame -----------------------------------------------------------------------------------

  tick(dt) {
    dt *= this.options.speed ?? 1;
    this.time += dt;
    this.surveyMap();
    if (this.relayoutAt && this.time >= this.relayoutAt) {
      this.relayoutAt = 0;
      this.layout();
    }
    for (const actor of this.actors) actor.update(dt);
    this.guard();
    this.refreshHardSoon();
    // Someone faded out or walked off: take them off the stage.
    let changed = false;
    if (this.visitor?.gone) {
      this.visitor = null;
      changed = true;
    }
    if (changed) this.publish();
    this.updateVisit();
    if (this.pageMoveAt != null && this.time >= this.pageMoveAt) {
      this.pageMoveAt = null;
      this.avoidAfterScroll({ urgent: true });
    } else this.avoidAfterScroll();
  }

  /**
   * Home scrolls under the characters, and its content arrives and changes. Once a scroll settles,
   * and every few seconds while it rests, the host checks what it is standing over; if that is
   * text or a button and a clearly clearer spot exists, it walks (or hops) there.
   */
  avoidAfterScroll({ urgent = false } = {}) {
    // A fresh map (a new page, the end of a scroll, the keyboard) is still being surveyed: wait for
    // more of it (1.5 s for a new page or the keyboard, 4 s otherwise); a half-surveyed screen can
    // hide the very thing it should step off.
    if (this.map.values && !this.map.complete && this.time - this.mapAt < (urgent ? 1.5 : 4)) {
      if (urgent) this.pageMoveAt = this.time + 0.2;
      return;
    }
    const scrolled = this.scrollAt != null && this.time - this.scrollAt >= 0.7;
    if (!urgent) {
      if (this.scrollAt != null && !scrolled) return;
      if (scrolled) {
        this.scrollAt = null;
        this.relayoutAt = this.time;
      } else if (this.time - this.lastComfort < 5) return;
    }
    const host = this.host;
    // Never in the middle of something partner A asked for (the menu, its action) or told it (stay). Just
    // after a new page (urgent), a little pause or a walk of its own may be cut short for it; and a
    // perched one leaves its perch whatever it is doing in place.
    const asked = host?.step?.type === "hold" || (host?.step?.type === "act" && host.step.solid);
    const pausing = !urgent && !host?.perched && host?.step?.type === "wait";
    const moving = urgent ? !["rest", "walk", "turn"].includes(host?.mode) : host?.mode !== "rest";
    // Mid-hop or being carried when the page changed: look again once its feet are down.
    if (urgent && host && moving && host.mode !== "held") this.pageMoveAt = this.time + 0.4;
    // (Not now: it looks again on the next frame, not 5 s later.)
    if (!host || this.visit || host.menu || moving || asked || pausing || (!urgent && this.time - this.lastAvoid < 6)) return;
    if ((host.level == null && !host.perched) || host.step?.type === "fade") return;
    if (!this.options.avoidText || !this.mapUsable()) return;
    this.lastComfort = this.time;
    // How it stands now: on a level (0..4; 4 is on something it must never cover), or perched.
    const here = host.perched ? (this.placeScore(host, 0, 0, false, this.perchShown(host)) >= CLEAR ? 4 : 1) : this.spotScore(host, host.level, host.x);
    if (!host.perched && here < 0.35) return;
    // Told to stay: only something it must never stand on moves it (for this page; its spot is kept).
    if (host.staying && here < 4) return;
    // 1. Clear room on a level: walk or hop there when the way is clear, else fade over to it.
    const spot = this.clearSpot(host);
    if (spot && spot.busy <= here - 0.25) {
      this.lastAvoid = this.time;
      const steps = this.lively && !host.staying && host.level != null ? (spot.level === host.level ? [{ type: "walk", to: spot.x }] : host.pathTo(spot.level, spot.x)) : null;
      if (steps && host.stepsClear(steps)) host.interrupt([...steps, { type: "rest" }]);
      else host.interrupt([{ type: "fade", level: spot.level, x: spot.x }, { type: "rest" }]);
      return;
    }
    // Where it is will do: clear enough, and nothing under it it must never cover.
    if (here < CLEAR) return;
    // 2. No clear room on this page: a perch at the screen's edge or over the tab bar.
    const perch = this.findPerch(host);
    if (perch) {
      this.lastAvoid = this.time;
      host.interrupt([{ type: "fade", perch }, { type: "rest" }]);
      return;
    }
    // 3. Nowhere at all: it steps aside until a scroll, a re-layout or another page makes room.
    this.setAside(true);
  }

  /** The part of a perched character that shows (inside the band). */
  perchShown(actor) {
    const band = this.band;
    const r = this.bodyRect(actor, actor.x, actor.y, false);
    return { left: Math.max(r.left, band.left), right: Math.min(r.right, band.right), top: Math.max(r.top, band.top), bottom: Math.min(r.bottom, band.bottom) };
  }

  /**
   * Stepped aside (README.md, "Every page"): faded out and paused, nothing running. Every re-layout
   * (the keyboard going down, another page) and the end of every scroll looks again, and it comes
   * back as soon as its spot is clear of what partner A is reading.
   */
  setAside(on, { now = false, why = "room" } = {}) {
    if (on) this.asideWhy = why;
    if (on && this.aside && now && this.layer) this.layer.dataset.aside = "now";
    if (Boolean(this.aside) === on) return;
    this.aside = on;
    this.ticker.block("aside", on);
    if (this.layer) {
      if (on) this.layer.dataset.aside = now ? "now" : "";
      else delete this.layer.dataset.aside;
    }
    if (on) for (const actor of this.actors) actor.closeMenu("away");
    this.onAside?.(on);
    // The clock is paused while aside, but the screen is still looked at (to see room open up).
    if (on && typeof requestAnimationFrame === "function") {
      const pump = () => {
        if (!this.aside) return;
        if (this.map.values && !this.map.done) this.surveyMap();
        // A new page: back once it has arrived (its content quiet for a moment) and been looked at.
        if (this.asideWhy === "page") {
          const t = performance.now();
          const arrived = (t - this.pageAt > 300 && t - (this.mutatedAt ?? 0) > 250 && this.pageStill(t)) || t - this.pageAt > 2500;
          if (arrived && this.mapUsable()) this.recheckAside();
        }
        requestAnimationFrame(pump);
      };
      requestAnimationFrame(pump);
    }
  }

  /** While stepped aside: is its spot clear again? (Runs on real-time triggers: the clock is paused.) */
  recheckAside() {
    if (!this.aside) return;
    const host = this.host;
    if (!host) return this.setAside(false);
    // It needs to see the screen first (the survey carries on while it is aside).
    if (!this.mapUsable()) return;
    // What is on screen now, exactly.
    this.hard.dirty = true;
    this.hard.at = -Infinity;
    if (this.asideWhy === "page") {
      // Whatever move it was making was planned for the last page: it is where it was going.
      for (const actor of this.actors) {
        if (actor.glide) {
          actor.glide = null;
          actor.glideY = 0;
          actor.write(true);
        }
        const moving = actor.jump || actor.fall || actor.floating || ["air", "crouch", "float", "walk", "turn"].includes(actor.mode) || ["walk", "jump", "float"].includes(actor.step?.type);
        if (!moving || actor.mode === "held") continue;
        const level = actor.jump?.level ?? actor.fall?.level ?? actor.floating?.level ?? actor.level ?? 0;
        const x = actor.jump?.x ?? actor.fall?.x ?? actor.x;
        actor.interrupt([]);
        actor.relocate({ level, x });
      }
      // A new page has arrived: where it already is will do, if that is clear room.
      const here = host.perched
        ? this.placeScore(host, 0, 0, false, this.perchShown(host))
        : host.level != null ? this.spotScore(host, host.level, host.x) : 4;
      this.asideWhy = "room";
      this.hard.closeUntil = performance.now() + 1500;
      if (here < CLEAR) {
        this.setAside(false);
        this.pageMoveAt = this.time + 0.1;
        return;
      }
    }
    const spot = this.clearSpot(host);
    const perch = spot ? null : this.findPerch(host);
    if (!spot && !perch) return;
    // Put there unseen, then back on the stage (it fades in).
    host.interrupt([]);
    host.relocate(spot ? { level: spot.level, x: spot.x } : { perch });
    this.setAside(false);
  }
}
