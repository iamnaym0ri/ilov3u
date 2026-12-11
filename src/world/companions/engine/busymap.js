// A map of what is under the stage's band (README.md, "Every page"): one weight per 16 px cell
// (levels.js busyPoint: 0 paper, 0.7 picture, 1 text, 1.5 chat bubble, 2 title / heading / button /
// link, 3 the chat's newest messages, 4 never), surveyed a little at a time after each frame has
// painted, coarse first and then finer. With it a character can weigh every place along every level
// in well under a millisecond (instead of hit-testing a handful of random spots), so it finds the
// gaps between cards and the margins; and a speech bubble can be kept off every title, heading,
// button and link.
//
// Surveying is the only cost: one hit test per cell (about 650 to 1000 on a phone screen), done in
// slices of about 1.5 ms right after a frame (the page's style and layout are fresh then, so a hit
// test forces nothing). A new page, a scroll, the keyboard or changed content starts a new survey.

export const CELL = 16;

export class BusyMap {
  constructor({ cell = CELL } = {}) {
    this.cell = cell;
    this.values = null;
    this.version = 0;
    this.done = false;
  }

  /** Starts a fresh survey of `band` ({ left, top, right, bottom }, viewport px). */
  reset(band) {
    const cell = this.cell;
    this.band = { left: band.left, top: band.top, right: band.right, bottom: band.bottom };
    this.cols = Math.max(1, Math.ceil((band.right - band.left) / cell));
    this.rows = Math.max(1, Math.ceil((band.bottom - band.top) / cell));
    this.values = new Float32Array(this.cols * this.rows).fill(NaN);
    // Coarse to fine: every 4th cell both ways, then every 2nd, then the rest, so a usable map
    // exists after the first sixteenth of the work.
    const tiers = [[], [], []];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tier = r % 4 === 0 && c % 4 === 0 ? 0 : r % 2 === 0 && c % 2 === 0 ? 1 : 2;
        tiers[tier].push(r * this.cols + c);
      }
    }
    this.order = [...tiers[0], ...tiers[1], ...tiers[2]];
    this.next = 0;
    this.known = 0;
    this.done = false;
    this.version++;
  }

  /**
   * The content changed in place (data arrived, a picture changed): survey every cell again, but
   * keep what is known meanwhile, so decisions never see a half-empty map.
   */
  refresh() {
    if (!this.values || !this.done) return;
    this.next = 0;
    this.done = false;
    this.version++;
  }

  /** Complete: every cell surveyed at least once since the last reset. */
  get complete() {
    return Boolean(this.values) && this.known >= this.values.length;
  }

  /** Forgets everything (content moved): the next survey starts from scratch. */
  invalidate() {
    this.values = null;
    this.done = false;
    this.version++;
  }

  /** How much of the screen has been surveyed, 0..1. */
  get coverage() {
    return this.values ? this.known / this.values.length : 0;
  }

  /** Surveys cells with `probe(x, y)` until `deadline` (performance.now()). True when finished. */
  survey(deadline, probe) {
    if (!this.values || this.done) return this.done;
    const { cell, cols, band } = this;
    while (this.next < this.order.length) {
      const i = this.order[this.next++];
      const x = band.left + ((i % cols) + 0.5) * cell;
      const y = band.top + (Math.floor(i / cols) + 0.5) * cell;
      if (this.values[i] !== this.values[i]) this.known++;
      this.values[i] = probe(x, y);
      if (performance.now() > deadline) break;
    }
    if (this.next >= this.order.length) this.done = true;
    return this.done;
  }

  /**
   * What lies under `rect`: `{ busy, hard, known, text }`: the average weight of the surveyed cells
   * whose centres fall inside it, the heaviest of them, how many there were, and the share of them
   * over text or anything weightier. `pad` grows the rect.
   */
  score(rect, pad = 0) {
    if (!this.values) return { busy: 0, hard: 0, known: 0 };
    const { cell, cols, rows, band } = this;
    const c0 = Math.max(0, Math.ceil((rect.left - pad - band.left) / cell - 0.5));
    const c1 = Math.min(cols - 1, Math.floor((rect.right + pad - band.left) / cell - 0.5));
    const r0 = Math.max(0, Math.ceil((rect.top - pad - band.top) / cell - 0.5));
    const r1 = Math.min(rows - 1, Math.floor((rect.bottom + pad - band.top) / cell - 0.5));
    let sum = 0;
    let known = 0;
    let hard = 0;
    let text = 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const v = this.values[r * cols + c];
        if (v !== v) continue; // not surveyed yet
        sum += v;
        known++;
        if (v >= 1) text++;
        if (v > hard) hard = v;
      }
    }
    // text: the share of it over text or anything weightier.
    return { busy: known ? sum / known : 0, hard, known, text: known ? text / known : 0 };
  }
}
